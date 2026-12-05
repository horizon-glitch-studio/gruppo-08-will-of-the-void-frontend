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

/** Editable fields of a card. Faction and rarity are required when creating one. */
export interface CardInput {
  name: string
  description: string | null
  imageUrl: string
  imageAlt: string
  factionId: number
  rarityId: number
  attack: number
  defense: number
}

interface CardValidation {
  valid: boolean
  errors: { field: string; code: string }[]
  balanceAfter: FactionBalance | null
}

const authenticated = true
const catalogPath = '/backoffice/cards'

/** Administrator endpoints for the card catalog. */
export const adminCardsService = {
  list: (filters: AdminCardFilters = {}, signal?: AbortSignal) => apiRequest<PageResponse<AdminCard>>(`${catalogPath}${queryString(filters)}`, { authenticated, signal }),
  get: (id: ApiId, signal?: AbortSignal) => apiRequest<AdminCard>(`${catalogPath}/${encodeURIComponent(id)}`, { authenticated, signal }),
  balance: (id: number, signal?: AbortSignal) => apiRequest<FactionBalance>(`/backoffice/factions/${id}/balance`, { authenticated, signal }),
  create: (json: CardInput) => apiRequest<AdminCard>(catalogPath, { authenticated, method: 'POST', json }),
  update: (id: number, json: CardInput) => apiRequest<AdminCard>(`${catalogPath}/${id}`, { authenticated, method: 'PUT', json }),
  validate: (input: CardInput, cardId?: number, signal?: AbortSignal) => apiRequest<CardValidation>(`${catalogPath}/validate`, { authenticated, method: 'POST', json: { ...input, cardId }, signal }),
  setActive: (id: number, active: boolean) => apiRequest<void>(`${catalogPath}/${id}/active`, { authenticated, method: active ? 'PUT' : 'DELETE' }),
}
