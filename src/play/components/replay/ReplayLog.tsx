import { CardsIcon, FlagCheckeredIcon, ScalesIcon, SkullIcon, StackIcon } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion'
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

/** The nearest box that scrolls on its own (the side panel or the drawer); none when the log is part of the page. */
function scrollBox(element: HTMLElement) {
  for (let box = element.parentElement; box; box = box.parentElement) {
    if (['auto', 'scroll'].includes(getComputedStyle(box).overflowY)) return box
  }
  return undefined
}

/** Scrolls the box of the log, never the page, just enough to show the last event of the current step. */
function revealCurrent(list: HTMLElement, behavior: ScrollBehavior) {
  const item = Array.from(list.querySelectorAll<HTMLElement>('[aria-current]')).at(-1)
  const box = scrollBox(list)
  if (!item || !box) return
  const itemRect = item.getBoundingClientRect()
  const boxRect = box.getBoundingClientRect()
  if (itemRect.top < boxRect.top) box.scrollBy({ top: itemRect.top - boxRect.top, behavior })
  else if (itemRect.bottom > boxRect.bottom) box.scrollBy({ top: itemRect.bottom - boxRect.bottom, behavior })
}

/**
 * Event log: the events shown so far, grouped by clash, on a timeline with a mark for each event
 * (its kind, or the round number). The events of the current step are marked.
 * The log follows the current step inside its box: it scrolls to it at each step (at once with reduced motion), and when the panel or drawer opens.
 */
export function ReplayLog({ doc, events, mine, current }: ReplayLogProps) {
  const list = useRef<HTMLOListElement>(null)
  const reduceMotion = usePrefersReducedMotion()
  const step = current.at(-1)?.sequence
  const empty = events.length === 0

  useEffect(() => {
    if (step !== undefined && list.current) revealCurrent(list.current, reduceMotion ? 'instant' : 'smooth')
  }, [step, reduceMotion])

  // A closed panel or drawer has no size: when it opens (its width goes from 0), the log is already on the current step
  useEffect(() => {
    const element = list.current
    if (empty || !element) return
    let width = element.offsetWidth
    const observer = new ResizeObserver(() => {
      if (width === 0 && element.offsetWidth > 0) revealCurrent(element, 'instant')
      width = element.offsetWidth
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [empty])

  if (empty) return <p>No events yet. Press play to start the replay.</p>

  return (
    <ol ref={list} className={styles.clashes}>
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
