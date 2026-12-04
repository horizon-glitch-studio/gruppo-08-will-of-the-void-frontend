import type { Card, CardFilters } from '@/shared/api/cards'
import { apiRequest } from '@/shared/api/client'
import { queryString, type ApiId, type PageResponse } from '@/shared/api/queries'

/** Catalog fields returned only to an administrator. */
export interface AdminCard extends Card {
  points: number
  atkShare: number
  active: boolean
  updatedAt: string
}

type AdminCardFilters = Omit<CardFilters, 'sort'> & { active?: boolean; sort?: CardFilters['sort'] | 'atkShare' }

/** Server-calculated balance of the active cards in one faction. */
export interface FactionBalance {
  faction: Card['faction']
  activeCards: number
  averageAtkShare: number
  averageOk: boolean
  bands: { from: number; to: number; required: number; actual: number; ok: boolean }[]
  outsideCards: { id: number; name: string; atkShare: number }[]
  checked: boolean
}

const authenticated = true
const catalogPath = '/backoffice/cards'

/** Administrator endpoints for the card catalog. */
export const adminCardsService = {
  list: (filters: AdminCardFilters = {}, signal?: AbortSignal) => apiRequest<PageResponse<AdminCard>>(`${catalogPath}${queryString(filters)}`, { authenticated, signal }),
  get: (id: ApiId, signal?: AbortSignal) => apiRequest<AdminCard>(`${catalogPath}/${encodeURIComponent(id)}`, { authenticated, signal }),
  balance: (id: number, signal?: AbortSignal) => apiRequest<FactionBalance>(`/backoffice/factions/${id}/balance`, { authenticated, signal }),
}
