import type { Card } from '@/shared/api/cards'
import { apiRequest } from '@/shared/api/client'
import { queryString, type ApiId, type PageQuery, type PageResponse } from '@/shared/api/queries'

export interface CollectionItem {
  card: Card
  quantity: number
  acquiredAt: string
  expiresAt: string | null
}

interface ArchiveItem {
  id: number
  card: Card
  arrivedAt: string
  departedAt: string
}

interface CollectionFilters extends PageQuery {
  factionId?: number
  rarityId?: number
  availableInDeck?: boolean
}

const authenticated = true
const list = (filters: CollectionFilters = {}, signal?: AbortSignal) => apiRequest<PageResponse<CollectionItem>>(`/users/me/collection${queryString(filters)}`, { authenticated, signal })

/**
 * The whole collection, page by page (the API allows at most 100 per page), for pages that filter, search and sort in the browser.
 * A collection holds at most one entry per card of the catalog, so it is one request while the catalog stays under 100 cards.
 */
async function listAll(filters: Omit<CollectionFilters, 'page' | 'size'> = {}, signal?: AbortSignal) {
  const items: CollectionItem[] = []
  let page = 0
  let totalPages = 1
  while (page < totalPages) {
    const result = await list({ ...filters, page, size: 100 }, signal)
    items.push(...result.items)
    totalPages = result.totalPages
    page++
  }
  return items
}

/** Owned cards and the Wanderer archive. */
export const collectionService = {
  list,
  listAll,
  get: (id: ApiId, signal?: AbortSignal) => apiRequest<CollectionItem>(`/users/me/collection/${encodeURIComponent(id)}`, { authenticated, signal }),
  archive: (filters: PageQuery = {}, signal?: AbortSignal) => apiRequest<PageResponse<ArchiveItem>>(`/users/me/archive${queryString(filters)}`, { authenticated, signal }),
}
