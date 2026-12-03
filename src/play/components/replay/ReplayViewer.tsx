import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { describeEvent, playerName, stateAt, type BattleViewer, type Side } from '../../replay'
import { ReplayControls } from './ReplayControls'
import { ReplayCreature } from './ReplayCreature'
import { ReplayDeck } from './ReplayDeck'
import { ReplayHeader } from './ReplayHeader'
import { ReplayLog } from './ReplayLog'
import { ReplayResult } from './ReplayResult'
import { useReplayPlayback } from './useReplayPlayback'
import styles from './ReplayViewer.module.css'

/**
 * The replay of one battle, as tall as the screen: Energy and position at the top, the Arena in the middle
 * (your creature on the left, the opponent's on the right, each deck in its bottom corner), controls, progress and the event log in the bar at the bottom.
 */
export function ReplayViewer({ doc, battleId }: { doc: BattleViewer; battleId: string }) {
  const { user } = useCurrentUser()
  const playback = useReplayPlayback(doc)
  const { step, running, lastEvent, announced } = playback

  const mine: Side = doc.players.find((player) => player.playerId === user.id)?.side ?? 'A'
  const theirs: Side = mine === 'A' ? 'B' : 'A'
  const state = stateAt(doc, step)
  const deckSize = (side: Side) => doc.players.find((player) => player.side === side)?.deckSnapshot.cards.length ?? 0
  const you = { name: playerName(doc, mine), energy: state.sides[mine].energy }
  const opponent = { name: playerName(doc, theirs), energy: state.sides[theirs].energy }
  const finished = state.finished
  const outcome = finished ? (finished.winnerSide === 'DRAW' ? 'Draw' : finished.winnerSide === mine ? 'Victory' : 'Defeat') : undefined
  const description = lastEvent ? describeEvent(doc, lastEvent) : 'Press play to start the replay.'

  return (
    <section aria-label="Battle replay" className={styles.viewer}>
      <ReplayHeader mode={doc.mode} threshold={doc.rules.energyWinThreshold} clash={state.clash} round={state.round} you={you} opponent={opponent} />

      <div className={styles.arena}>
        <div className={styles.side} data-side="you">
          <ReplayCreature title="You" arena={state.sides[mine].arena} />
          <ReplayDeck owner={you.name} state={state.sides[mine]} deckSize={deckSize(mine)} />
        </div>
        <div className={styles.side} data-side="opponent">
          <ReplayCreature title="Opponent" arena={state.sides[theirs].arena} />
          <ReplayDeck owner={opponent.name} state={state.sides[theirs]} deckSize={deckSize(theirs)} />
        </div>
      </div>

      {/* What just happened, as a sentence. The live region next to it announces only the important events during autoplay, so a fast replay does not flood a screen reader */}
      <p className={styles.description} aria-hidden="true">
        {description}
      </p>
      <output className="visually-hidden" aria-live="polite">
        {running ? (announced ? describeEvent(doc, announced) : '') : description}
      </output>

      {finished && outcome && <ReplayResult outcome={outcome} endReason={finished.endReason} you={you} opponent={opponent} battleId={battleId} />}
      <ReplayControls playback={playback} log={<ReplayLog doc={doc} step={step} current={lastEvent} />} />
    </section>
  )
}
