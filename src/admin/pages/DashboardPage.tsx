import { CalendarIcon, CardsIcon, CurrencyEthIcon, PackageIcon, PlusIcon } from '@phosphor-icons/react'
import { ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { LoadingStatus } from '@/shared/components/Loading'
import { Panel } from '@/shared/components/Panel'
import { Stat } from '@/shared/components/Stat'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { adminCardsService } from '../api/cards'
import { AdminPageHeader } from '../components/AdminPageHeader'

async function getCardCounts(signal: AbortSignal) {
  const [active, inactive] = await Promise.all([adminCardsService.list({ active: true, size: 1 }, signal), adminCardsService.list({ active: false, size: 1 }, signal)])
  return { active: active.totalItems, inactive: inactive.totalItems }
}

/** Overview of the Play backoffice and live catalog counts. */
export function DashboardPage() {
  const counts = useApiQuery(getCardCounts)

  return (
    <section className="column gap-m">
      <AdminPageHeader title="Play backoffice" />
      <Panel as="section" tone="ship">
        <div className="column gap-s">
          <h2 className="h3">Card catalog</h2>
          {counts.status === 'loading' && <LoadingStatus label="Loading catalog counts…" />}
          {counts.errorMessage && <ErrorBox message={counts.errorMessage} onRetry={counts.reload} />}
          {counts.data && (
            <div className="row gap-m">
              <Stat label="Active cards" value={counts.data.active} />
              <Stat label="Inactive cards" value={counts.data.inactive} />
            </div>
          )}
          <div className="row gap-xs">
            <ButtonLink to="/cards" tone="ship" icon={<CardsIcon size={20} />}>
              Open catalog
            </ButtonLink>
            <ButtonLink to="/cards/new" tone="ship" icon={<PlusIcon size={20} />}>
              New card
            </ButtonLink>
          </div>
        </div>
      </Panel>
      <div className="row gap-xs">
        <ButtonLink to="/packs" tone="shop" icon={<PackageIcon size={20} />}>
          View packs on sale
        </ButtonLink>
        <ButtonLink to="/events" tone="shop" icon={<CalendarIcon size={20} />}>
          Event packs
        </ButtonLink>
        <ButtonLink to="/shards" tone="shop" icon={<CurrencyEthIcon size={20} />}>
          Grant Shards
        </ButtonLink>
      </div>
    </section>
  )
}
