import { describeEvent, type BattleViewer, type ReplayEvent } from '../../replay'

/** Event log: the events shown so far, as sentences, the current one marked. */
export function ReplayLog({ doc, step, current }: { doc: BattleViewer; step: number; current: ReplayEvent | undefined }) {
  if (step === 0) return <p>No events yet. Press play to start the replay.</p>

  return (
    <ol className="column gap-2xs">
      {doc.events.slice(0, step).map((event) => (
        <li key={event.sequence} aria-current={event.sequence === current?.sequence ? 'step' : undefined}>
          {describeEvent(doc, event)}
        </li>
      ))}
    </ol>
  )
}
