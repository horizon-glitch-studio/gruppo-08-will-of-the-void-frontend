import { PlusIcon } from '@phosphor-icons/react'
import { useCallback } from 'react'
import { Link, useLocation } from 'react-router'
import { Pagination } from '@/play/components/Pagination'
import { toInt, useUrlParams } from '@/play/hooks/useUrlParams'
import { Button, ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { LoadingStatus } from '@/shared/components/Loading'
import { Panel } from '@/shared/components/Panel'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { adminEventsService, type EventStatus } from '../api/events'
import { AdminPageHeader } from '../components/AdminPageHeader'
import { EventPackSummary } from '../components/EventPackSummary'
import { eventStatuses } from '../event-status'
import styles from '../components/EventPacks.module.css'
import shopStyles from './ShopAdminPages.module.css'

const statuses = Object.keys(eventStatuses) as EventStatus[]

/** Lists event packs with a server-side filter and pagination. */
export function EventPacksPage() {
  const [params, update] = useUrlParams({ flushSync: true })
  const { pathname, search } = useLocation()
  const back = { events: pathname + search }
  const status = statuses.find((value) => value === params.get('status'))
  const page = toInt(params.get('page')) ?? 0
  const load = useCallback((signal: AbortSignal) => adminEventsService.list({ status, page, size: 12 }, signal), [status, page])
  const events = useApiQuery(load)

  return (
    <section className={`column gap-m ${shopStyles.shop}`}>
      <AdminPageHeader title="Event packs">
        <ButtonLink to="/events/new" state={back} tone="shop" variant="primary" icon={<PlusIcon size={20} />}>
          New event pack
        </ButtonLink>
      </AdminPageHeader>
      <div className={styles.filter}>
        <Field as="select" label="Status" value={status ?? ''} onChange={(event) => update({ status: event.target.value || undefined, page: undefined })}>
          <option value="">All statuses</option>
          {statuses.map((value) => (
            <option key={value} value={value}>
              {eventStatuses[value]}
            </option>
          ))}
        </Field>
      </div>
      {events.status === 'loading' && <LoadingStatus label="Loading event packs…" />}
      {events.errorMessage && <ErrorBox message={events.errorMessage} onRetry={events.reload} />}
      {events.data && (
        <div className="column gap-s" aria-busy={events.refreshing}>
          {events.data.items.length === 0 ? (
            <p>{page > 0 ? 'No events on this page.' : status ? 'No events have this status.' : 'No event packs yet.'}</p>
          ) : (
            <ul className={`list-plain ${styles.list}`}>
              {events.data.items.map((event) => (
                <li key={event.id}>
                  <Panel as="article" className={styles.panel} tone="shop">
                    <div className="column gap-s">
                      <h2 className={`h3 ${styles.name}`}>
                        <Link to={`/events/${event.id}`} state={back}>
                          {event.name}
                        </Link>
                      </h2>
                      <EventPackSummary event={event} />
                    </div>
                  </Panel>
                </li>
              ))}
            </ul>
          )}
          {page >= Math.max(1, events.data.totalPages) ? (
            <div>
              <Button tone="shop" onClick={() => update({ page: undefined })}>
                Go to first page
              </Button>
            </div>
          ) : (
            <Pagination page={events.data.page} totalPages={events.data.totalPages} tone="shop" onChange={(next) => update({ page: String(next) })} />
          )}
        </div>
      )}
    </section>
  )
}
