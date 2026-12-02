import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { arenaService } from '@/play/api/arena'
import { Button, ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { battleModeLabel } from '../labels'
import { describeEvent, playerName, readReplay, stateAt, type ArenaCardState, type BattleViewer, type Side, type SideState } from '../replay'
import { paths } from '../routes/paths'

const SPEEDS = [1, 2, 4] as const
/** Time of one step at speed 1×. */
const STEP_MS = 1200
const END_REASONS: Record<string, string> = { ENERGY_THRESHOLD: 'Energy threshold reached', DECK_EXHAUSTED: 'A deck ran out of cards' }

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
      {/* STYLE: faction advantage tag above the creature: Prevails / Overpowered / Even. It is written in words,
          so it does not rely on color. The Figma also has a central badge between the two creatures. */}
      {relation && <p>{relation}</p>}

      {/* CARD: the PM's card component goes here, in its "summoned card" look (name, faction, rarity, ATK, DEF).
          Until then, a plain text summary. */}
      <h3 className="h4">{arena.card.name}</h3>
      <p>
        {arena.card.faction} · {arena.card.rarity}
      </p>
      <p>
        ATK {arena.attack}
        {arena.attack !== arena.card.baseAttack && ` (base ${arena.card.baseAttack})`}
      </p>
      <p>
        <progress value={arena.defense} max={arena.card.baseDefense} aria-label="Defense" /> DEF {arena.defense} / {arena.card.baseDefense}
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

      {/* STYLE: Energy bar. It fills up to the win threshold (30 in Ranked and Friend, 20 in Quick). */}
      <p>
        <progress value={state.energy} max={threshold} aria-label="Energy" /> Energy {state.energy} / {threshold}
      </p>

      {/* CARD: the deck to draw from, shown as the back of the cards (the PM's card back component), with the count. */}
      <p>
        {remaining} {remaining === 1 ? 'card' : 'cards'} left in the deck
      </p>

      {/* STYLE: creatures already defeated, small. The creature in play is the one in the Arena above. */}
      {state.defeated.length > 0 && <p>Defeated: {state.defeated.map((card) => card.name).join(', ')}</p>}
    </div>
  )
}

/** The player: controls, both sides, live description and event log. */
function ReplayViewer({ doc, battleId }: { doc: BattleViewer; battleId: string }) {
  const { user } = useCurrentUser()
  const total = doc.events.length
  const [reduceMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [step, setStep] = useState(0)
  // With reduced motion the replay starts paused and moves only when the Summoner asks.
  const [playing, setPlaying] = useState(!reduceMotion)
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

  function togglePlay() {
    if (step >= total) {
      setStep(0)
      setPlaying(true)
      return
    }
    setPlaying((value) => !value)
  }

  const outcome = state.finished ? (state.finished.winnerSide === 'DRAW' ? 'Draw' : state.finished.winnerSide === mine ? 'Victory' : 'Defeat') : undefined

  return (
    <section aria-label="Battle replay" className="column gap-m">
      {/* STYLE: mode and position in the match. The Figma shows it at the top right ("RANKED · win at 30 · Clash 4 · Round 1"). */}
      <p>
        {battleModeLabel(doc.mode)} · win at {threshold} · Clash {state.clash} · Round {state.round}
      </p>

      {/* STYLE: the opponent at the top (Energy bar, deck, name), then the creature they sent. Figma, alternative A, proposal 1:
          Energy at the top, the summoned card at the bottom of each side. The Void background, the central VS and
          the animations are up to the PM. */}
      <SideInfo title={`Opponent · ${playerName(doc, theirs)}`} state={state.sides[theirs]} deckSize={deckSize(theirs)} threshold={threshold} />
      <Creature title="Opponent" arena={state.sides[theirs].arena} />

      {/* STYLE: your creature and your info at the bottom. */}
      <Creature title="You" arena={state.sides[mine].arena} />
      <SideInfo title={`You · ${playerName(doc, mine)}`} state={state.sides[mine]} deckSize={deckSize(mine)} threshold={threshold} />

      {/* STYLE: what just happened, as a sentence. It is read aloud only while paused, so a fast replay does not flood a screen reader. */}
      <output aria-live={running ? 'off' : 'polite'}>{lastEvent ? describeEvent(doc, lastEvent) : 'Press play to start the replay.'}</output>

      {/* STYLE: playback controls, as in the Figma: previous, pause, next, speed, skip. "Restart" is also in the list of the PM. */}
      <fieldset className="row gap-s">
        <legend className="visually-hidden">Replay controls</legend>
        <Button
          tone="arena"
          onClick={() => {
            setStep(0)
            setPlaying(!reduceMotion)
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

      {/* STYLE: progress bar. A range input, so it works with keyboard and screen readers. */}
      <label>
        Progress <input type="range" min={0} max={total} value={step} aria-valuetext={`Step ${step} of ${total}`} onChange={(event) => goTo(Number(event.target.value))} />
      </label>

      {/* STYLE: result, shown when the replay reaches the end. The Void's voice can be used here. */}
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

      {/* STYLE: event log, closed by default. */}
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

      {/* NOTE: the replay is already simulated by the server: this screen only plays the events back.
          Replays last 90 days (REPLAY_EXPIRED) and only the two players can see them.
          The mobile layout is the base: the desktop layout (the Figma has a wide version) is left to the PM. */}
    </section>
  )
}

/** Replay screen: loads the replay of one match and plays it back. */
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
