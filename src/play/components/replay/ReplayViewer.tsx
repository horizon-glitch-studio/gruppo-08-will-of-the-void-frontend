import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { useMemo } from 'react'
import { describeEvent, playbackEvents, playerName, stateAt, type BattleViewer, type PlaybackEvent, type Side } from '../../replay'
import { EventText } from './EventText'
import { ReplayControls } from './ReplayControls'
import { ReplayCreature } from './ReplayCreature'
import { ReplayHeader } from './ReplayHeader'
import { ReplayLog } from './ReplayLog'
import { ReplayPiles } from './ReplayPiles'
import { ReplayResult } from './ReplayResult'
import type { CardCatalog } from './replayCards'
import { useReplayPlayback } from './useReplayPlayback'
import styles from './ReplayViewer.module.css'

/**
 * The replay of one battle, as tall as the screen: Energy and position at the top, the Arena in the middle
 * (the opponent at the top left, you at the bottom right, nearer to the player; each creature with its draw and defeated piles toward the middle),
 * controls, progress and the event log in the bar at the bottom.
 */
export function ReplayViewer({ doc, catalog, battleId }: { doc: BattleViewer; catalog: CardCatalog; battleId: string }) {
  const { user } = useCurrentUser()
  const mine: Side = doc.players.find((player) => player.playerId === user.id)?.side ?? 'A'
  const theirs: Side = mine === 'A' ? 'B' : 'A'
  const events = useMemo(() => playbackEvents(doc, mine), [doc, mine])
  const playback = useReplayPlayback(events)
  const { shown, stepEvents, announced } = playback
  const state = stateAt(doc, events.slice(0, shown))
  const deckSize = (side: Side) => doc.players.find((player) => player.side === side)?.deckSnapshot.cards.length ?? 0
  const you = { name: playerName(doc, mine), energy: state.sides[mine].energy }
  const opponent = { name: playerName(doc, theirs), energy: state.sides[theirs].energy }
  const finished = state.finished
  const outcome = finished ? (finished.winnerSide === 'DRAW' ? 'Draw' : finished.winnerSide === mine ? 'Victory' : 'Defeat') : undefined
  // A card just drawn shows its back for a third of a step, then turns: the turn ends before the next step at every speed
  const revealDelay = playback.stepMs / 3
  const sentences = (list: PlaybackEvent[]) => list.map((event) => describeEvent(doc, event, mine))

  return (
    <section aria-label="Battle replay" className={styles.viewer}>
      <ReplayHeader mode={doc.mode} threshold={doc.rules.energyWinThreshold} clash={state.clash} round={state.round} you={you} opponent={opponent} />

      <div className={styles.arena}>
        <div className={styles.side} data-side="opponent">
          <div className={styles.card}>
            <ReplayCreature label={`Creature of ${opponent.name}`} arena={state.sides[theirs].arena} catalog={catalog} revealDelay={revealDelay} />
          </div>
          <ReplayPiles deck={`the deck of ${opponent.name}`} state={state.sides[theirs]} deckSize={deckSize(theirs)} catalog={catalog} />
        </div>
        <div className={styles.side} data-side="you">
          <ReplayPiles deck="your deck" state={state.sides[mine]} deckSize={deckSize(mine)} catalog={catalog} />
          <div className={styles.card}>
            <ReplayCreature label="Your creature" arena={state.sides[mine].arena} catalog={catalog} revealDelay={revealDelay} />
          </div>
        </div>
      </div>

      {/* What just happened, as a sentence. The live region next to it announces only the important events during autoplay, so a fast replay does not flood a screen reader */}
      <p className={styles.description} aria-hidden="true">
        {stepEvents.length > 0 ? <EventText events={sentences(stepEvents)} /> : 'Press play to start the replay.'}
      </p>
      <output className="visually-hidden" aria-live="polite">
        {playback.running || stepEvents.length > 0 ? <EventText events={sentences(announced)} /> : 'Press play to start the replay.'}
      </output>

      {finished && outcome && <ReplayResult outcome={outcome} endReason={finished.endReason} you={you} opponent={opponent} battleId={battleId} />}
      <ReplayControls playback={playback} log={<ReplayLog doc={doc} events={events.slice(0, shown)} mine={mine} current={stepEvents} />} />
    </section>
  )
}
