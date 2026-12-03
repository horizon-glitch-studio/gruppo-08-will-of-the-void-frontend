import { describeEvent, type BattleViewer, type ReplayEvent } from '../../replay'

/** Event log: the events shown so far, as sentences, the current one marked. Closed by default. */
export function ReplayLog({ doc, step, current }: { doc: BattleViewer; step: number; current: ReplayEvent | undefined }) {
  return (
    <details>
      <summary>Event log</summary>
      <ol>
        {doc.events.slice(0, step).map((event) => (
          <li key={event.sequence} aria-current={event.sequence === current?.sequence ? 'step' : undefined}>
            {describeEvent(doc, event)}
          </li>
        ))}
      </ol>
    </details>
  )
}
