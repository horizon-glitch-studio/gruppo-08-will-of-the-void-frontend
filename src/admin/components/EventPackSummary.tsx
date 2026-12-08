import { formatDateTime } from '@/shared/dates'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import type { EventPack } from '../api/events'
import { eventStatuses } from '../event-status'
import styles from './EventPacks.module.css'

/** Status, schedule and sales of an event pack. */
export function EventPackSummary({ event }: { event: EventPack }) {
  const { user } = useCurrentUser()

  return (
    <div className="column gap-xs">
      <p className={styles.status} data-status={event.status}>
        {eventStatuses[event.status]}
      </p>
      <dl className={styles.facts}>
        <div>
          <dt>Starts</dt>
          <dd>
            <time dateTime={event.availableFrom}>{formatDateTime(event.availableFrom, user.timezone)}</time>
          </dd>
        </div>
        <div>
          <dt>Ends</dt>
          <dd>
            <time dateTime={event.availableUntil}>{formatDateTime(event.availableUntil, user.timezone)}</time>
          </dd>
        </div>
        <div>
          <dt>Pack price</dt>
          <dd>{event.shardCost.toLocaleString('en-US')} Shards</dd>
        </div>
        <div>
          <dt>Packs opened</dt>
          <dd>{event.packsOpened.toLocaleString('en-US')}</dd>
        </div>
      </dl>
    </div>
  )
}
