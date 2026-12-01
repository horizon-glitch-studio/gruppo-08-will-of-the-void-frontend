import { useCallback } from 'react'
import { useParams } from 'react-router'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { tradesService } from '../api/trades'
import { TradeItem, type TradeAction } from '../components/TradeItem'
import { usePageTitle } from '../hooks/usePageTitle'

/** One trade: cards on each side, status, and the answers while it is pending. */
export function ShipTradeDetailPage() {
  const { tradeId = '' } = useParams()
  const { user } = useCurrentUser()
  const load = useCallback((signal: AbortSignal) => tradesService.get(tradeId, signal), [tradeId])
  const query = useApiQuery(load)

  // The trade is reloaded after an error too: a failed trade is closed by the backend (TRADE_FAILED).
  const respond = useApiAction(async (action: TradeAction) => {
    try {
      await tradesService.respond(tradeId, action)
    } finally {
      query.reload()
    }
  })

  const trade = query.status === 'success' ? query.data : undefined
  const other = trade && (trade.proposer.id === user.id ? trade.recipient : trade.proposer)
  usePageTitle(other && `Trade with ${other.username}`)

  return (
    <div className="column gap-m">
      {query.status === 'loading' && <output>Loading…</output>}
      {query.errorMessage && <ErrorBox message={query.errorMessage} onRetry={query.reload} />}
      {respond.errorMessage && <ErrorBox message={respond.errorMessage} />}
      {trade && (
        <div aria-busy={query.refreshing || undefined} data-refreshing={query.refreshing || undefined}>
          <TradeItem trade={trade} variant="detail" onRespond={(action) => void respond.run(action)} pending={respond.pending || query.refreshing} />
        </div>
      )}
    </div>
  )
}
