import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { tradesService } from '../api/trades'

/*
 * Counts of things waiting for the player, shown as badges on the area menus.
 * Challenges received come with the current user (pendingChallengesReceived), so only the trades need a request.
 * The hub buttons and the bottom navigation show no badges: they would send these requests from every page, not only from the menus.
 * While loading, or if the request fails, the count is undefined and no badge is shown: the menu works without it.
 */

const loadIncomingTrades = (signal: AbortSignal) => tradesService.list({ direction: 'incoming', status: 'PENDING', size: 1 }, signal)

/** Trades received and still waiting for an answer: the total of a one-item page. */
export function useIncomingTradesCount() {
  const { data } = useApiQuery(loadIncomingTrades)
  return data?.totalItems
}
