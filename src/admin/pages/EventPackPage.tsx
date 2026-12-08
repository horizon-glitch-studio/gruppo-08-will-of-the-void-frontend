import { ArrowLeftIcon } from '@phosphor-icons/react'
import { useCallback } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { PackOdds } from '@/play/components/PackOdds'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { LoadingStatus } from '@/shared/components/Loading'
import { Panel } from '@/shared/components/Panel'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { adminEventsService, type EventPack } from '../api/events'
import { AdminPageHeader } from '../components/AdminPageHeader'
import { EventPackSummary } from '../components/EventPackSummary'
import styles from '../components/EventPacks.module.css'

/** Loads the selected event pack and its schedule, sales, cards and odds. */
export function EventPackPage() {
  const { eventId = '' } = useParams()
  const { state } = useLocation()
  const events = typeof state?.events === 'string' && /^\/events(?:\?|$)/.test(state.events) ? state.events : '/events'
  const load = useCallback((signal: AbortSignal) => adminEventsService.get(eventId, signal), [eventId])
  const event = useApiQuery(load)

  return (
    <section className="column gap-m">
      <div className="column gap-2xs">
        <div>
          <Link className="row gap-3xs" to={events}>
            <ArrowLeftIcon size={16} aria-hidden="true" />
            Back to events
          </Link>
        </div>
        <AdminPageHeader title={event.data?.name ?? 'Event pack'} />
      </div>
      {event.status === 'loading' && <LoadingStatus label="Loading event pack…" />}
      {event.errorMessage && <ErrorBox message={event.errorMessage} onRetry={event.reload} />}
      {event.data && <EventDetails event={event.data} />}
    </section>
  )
}

function EventDetails({ event }: { event: EventPack }) {
  return (
    <Panel as="section" aria-label="Event pack details" tone="shop" className={styles.panel}>
      <div className="column gap-m">
        <EventPackSummary event={event} />
        <div className="column gap-2xs">
          <h2 className="h4">Event Wanderers</h2>
          <ul className="list-plain row gap-xs">
            {event.eventCards.map(({ id, name }) => (
              <li key={id}>
                <Link to={`/cards/${id}`}>{name}</Link>
              </li>
            ))}
          </ul>
        </div>
        {event.slots.length > 0 && (
          <details className={styles.odds}>
            <summary>Drop rates</summary>
            <PackOdds pack={event} />
          </details>
        )}
      </div>
    </Panel>
  )
}
