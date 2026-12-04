import type { EventPart } from '../../replay'

/** An event sentence (describeEvent), with the names of the Summoners in bold. Several events of one step follow each other. */
export function EventText({ events }: { events: EventPart[][] }) {
  return events.map((parts, sentence) => (
    <span key={sentence}>
      {sentence > 0 && ' '}
      {parts.map((part, index) => (typeof part === 'string' ? part : <strong key={index}>{part.summoner}</strong>))}
    </span>
  ))
}
