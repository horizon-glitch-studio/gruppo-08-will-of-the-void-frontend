import { apiRequest } from '@/shared/api/client'
import { queryString, type PageQuery, type PageResponse } from '@/shared/api/queries'

/**
 * A notification carries only its type and the ids of what it is about: the details are on the screen it leads to.
 * Kept by the server for 90 days, at most 500 per Summoner.
 */
export interface Notification {
  id: number
  type: string
  isRead: boolean
  createdAt: string
  battle: number | null
  trade: number | null
  card: number | null
  friendship: number | null
}

const authenticated = true
const base = '/users/me/notifications'

/** Notifications of the current player, newest first. */
export const notificationsService = {
  list: (query: PageQuery = {}, signal?: AbortSignal) => apiRequest<PageResponse<Notification>>(`${base}${queryString(query)}`, { authenticated, signal }),
  unreadCount: (signal?: AbortSignal) => apiRequest<{ count: number }>(`${base}/unread-count`, { authenticated, signal }),
  markRead: (id: number) => apiRequest<Notification>(`${base}/${id}`, { authenticated, method: 'PATCH', json: { isRead: true } }),
  markAllRead: () => apiRequest<void>(`${base}/read-all`, { authenticated, method: 'POST' }),
  remove: (id: number) => apiRequest<void>(`${base}/${id}`, { authenticated, method: 'DELETE' }),
}
