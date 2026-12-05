import { ApiError, apiRequest } from '@/shared/api/client'
import { queryString, type PageQuery, type PageResponse } from '@/shared/api/queries'
import { usersService } from '@/shared/api/users'

/** An accepted friendship, seen from the current player. avatar is the avatar key, as in the player profile. */
export interface Friend {
  friendshipId: number
  playerId: number
  username: string
  avatar: string | null
  trophies: number
  /** When the request was accepted. */
  since: string
}

/** A pending friend request: incoming is waiting for the current player's answer, outgoing for the other Summoner's. */
export interface FriendRequest {
  friendshipId: number
  playerId: number
  username: string
  avatar: string | null
  createdAt: string
  direction: 'incoming' | 'outgoing'
}

/** Where the current player stands with another Summoner, from the lists below. */
export type Relationship = { kind: 'none' } | { kind: 'friend'; friend: Friend } | { kind: 'incoming' | 'outgoing'; request: FriendRequest }

/** Most friends a Summoner can have, and the largest page the API returns: one page holds them all. */
export const MAX_FRIENDS = 100

const authenticated = true

/** Public profiles, Summoner lookup and friendships. Lists are newest first. */
export const communityService = {
  getSummoner: usersService.getPublic,
  // The partial search endpoint is pending (G14): exact-username lookup
  async searchSummoners(username: string, signal?: AbortSignal) {
    if (!username) return []
    try {
      return [await usersService.getPublic(username, signal)]
    } catch (error) {
      if (error instanceof ApiError && error.status === 404 && error.code === 'PLAYER_NOT_FOUND') return []
      throw error
    }
  },
  listFriends: (query: PageQuery = {}, signal?: AbortSignal) => apiRequest<PageResponse<Friend>>(`/friends${queryString(query)}`, { authenticated, signal }),
  listFriendRequests: (direction: FriendRequest['direction'], query: PageQuery = {}, signal?: AbortSignal) =>
    apiRequest<PageResponse<FriendRequest>>(`/friend-requests${queryString({ direction, ...query })}`, { authenticated, signal }),
  sendFriendRequest: (username: string) => apiRequest<FriendRequest>('/friend-requests', { authenticated, method: 'POST', json: { username } }),
  acceptFriendRequest: (friendshipId: number) => apiRequest<Friend>(`/friend-requests/${friendshipId}/accept`, { authenticated, method: 'POST' }),
  rejectFriendRequest: (friendshipId: number) => apiRequest<void>(`/friend-requests/${friendshipId}/reject`, { authenticated, method: 'POST' }),
  /** Removes a friend, or cancels a sent request. */
  removeFriendship: (friendshipId: number) => apiRequest<void>(`/friends/${friendshipId}`, { authenticated, method: 'DELETE' }),
  /** Friends and pending requests in both directions, first page of 100 each: the friends list is never longer, sent requests stop at 10. */
  async listAll(signal?: AbortSignal) {
    const size = MAX_FRIENDS
    const [friends, incoming, outgoing] = await Promise.all([
      communityService.listFriends({ size }, signal),
      communityService.listFriendRequests('incoming', { size }, signal),
      communityService.listFriendRequests('outgoing', { size }, signal),
    ])
    return { friends, incoming, outgoing }
  },
  /** Friendship or request between the current player and username. The API has no direct lookup, so it reads the lists. */
  async relationshipWith(username: string, signal?: AbortSignal): Promise<Relationship> {
    const { friends, incoming, outgoing } = await communityService.listAll(signal)
    const same = (other: string) => other.toLowerCase() === username.toLowerCase()
    const friend = friends.items.find((item) => same(item.username))
    if (friend) return { kind: 'friend', friend }
    const request = [...incoming.items, ...outgoing.items].find((item) => same(item.username))
    return request ? { kind: request.direction, request } : { kind: 'none' }
  },
  // Placeholders: the notifications are not connected yet
  listNotifications: (): Promise<{ id: number; type: string }[]> => Promise.resolve([]),
  unreadCount: (): Promise<{ count: number }> => Promise.resolve({ count: 0 }),
}
