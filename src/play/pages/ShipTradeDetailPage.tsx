import { useCallback } from 'react'
import { useParams } from 'react-router'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Skeleton } from '@/shared/components/Loading'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { tradesService } from '../api/trades'
import { ApiErrorBox } from '../components/ApiErrorBox'
import { ShipTradeItem, TradeSkeleton, type TradeAction } from '../components/ShipTradeItem'
import { usePageTitle } from '../hooks/usePageTitle'

/** One trade: cards on each side, status, and the answers while it is pending. */
export function ShipTradeDetailPage() {
  const { tradeId = '' } = useParams()
  const { user } = useCurrentUser()
  const load = useCallback((signal: AbortSignal) => tradesService.get(tradeId, signal), [tradeId])
  const query = useApiQuery(load)

  // The trade is reloaded after an error too: a failed trade is closed by the backend (TRADE_FAILED).
  const respond = useApiAction(
    async (id: string, action: TradeAction) => {
      try {
        await tradesService.respond(id, action)
      } finally {
        query.reload()
      }
    },
    { trackPendingArgs: true },
  )

  const trade = query.data
  const refreshing = query.refreshing
  const other = trade && (trade.proposer.id === user.id ? trade.recipient : trade.proposer)
  usePageTitle(other && `Trade with ${other.username}`)

  return (
    <div className="column gap-m">
      <Skeleton loading={query.status === 'loading'} label="Loading trade details…" className="column gap-m" fallback={<TradeSkeleton detail />}>
        {query.errorMessage && <ErrorBox message={query.errorMessage} onRetry={query.reload} />}
        {respond.errorMessage && <ApiErrorBox code={respond.errorCode} message={respond.errorMessage} />}
        {trade && (
          <div aria-busy={refreshing || undefined} data-refreshing={refreshing || undefined}>
            <ShipTradeItem
              trade={trade}
              variant="detail"
              onRespond={(action) => void respond.run(tradeId, action)}
              pending={respond.pending || refreshing}
              pendingAction={respond.pendingArgs?.[0] === tradeId ? respond.pendingArgs[1] : undefined}
            />
          </div>
        )}
      </Skeleton>
    </div>
  )
}
