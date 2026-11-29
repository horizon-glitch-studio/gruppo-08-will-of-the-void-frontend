import { useCallback } from 'react'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { arenaService } from '../api/arena'
import { tradesService } from '../api/trades'

/*
 * Counts of things waiting for the player, shown as badges on the area menus (Ship, Arena, Fight).
 * TBD: badges on the hub buttons and on the bottom navigation, as planned in docs/frontend-routes-and-api.md.
 * Left out for now: they would send these requests from every page, not only from the menus.
 * While loading, or if the request fails, the count is undefined and no badge is shown: the menu works without it.
 */

const loadIncomingTrades = (signal: AbortSignal) => tradesService.list({ direction: 'incoming', status: 'PENDING', size: 1 }, signal)

/** Trades received and still waiting for an answer: the total of a one-item page. */
export function useIncomingTradesCount() {
  const { data } = useApiQuery(loadIncomingTrades)
  return data?.totalItems
}

/**
 * Friend challenges received and still waiting for an answer.
 * The backend has no filter for received ones: GET /users/me/battles?status=PENDING returns sent and received together,
 * so the received ones are those where the player is the opponent. Only the first 100 (the largest page) are counted.
 */
export function useReceivedChallengesCount() {
  const { user } = useCurrentUser()
  const load = useCallback(
    async (signal: AbortSignal) => {
      const page = await arenaService.history({ status: 'PENDING', size: 100 }, signal)
      return page.items.filter((battle) => battle.opponent.id === user.id).length
    },
    [user.id],
  )
  return useApiQuery(load).data
}
