import { useCallback } from 'react'
import { PlusIcon } from '@phosphor-icons/react'
import { ButtonLink } from '@/shared/components/Button'
import { LoadingStatus, Skeleton } from '@/shared/components/Loading'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { tradesService, type Trade } from '../api/trades'
import { LinkTabs } from '../components/LinkTabs'
import { Pagination } from '../components/Pagination'
import { TradeItem, TradeSkeleton, type TradeAction } from '../components/TradeItem'
import { toInt, useUrlParams } from '../hooks/useUrlParams'
import { tradeStatusLabel } from '../labels'
import { paths } from '../routes/paths'
import styles from './ShipTradesPage.module.css'

const PAGE_SIZE = 20
const STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'EXPIRED', 'FAILED'] as const

/** The trades of a page with the pending ones first; each group keeps the backend order (newest first). Pending trades are recent, so they are almost always on the first page. */
function pendingFirst(trades: Trade[]) {
  return [...trades.filter((trade) => trade.status === 'PENDING'), ...trades.filter((trade) => trade.status !== 'PENDING')]
}

/** Trades screen: trades received and sent, with accept, reject and cancel for the pending ones. */
export function ShipTradesPage() {
  const [params, update] = useUrlParams()

  // The tab and the filters live in the URL (?direction=outgoing&status=PENDING&page=1), so a view can be linked and reloaded.
  const direction = params.get('direction') === 'outgoing' ? 'outgoing' : 'incoming'
  const status = STATUSES.find((item) => item === params.get('status'))
  const page = toInt(params.get('page'))

  const load = useCallback((signal: AbortSignal) => tradesService.list({ direction, status, page, size: PAGE_SIZE }, signal), [direction, status, page])
  const query = useApiQuery(load)

  // The list is reloaded after an error too: a failed trade is closed by the backend (TRADE_FAILED).
  const respond = useApiAction(
    async (tradeId: number, action: TradeAction) => {
      try {
        await tradesService.respond(tradeId, action)
      } finally {
        query.reload()
      }
    },
    { trackPendingArgs: true },
  )

  return (
    <div className={`column gap-m ${styles.page}`}>
      <LinkTabs
        label="Trade direction"
        tone="ship"
        tabs={[
          { label: 'Received', to: { search: '' }, current: direction === 'incoming' },
          { label: 'Sent', to: { search: '?direction=outgoing' }, current: direction === 'outgoing' },
        ]}
      />

      <div className={styles.toolbar}>
        <Field as="select" label="Status" value={status ?? ''} onChange={(event) => update({ status: event.target.value || undefined, page: undefined })}>
          <option value="">All</option>
          {STATUSES.map((item) => (
            <option key={item} value={item}>
              {tradeStatusLabel(item)}
            </option>
          ))}
        </Field>
        <ButtonLink to={paths.tradeNew()} variant="primary" tone="ship" icon={<PlusIcon size={20} weight="bold" />}>
          New trade
        </ButtonLink>
      </div>

      <Skeleton
        loading={query.status === 'loading'}
        label="Loading trades…"
        className="column gap-m"
        fallback={
          <ul className={styles.list}>
            {Array.from({ length: 3 }, (_, index) => (
              <li key={index}>
                <TradeSkeleton />
              </li>
            ))}
          </ul>
        }
      >
        {query.refreshing && <LoadingStatus size="inline" label="Updating trades…" />}
        {query.errorMessage && <ErrorBox message={query.errorMessage} onRetry={query.reload} />}
        {query.status === 'success' && (
          <>
            {query.data.items.length === 0 && <p className={styles.empty}>{status ? 'No trades with this status.' : direction === 'incoming' ? 'No trades received.' : 'No trades sent.'}</p>}

            {respond.errorMessage && <ErrorBox message={respond.errorMessage} />}

            <ul className={styles.list} aria-busy={query.refreshing || undefined} data-refreshing={query.refreshing || undefined}>
              {pendingFirst(query.data.items).map((trade) => (
                <li key={trade.id}>
                  <TradeItem
                    trade={trade}
                    onRespond={(action) => void respond.run(trade.id, action)}
                    pending={respond.pending || query.refreshing}
                    pendingAction={respond.pendingArgs?.[0] === trade.id ? respond.pendingArgs[1] : undefined}
                  />
                </li>
              ))}
            </ul>

            <Pagination page={query.data.page} totalPages={query.data.totalPages} tone="ship" onChange={(next) => update({ page: next === 0 ? undefined : String(next) })} />
          </>
        )}
      </Skeleton>
    </div>
  )
}
