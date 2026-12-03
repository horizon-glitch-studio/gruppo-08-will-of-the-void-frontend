import { describeEvent, type BattleViewer, type PlaybackEvent, type Side } from '../../replay'
import { EventText } from './EventText'

/** Props of {@link ReplayLog}. */
interface ReplayLogProps {
  doc: BattleViewer
  /** Events shown so far. */
  events: PlaybackEvent[]
  /** Side of the Summoner watching, called "You". */
  mine: Side
  /** Events of the current step, marked in the list. */
  current: PlaybackEvent[]
}

/** Event log: the events shown so far, as sentences, those of the current step marked. */
export function ReplayLog({ doc, events, mine, current }: ReplayLogProps) {
  if (events.length === 0) return <p>No events yet. Press play to start the replay.</p>

  return (
    <ol className="column gap-2xs">
      {events.map((event) => (
        <li key={event.sequence} aria-current={current.includes(event) ? 'step' : undefined}>
          <EventText events={[describeEvent(doc, event, mine)]} />
        </li>
      ))}
    </ol>
  )
}
