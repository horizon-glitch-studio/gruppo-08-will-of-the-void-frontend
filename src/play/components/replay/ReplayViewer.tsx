import { useId, useMemo, useState, type CSSProperties } from 'react'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { describeEvent, playbackEvents, playerAvatar, playerName, stateAt, type BattleViewer, type PlaybackEvent, type Side, type SideState } from '../../replay'
import { EventText } from './EventText'
import { ReplayAdvantage } from './ReplayAdvantage'
import { ReplayControls } from './ReplayControls'
import { ReplayCreature } from './ReplayCreature'
import { ReplayHeader, ReplayHeaderSkeleton } from './ReplayHeader'
import { ReplayLog } from './ReplayLog'
import { ReplayPiles } from './ReplayPiles'
import { ReplayResult } from './ReplayResult'
import type { CardCatalog } from './replayCards'
import { useReplayPlayback } from './useReplayPlayback'
import { useReplaySound } from './useReplaySound'
import styles from './ReplayViewer.module.css'

/**
 * The replay of one battle, as tall as the screen: Energy and position at the top, the Arena in the middle
 * (the opponent at the top left, you at the bottom right, nearer to the player; each creature with its draw and defeated piles toward the middle),
 * controls and progress in the bar at the bottom. The event log opens in a drawer, or from 76rem in a panel beside the Arena.
 * Sound (useReplaySound) is off until the player turns it on.
 * The effects of the replay last --replay-duration (--duration-slow at 1×, shorter at higher speeds), so they end within a step.
 */
export function ReplayViewer({ doc, catalog, battleId }: { doc: BattleViewer; catalog: CardCatalog; battleId: string }) {
  const { user } = useCurrentUser()
  const mine: Side = doc.players.find((player) => player.playerId === user.id)?.side ?? 'A'
  const theirs: Side = mine === 'A' ? 'B' : 'A'
  const events = useMemo(() => playbackEvents(doc, mine), [doc, mine])
  const playback = useReplayPlayback(events)
  const sound = useReplaySound(playback, mine)
  const { shown, stepEvents, announced } = playback
  const state = stateAt(doc, events.slice(0, shown))
  const deckSize = (side: Side) => doc.players.find((player) => player.side === side)?.deckSnapshot.cards.length ?? 0
  const you = { name: playerName(doc, mine), avatar: playerAvatar(doc, mine), energy: state.sides[mine].energy }
  const opponent = { name: playerName(doc, theirs), avatar: playerAvatar(doc, theirs), energy: state.sides[theirs].energy }
  const finished = state.finished
  const outcome = finished ? (finished.winnerSide === 'DRAW' ? 'DRAW' : finished.winnerSide === mine ? 'WIN' : 'LOSS') : undefined
  // A card just drawn shows its back for a third of a step, then turns: the turn ends before the next step at every speed
  const revealDelay = playback.stepMs / 3
  // The Arena one step earlier: a creature there and not now left at this step (defeated at the end of the clash), and fades out
  const before = stateAt(doc, events.slice(0, shown - stepEvents.length))
  const leaving = (side: Side) => (state.sides[side].arena ? undefined : before.sides[side].arena)
  // Damage of the round shown at this step, for each side: it floats over the card
  const round = stepEvents.find((event) => event.type === 'ROUND_RESOLVED')
  const hit = (side: Side) => {
    const card = round?.cards.find((entry) => entry.side === side)
    return round && card ? { sequence: round.sequence, damage: card.damageTaken } : undefined
  }
  const sentences = (list: PlaybackEvent[]) => list.map((event) => describeEvent(doc, event, mine))
  const logPanelId = useId()
  const [logOpen, setLogOpen] = useState(false)
  const log = <ReplayLog doc={doc} events={events.slice(0, shown)} mine={mine} current={stepEvents} />

  return (
    <section aria-label="Battle replay" className={`fill-height ${styles.viewer}`} style={{ '--replay-duration': `calc(var(--duration-slow) / ${playback.speed})` } as CSSProperties}>
      <ReplayHeader mode={doc.mode} threshold={doc.rules.energyWinThreshold} clash={state.clash} round={state.round} you={you} opponent={opponent} />

      <div className={styles.stage}>
        <div className={styles.play}>
          <div className={styles.arena}>
            <div className={styles.side} data-side="opponent">
              <div className={styles.card}>
                <ReplayCreature label={`Creature of ${opponent.name}`} arena={state.sides[theirs].arena} catalog={catalog} revealDelay={revealDelay} hit={hit(theirs)} leaving={leaving(theirs)} />
              </div>
              <ReplayPiles deck={`the deck of ${opponent.name}`} state={state.sides[theirs]} deckSize={deckSize(theirs)} catalog={catalog} />
            </div>
            {/* Between the two creatures: their faction advantage, and the result at the end */}
            <div className={styles.center}>
              {finished && outcome ? (
                <ReplayResult outcome={outcome} endReason={finished.endReason} threshold={doc.rules.energyWinThreshold} you={you} opponent={opponent} battleId={battleId} />
              ) : (
                <ReplayAdvantage opponent={state.sides[theirs].arena} you={state.sides[mine].arena} opponentName={opponent.name} catalog={catalog} />
              )}
            </div>
            <div className={styles.side} data-side="you">
              <ReplayPiles deck="your deck" state={state.sides[mine]} deckSize={deckSize(mine)} catalog={catalog} />
              <div className={styles.card}>
                <ReplayCreature label="Your creature" arena={state.sides[mine].arena} catalog={catalog} revealDelay={revealDelay} hit={hit(mine)} leaving={leaving(mine)} />
              </div>
            </div>
          </div>

          {/* What just happened, as a sentence. The live region next to it announces only the important events during autoplay, so a fast replay does not flood a screen reader */}
          <p className={`glass ${styles.description}`} aria-hidden="true">
            {stepEvents.length > 0 ? <EventText events={sentences(stepEvents)} /> : 'Press play to start the replay.'}
          </p>
          <output className="visually-hidden" aria-live="polite">
            {playback.running || stepEvents.length > 0 ? <EventText events={sentences(announced)} /> : 'Press play to start the replay.'}
          </output>
        </div>

        <aside id={logPanelId} className={styles.log} aria-labelledby={`${logPanelId}-title`} hidden={!logOpen}>
          <h2 id={`${logPanelId}-title`} className={styles.logTitle}>
            Event log
          </h2>
          {log}
        </aside>
      </div>

      <ReplayControls playback={playback} sound={sound} log={log} logPanel={{ id: logPanelId, open: logOpen, onToggle: () => setLogOpen((open) => !open) }} />
    </section>
  )
}

/** Start of a match, before anything is drawn: no creature in the Arena, a full deck. */
const EMPTY_SIDE: SideState = { defeated: [], deployed: 0, energy: 0 }
const NO_CARDS: CardCatalog = new Map()
/** Every deck has 30 cards (game rules), so the piles are right before the replay arrives. */
const RULE_DECK_SIZE = 30

/**
 * The replay screen while it loads, in its final layout: the stage at the start of a match (empty creature slots, the decks face down),
 * placeholders in the header, the loading message in place of the event text, and the control bar disabled.
 */
export function ReplayViewerSkeleton() {
  const logPanelId = useId()
  const side = (which: 'you' | 'opponent') => {
    const creature = (
      <div className={styles.card}>
        <ReplayCreature label="" arena={undefined} catalog={NO_CARDS} revealDelay={0} />
      </div>
    )
    const piles = <ReplayPiles deck="" state={EMPTY_SIDE} deckSize={RULE_DECK_SIZE} catalog={NO_CARDS} />
    return (
      <div className={styles.side} data-side={which}>
        {which === 'opponent' ? creature : piles}
        {which === 'opponent' ? piles : creature}
      </div>
    )
  }
  return (
    <section aria-label="Battle replay" className={`fill-height ${styles.viewer}`}>
      <ReplayHeaderSkeleton />
      <div className={styles.stage}>
        <div className={styles.play}>
          <div className={styles.arena} aria-hidden="true">
            {side('opponent')}
            <div className={styles.center} />
            {side('you')}
          </div>
          <output className={`glass ${styles.description}`}>
            Let&apos;s see how you fought.<span className="visually-hidden"> Loading the replay…</span>
          </output>
        </div>
      </div>

      <ReplayControls log={null} logPanel={{ id: logPanelId, open: false, onToggle: () => undefined }} />
    </section>
  )
}
