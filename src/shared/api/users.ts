import type { Orbit } from '@/shared/orbits'
import type { PlayerRole } from './auth'
import { apiRequest, replaceSessionTokens, setSession, type Tokens } from './client'

/** Battle record. winRate is a percentage with one decimal (wins / matches played × 100), 0 without battles. */
export interface BattleStats {
  matchesPlayed: number
  wins: number
  losses: number
  draws: number
  winRate: number
}

export interface PublicProfile {
  id: number
  username: string
  /** Key of a preset avatar (avatar_07), null when none is chosen. */
  avatar: string | null
  trophies: number
  league: Orbit
  stats: BattleStats
  createdAt: string
}

export interface CurrentUser extends PublicProfile {
  email: string
  emailVerified: boolean
  role: PlayerRole
  shardBalance: number
  defenseDeckId: number | null
  attackDeckId: number | null
  protectedUntil: string | null
  timezone: string
  /** When the time zone can change again (one change every 30 days), null when it can change now. */
  timezoneChangeAvailableAt: string | null
  inviteCode: string
  invitedBy: string | null
  /** Avatar key of the Summoner in invitedBy, null when they have none or nobody invited this player. */
  invitedByAvatar: string | null
  /** Challenges waiting for this player's answer. */
  pendingChallengesReceived: number
}

/** Settings of the account: the accessibility ones, applied to the whole platform (src/shared/preferences.ts), and automatic defense. */
export interface Settings {
  reduceMotion: boolean
  reduceTransparency: boolean
  /** Writes faction, rarity and advantages as text next to their color or icon. */
  showTextLabels: boolean
  /** On by default. Off: Friend, Quick and Rematch attacks against this player always create a challenge, even with a valid defense deck. Ranked is not affected. */
  automaticDefense: boolean
}

/**
 * A Summoner who registered with the current player's invite code, and their way to the invite bonus:
 * the inviter receives it once the invited Summoner has verified the email and faced requiredOpponents different opponents (distinctOpponents so far).
 */
export interface Invite {
  id: number
  username: string
  /** Avatar key, null when none is chosen. */
  avatar: string | null
  registeredAt: string
  emailVerified: boolean
  distinctOpponents: number
  requiredOpponents: number
  bonusReceived: boolean
}

const authenticated = true

/** Player profiles and preferences. */
export const usersService = {
  getMe: (signal?: AbortSignal) => apiRequest<CurrentUser>('/users/me', { authenticated, signal }),
  getPublic: (username: string, signal?: AbortSignal) => apiRequest<PublicProfile>(`/users/${encodeURIComponent(username)}`, { signal }),
  /** avatar: a key, or null for no avatar; a field left out does not change. */
  updateMe: (json: { avatar?: string | null; timezone?: string }) => apiRequest<CurrentUser>('/users/me', { authenticated, method: 'PATCH', json }),
  /** Summoners invited by the current player, newest first. */
  getInvites: (signal?: AbortSignal) => apiRequest<Invite[]>('/users/me/invites', { authenticated, signal }),
  getSettings: (signal?: AbortSignal) => apiRequest<Settings>('/users/me/settings', { authenticated, signal }),
  updateSettings: (json: Partial<Settings>) => apiRequest<Settings>('/users/me/settings', { authenticated, method: 'PATCH', json }),
  /** The backend revokes every refresh token and answers with new tokens: this device keeps its session with them, the others log in again. */
  async changePassword(currentPassword: string, newPassword: string) {
    replaceSessionTokens(await apiRequest<Tokens>('/users/me/password', { authenticated, method: 'PUT', json: { currentPassword, newPassword } }))
  },
  async deleteAccount(password: string) {
    await apiRequest<void>('/users/me', { authenticated, method: 'DELETE', json: { password } })
    setSession(null)
  },
}
