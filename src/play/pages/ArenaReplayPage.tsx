import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { arenaService } from '@/play/api/arena'
import { Button, ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { MeterBar } from '@/shared/components/MeterBar'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion'
import { battleModeLabel } from '../labels'
import { describeEvent, playerName, readReplay, stateAt, type ArenaCardState, type BattleViewer, type ReplayEvent, type Side, type SideState } from '../replay'
import { paths } from '../routes/paths'

const SPEEDS = [1, 2, 4] as const
/** Time of one step at speed 1×. */
const STEP_MS = 1200
const END_REASONS: Record<string, string> = { ENERGY_THRESHOLD: 'Energy threshold reached', DECK_EXHAUSTED: 'A deck ran out of cards' }
/** Events announced to screen readers during autoplay. The others (a creature sent, a round) are announced only when stepping by hand. */
const ANNOUNCED_WHILE_PLAYING = new Set<ReplayEvent['type']>(['CLASH_RESOLVED', 'DECK_EXHAUSTED', 'BATTLE_FINISHED'])

/** Faction advantage of a creature in the current clash, with the bonus it got (from the replay, not a fixed number). */
function relationText(arena: ArenaCardState) {
  const bonus = arena.attack - arena.card.baseAttack
  if (arena.relation === 'prevails') return `Prevails · +${bonus} ATK`
  if (arena.relation === 'overpowered') return 'Overpowered · no bonus'
  if (arena.relation === 'even') return 'Even · no modifier'
  return undefined
}

/** The creature in the Arena for one side. */
function Creature({ title, arena }: { title: string; arena: ArenaCardState | undefined }) {
  if (!arena) return <p>{title}: waiting for the first creature…</p>
  const relation = relationText(arena)

  return (
    <article aria-label={`${title}: ${arena.card.name}`} data-defeated={arena.defeated || undefined}>
      {/* Faction advantage in words, so it does not rely on color */}
      {relation && <p>{relation}</p>}

      <h3 className="h4">{arena.card.name}</h3>
      <p>
        {arena.card.faction} · {arena.card.rarity}
      </p>
      <p>
        ATK {arena.attack}
        {arena.attack !== arena.card.baseAttack && ` (base ${arena.card.baseAttack})`}
      </p>
      <p>
        <MeterBar value={arena.defense} max={arena.card.baseDefense} /> DEF {arena.defense} / {arena.card.baseDefense}
      </p>
      {arena.defeated && <p>Defeated</p>}
    </article>
  )
}

/** Name, Energy bar, deck and defeated creatures of one Summoner. */
function SideInfo({ title, state, deckSize, threshold }: { title: string; state: SideState; deckSize: number; threshold: number }) {
  const remaining = deckSize - state.deployed

  return (
    <div>
      <h2 className="h4">{title}</h2>

      {/* The Energy bar fills up to the win threshold of the mode */}
      <p>
        <MeterBar value={state.energy} max={threshold} /> Energy {state.energy} / {threshold}
      </p>

      <p>
        {remaining} {remaining === 1 ? 'card' : 'cards'} left in the deck
      </p>

      {/* Creatures already defeated. The creature in play is shown in the Arena */}
      {state.defeated.length > 0 && <p>Defeated: {state.defeated.map((card) => card.name).join(', ')}</p>}
    </div>
  )
}

/** The player: controls, both sides, live description and event log. */
function ReplayViewer({ doc, battleId }: { doc: BattleViewer; battleId: string }) {
  const { user } = useCurrentUser()
  const total = doc.events.length
  // System setting or account setting, updated live: Restart reads the current value
  const reduceMotion = usePrefersReducedMotion()
  const [step, setStep] = useState(0)
  // With reduced motion the replay starts paused and moves only when the Summoner asks.
  const [playing, setPlaying] = useState(!reduceMotion)
  // Step where autoplay last started: during autoplay only the events after it are announced, not one from before
  const [playedFrom, setPlayedFrom] = useState(0)
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1)

  const running = playing && step < total
  // One interval runs while the replay plays. When the last step is reached `running` becomes false and the interval stops.
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setStep((current) => Math.min(current + 1, total)), STEP_MS / speed)
    return () => clearInterval(timer)
  }, [running, speed, total])

  const mine: Side = doc.players.find((player) => player.playerId === user.id)?.side ?? 'A'
  const theirs: Side = mine === 'A' ? 'B' : 'A'
  const state = stateAt(doc, step)
  const deckSize = (side: Side) => doc.players.find((player) => player.side === side)?.deckSnapshot.cards.length ?? 0
  const lastEvent = step > 0 ? doc.events[step - 1] : undefined
  const threshold = doc.rules.energyWinThreshold

  function goTo(target: number) {
    setPlaying(false)
    setStep(Math.min(Math.max(target, 0), total))
  }

  function play(from: number) {
    setStep(from)
    setPlayedFrom(from)
    setPlaying(true)
  }

  function togglePlay() {
    if (step >= total) play(0)
    else if (running) setPlaying(false)
    else play(step)
  }

  // Paused or stepping by hand: every step is announced. During autoplay: only the last clash result, deck exhausted or end of the battle
  const announced = running ? doc.events.slice(playedFrom, step).findLast((event) => ANNOUNCED_WHILE_PLAYING.has(event.type)) : lastEvent
  const description = lastEvent ? describeEvent(doc, lastEvent) : 'Press play to start the replay.'

  const outcome = state.finished ? (state.finished.winnerSide === 'DRAW' ? 'Draw' : state.finished.winnerSide === mine ? 'Victory' : 'Defeat') : undefined

  return (
    <section aria-label="Battle replay" className="column gap-m">
      {/* Mode and position in the match */}
      <p>
        {battleModeLabel(doc.mode)} · win at {threshold} · Clash {state.clash} · Round {state.round}
      </p>

      {/* The opponent at the top, then the creature they sent; your creature and your info at the bottom */}
      <SideInfo title={`Opponent · ${playerName(doc, theirs)}`} state={state.sides[theirs]} deckSize={deckSize(theirs)} threshold={threshold} />
      <Creature title="Opponent" arena={state.sides[theirs].arena} />

      <Creature title="You" arena={state.sides[mine].arena} />
      <SideInfo title={`You · ${playerName(doc, mine)}`} state={state.sides[mine]} deckSize={deckSize(mine)} threshold={threshold} />

      {/* What just happened, as a sentence. The live region next to it announces only the important events during autoplay, so a fast replay does not flood a screen reader */}
      <p aria-hidden="true">{description}</p>
      <output className="visually-hidden" aria-live="polite">
        {running ? (announced ? describeEvent(doc, announced) : '') : description}
      </output>

      <fieldset className="row gap-s">
        <legend className="visually-hidden">Replay controls</legend>
        <Button
          tone="arena"
          onClick={() => {
            if (reduceMotion) goTo(0)
            else play(0)
          }}
        >
          Restart
        </Button>
        <Button tone="arena" disabled={step === 0} onClick={() => goTo(step - 1)}>
          Previous step
        </Button>
        <Button tone="arena" onClick={togglePlay}>
          {running ? 'Pause' : step >= total ? 'Replay' : 'Play'}
        </Button>
        <Button tone="arena" disabled={step >= total} onClick={() => goTo(step + 1)}>
          Next step
        </Button>
        <Button tone="arena" onClick={() => setSpeed((current) => SPEEDS[(SPEEDS.indexOf(current) + 1) % SPEEDS.length])}>
          Speed {speed}×
        </Button>
        <Button tone="arena" disabled={step >= total} onClick={() => goTo(total)}>
          Skip to result
        </Button>
      </fieldset>

      {/* A range input, so the progress works with keyboard and screen readers */}
      <label>
        Progress <input type="range" min={0} max={total} value={step} aria-valuetext={`Step ${step} of ${total}`} onChange={(event) => goTo(Number(event.target.value))} />
      </label>

      {/* Result, shown when the replay reaches the end */}
      {state.finished && outcome && (
        <section aria-label="Result">
          <h2 className="h3">{outcome}</h2>
          <p>{END_REASONS[state.finished.endReason] ?? state.finished.endReason}</p>
          <p>
            {playerName(doc, mine)} {state.sides[mine].energy} · {playerName(doc, theirs)} {state.sides[theirs].energy}
          </p>
          <ButtonLink to={paths.battle(battleId)} variant="primary" tone="arena">
            Back to the result
          </ButtonLink>
        </section>
      )}

      {/* Event log, closed by default */}
      <details>
        <summary>Event log</summary>
        <ol>
          {doc.events.slice(0, step).map((event) => (
            <li key={event.sequence} aria-current={event.sequence === lastEvent?.sequence ? 'step' : undefined}>
              {describeEvent(doc, event)}
            </li>
          ))}
        </ol>
      </details>
    </section>
  )
}

/** Replay screen: loads the replay of one match, already simulated by the server, and plays its events back. */
export function ArenaReplayPage() {
  const { battleId = '' } = useParams()
  const load = useCallback((signal: AbortSignal) => arenaService.replay(battleId, signal), [battleId])
  const { status, data, errorMessage, reload } = useApiQuery(load)

  if (status === 'loading') return <output>Loading…</output>
  if (status === 'error') return <ErrorBox message={errorMessage} onRetry={reload} />

  const doc = readReplay(data)
  if (!doc) return <p>This replay uses a format the viewer does not know.</p>

  return <ReplayViewer key={battleId} doc={doc} battleId={battleId} />
}
