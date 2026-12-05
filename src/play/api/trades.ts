import type { Card } from '@/shared/api/cards'
import { apiRequest } from '@/shared/api/client'
import { queryString, type ApiId, type PageQuery, type PageResponse } from '@/shared/api/queries'
import type { CardQuantity } from './decks'

export type TradeStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'EXPIRED' | 'FAILED'
/** A player in a trade. avatar is the avatar key, as in the player profile. */
type PlayerRef = { id: number; username: string; avatar: string | null }
/** A card and its copies: on a side of a trade, or owned by the recipient. */
export type TradeCard = { card: Card; quantity: number }

export interface Trade {
  id: number
  status: TradeStatus
  proposer: PlayerRef
  recipient: PlayerRef
  offeredCards: TradeCard[]
  requestedCards: TradeCard[]
  createdAt: string
  expiresAt: string
  closedAt: string | null
}

interface TradeFilters extends PageQuery {
  direction?: 'incoming' | 'outgoing'
  status?: TradeStatus
}

interface TradeProposal {
  recipientUsername: string
  offeredCards: CardQuantity[]
  requestedCards: CardQuantity[]
}

const authenticated = true
const tradePath = (id: ApiId) => `/trades/${encodeURIComponent(id)}` as const

/**
 * All the tradable cards owned by another player (no Wanderers), page by page (the API allows at most 100 per page).
 * A player owns at most one entry per card of the catalog, so it is one request while the catalog stays under 100 cards.
 * An unknown username gives PLAYER_NOT_FOUND.
 */
async function listRecipientCards(username: string, signal?: AbortSignal) {
  const items: TradeCard[] = []
  let page = 0
  let totalPages = 1
  while (page < totalPages) {
    const result = await apiRequest<PageResponse<TradeCard>>(`/trades/recipient-cards${queryString({ username, page, size: 100 })}`, { authenticated, signal })
    items.push(...result.items)
    totalPages = result.totalPages
    page++
  }
  return items
}

/** Trades between players. */
export const tradesService = {
  list: (filters: TradeFilters = {}, signal?: AbortSignal) => apiRequest<PageResponse<Trade>>(`/trades${queryString(filters)}`, { authenticated, signal }),
  get: (id: ApiId, signal?: AbortSignal) => apiRequest<Trade>(tradePath(id), { authenticated, signal }),
  propose: (json: TradeProposal) => apiRequest<Trade>('/trades', { authenticated, method: 'POST', json }),
  respond: (id: ApiId, action: 'accept' | 'reject' | 'cancel') => apiRequest<Trade>(`${tradePath(id)}/${action}`, { authenticated, method: 'POST' }),
  listRecipientCards,
}
