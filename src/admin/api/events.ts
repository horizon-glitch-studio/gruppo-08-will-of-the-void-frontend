import type { Pack } from '@/play/api/shop'
import { apiRequest } from '@/shared/api/client'
import { queryString, type ApiId, type PageQuery, type PageResponse } from '@/shared/api/queries'

/** Lifecycle states returned by the event-pack API. */
export type EventStatus = 'SCHEDULED' | 'ON_SALE' | 'ENDED' | 'CANCELLED'

/** Event pack as seen in the backoffice, including its sales count. */
export interface EventPack {
  id: number
  name: string
  availableFrom: string
  availableUntil: string
  status: EventStatus
  eventCards: { id: number; name: string }[]
  slots: Pack['slots']
  shardCost: number
  packsOpened: number
}

/** Editable event-pack fields accepted by the creation and update APIs. */
export interface EventPackInput {
  name: string
  availableFrom: string
  availableUntil: string
  eventCardIds: number[]
}

const path = '/backoffice/event-packs'
const authenticated = true

/** Administrator endpoints for event packs. */
export const adminEventsService = {
  list: (filters: PageQuery & { status?: EventStatus }, signal?: AbortSignal) => apiRequest<PageResponse<EventPack>>(`${path}${queryString(filters)}`, { authenticated, signal }),
  get: (id: ApiId, signal?: AbortSignal) => apiRequest<EventPack>(`${path}/${encodeURIComponent(id)}`, { authenticated, signal }),
  create: (json: EventPackInput) => apiRequest<EventPack>(path, { authenticated, method: 'POST', json }),
  update: (id: number, json: Partial<EventPackInput>) => apiRequest<EventPack>(`${path}/${id}`, { authenticated, method: 'PUT', json }),
  cancel: (id: number) => apiRequest<void>(`${path}/${id}`, { authenticated, method: 'DELETE' }),
}
