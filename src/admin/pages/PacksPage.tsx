import { CalendarIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { shopService } from '@/play/api/shop'
import { PackOdds } from '@/play/components/PackOdds'
import { ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Panel } from '@/shared/components/Panel'
import { formatDateTime } from '@/shared/dates'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { AdminPageHeader } from '../components/AdminPageHeader'
import styles from './ShopAdminPages.module.css'

/** Shows the packs and event cards currently available in the Play shop. */
export function PacksPage() {
  const { data: packs, status, errorMessage, reload } = useApiQuery(shopService.listPacks)
  const { user } = useCurrentUser()

  return (
    <section className={`column gap-m ${styles.shop}`}>
      <AdminPageHeader title="Packs on sale">
        <ButtonLink to="/events" tone="shop" icon={<CalendarIcon size={20} />}>
          Event packs
        </ButtonLink>
      </AdminPageHeader>
      {status === 'loading' && <output>Loading packs…</output>}
      {errorMessage && <ErrorBox message={errorMessage} onRetry={reload} />}
      {packs?.length === 0 && <p>No packs are on sale.</p>}
      {packs?.map((pack) => (
        <Panel key={pack.id} as="article" tone="shop">
          <div className="column gap-xs">
            <h2 className="h3">{pack.name}</h2>
            <p>
              {pack.slots.length} cards · {pack.shardCost.toLocaleString('en-US')} Shards
            </p>
            {pack.availableUntil && (
              <p>
                On sale until <time dateTime={pack.availableUntil}>{formatDateTime(pack.availableUntil, user.timezone)}</time> ({user.timezone})
              </p>
            )}
            {pack.eventCards.length > 0 && (
              <div className="column gap-2xs">
                <h3 className="h4">Event Wanderers</h3>
                <ul className="list-plain row gap-xs">
                  {pack.eventCards.map(({ id, name }) => (
                    <li key={id}>
                      <Link to={`/cards/${id}`}>{name}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {pack.slots.length > 0 && (
              <details className={styles.odds}>
                <summary>Drop rates and guarantees</summary>
                <PackOdds pack={pack} />
              </details>
            )}
          </div>
        </Panel>
      ))}
    </section>
  )
}
