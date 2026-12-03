import { CardsIcon, FlagCheckeredIcon, ScalesIcon, SkullIcon, StackIcon } from '@phosphor-icons/react'
import { describeEvent, type BattleViewer, type PlaybackEvent, type Side } from '../../replay'
import { EventText } from './EventText'
import styles from './ReplayLog.module.css'

const icon = { size: 16, weight: 'bold' } as const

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

/** Mark of an event on the timeline: an icon for its kind, the round number for a round. */
function Marker({ event }: { event: PlaybackEvent }) {
  switch (event.type) {
    case 'CARD_DEPLOYED':
      return <CardsIcon {...icon} />
    case 'ADVANTAGE':
      return <ScalesIcon {...icon} />
    case 'ROUND_RESOLVED':
      return event.roundNumber
    case 'CLASH_RESOLVED':
      return <SkullIcon {...icon} />
    case 'DECK_EXHAUSTED':
      return <StackIcon {...icon} />
    case 'BATTLE_FINISHED':
      return <FlagCheckeredIcon {...icon} />
  }
}

/** The events grouped by clash, in order; the end of the battle (decks exhausted, winner) in a group of its own. */
function byClash(events: PlaybackEvent[]) {
  const groups: { clash?: number; events: PlaybackEvent[] }[] = []
  for (const event of events) {
    const clash = 'clashNumber' in event ? event.clashNumber : undefined
    const last = groups.at(-1)
    if (last && last.clash === clash) last.events.push(event)
    else groups.push({ clash, events: [event] })
  }
  return groups
}

/**
 * Event log: the events shown so far, grouped by clash, on a timeline with a mark for each event
 * (its kind, or the round number). The events of the current step are marked.
 */
export function ReplayLog({ doc, events, mine, current }: ReplayLogProps) {
  if (events.length === 0) return <p>No events yet. Press play to start the replay.</p>

  return (
    <ol className={styles.clashes}>
      {byClash(events).map((group) => (
        <li key={group.events[0].sequence}>
          <h3 className={styles.clash}>{group.clash === undefined ? 'End of the battle' : `Clash ${group.clash}`}</h3>
          <ol className={styles.timeline}>
            {group.events.map((event) => (
              <li key={event.sequence} className={styles.event} aria-current={current.includes(event) ? 'step' : undefined}>
                <span className={styles.marker} aria-hidden="true">
                  <Marker event={event} />
                </span>
                <span>
                  {event.type === 'ROUND_RESOLVED' && <span className="visually-hidden">Round {event.roundNumber}: </span>}
                  <EventText events={[describeEvent(doc, event, mine)]} />
                </span>
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ol>
  )
}
