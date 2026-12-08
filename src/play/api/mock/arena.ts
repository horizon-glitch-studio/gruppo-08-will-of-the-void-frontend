import type { PageResponse } from '@/shared/api/queries'
import type { CurrentUser, PublicProfile } from '@/shared/api/users'
import type { Orbit } from '@/shared/orbits'
import type { Battle, BattleResult, LeaderboardEntry, Season } from '../arena'

const playerRows = [
  ['FarOrbit', 1420, 'ORBIT_4', 45, 13, 2],
  ['StarCaller', 1060, 'ORBIT_4', 38, 17, 3],
  ['NovaPilot', 550, 'ORBIT_3', 26, 16, 2],
  ['EchoRider', 420, 'ORBIT_2', 18, 13, 1],
  ['LunaVega', 340, 'ORBIT_2', 15, 11, 2],
  ['AstralForge', 270, 'ORBIT_2', 13, 10, 1],
  ['OrbitKeeper', 180, 'ORBIT_1', 9, 8, 1],
  ['NovaSeeker', 120, 'ORBIT_1', 7, 8, 2],
  ['QuietComet', 75, 'ORBIT_1', 4, 5, 1],
] satisfies [string, number, Orbit, number, number, number][]

const summoners = playerRows.map(([username, trophies, league, wins, losses, draws], index): PublicProfile => {
  const matchesPlayed = wins + losses + draws
  return {
    id: -(index + 1),
    username,
    avatar: null,
    trophies,
    league,
    createdAt: '2026-10-06T08:00:00Z',
    stats: { matchesPlayed, wins, losses, draws, winRate: Math.round((wins / matchesPlayed) * 1000) / 10 },
  }
})

/** Fixed dates keep the Arena preview reproducible. */
export const mockSeason: Season = { id: 1, startsAt: '2026-11-16T00:00:00Z', endsAt: '2026-12-14T00:00:00Z' }

/** Finds a fictional Summoner by the same case-insensitive username used in profile links. */
export function mockSummoner(username: string) {
  return summoners.find((player) => player.username.toLowerCase() === username.toLowerCase())
}

/** Produces the same zero-based page shape as the Arena endpoints. */
export function mockPage<T>(items: T[], page: number, size: number): PageResponse<T> {
  return { items: items.slice(page * size, (page + 1) * size), page, size, totalItems: items.length, totalPages: Math.ceil(items.length / size) }
}

/** Ranks sample Summoners by Trophies, with shared positions for ties within the selected Orbit. */
export function mockLeaderboard(user: CurrentUser, orbit?: Orbit): LeaderboardEntry[] {
  const players = [...summoners.filter((player) => player.username.toLowerCase() !== user.username.toLowerCase()), user]
    .filter((player) => !orbit || player.league === orbit)
    .sort((a, b) => b.trophies - a.trophies || a.username.localeCompare(b.username))
  let position = 0
  return players.map(({ id, username, avatar, trophies, league }, index) => {
    if (trophies !== players[index - 1]?.trophies) position = index + 1
    return { id, username, avatar, trophies, orbit: league, position }
  })
}

const matchRows = [
  [2, 'RANKED', 'WIN', 30, 17, 16, false],
  [4, 'FRIEND', 'WIN', 30, 17, null, false],
  [7, 'QUICK', 'WIN', 20, 14, null, false],
  [3, 'RANKED', 'LOSS', 18, 30, -12, true],
  [8, 'QUICK', 'DRAW', 16, 16, null, false],
  [6, 'QUICK', 'LOSS', 12, 20, null, true],
  [0, 'RANKED', 'LOSS', 21, 30, -8, false],
  [4, 'FRIEND', 'WIN', 27, 23, null, true],
  [2, 'RANKED', 'WIN', 32, 26, 14, true],
] satisfies [number, Battle['mode'], 'WIN' | 'LOSS' | 'DRAW', number, number, number | null, boolean][]

/** Completed sample battles, including results where the current Summoner defended. */
export function mockBattleHistory(user: CurrentUser): Battle[] {
  return matchRows.map(([opponentIndex, mode, result, myEnergy, theirEnergy, delta, defending], index) => {
    const { id, username, avatar } = user
    const selected = summoners[opponentIndex]
    const rival = selected.username.toLowerCase() === username.toLowerCase() ? summoners[(opponentIndex + 1) % summoners.length] : selected
    const opponent = { id: rival.id, username: rival.username, avatar: rival.avatar }
    const player = { id, username, avatar }
    const playedAt = new Date(Date.UTC(2026, 10, 28 - index, 16)).toISOString()
    const opponentDelta = delta === null ? null : -delta
    return {
      id: -(index + 1),
      mode,
      status: 'PLAYED',
      challenger: defending ? opponent : player,
      opponent: defending ? player : opponent,
      outcome: result === 'DRAW' ? 'DRAW' : (result === 'WIN') === defending ? 'OPPONENT_WIN' : 'CHALLENGER_WIN',
      challengerEnergy: defending ? theirEnergy : myEnergy,
      opponentEnergy: defending ? myEnergy : theirEnergy,
      challengerTrophiesDelta: defending ? opponentDelta : delta,
      opponentTrophiesDelta: defending ? delta : opponentDelta,
      createdAt: playedAt,
      expiresAt: null,
      playedAt,
      rematchOfId: null,
    }
  })
}

/** Builds a saved result for a sample battle so the history opens the usual result page. */
export function mockBattleResult(user: CurrentUser, battleId: string): BattleResult | undefined {
  const battle = mockBattleHistory(user).find(({ id }) => String(id) === battleId)
  if (!battle || !battle.outcome || !battle.playedAt || battle.challengerEnergy === null || battle.opponentEnergy === null) return
  const winThreshold = battle.mode === 'QUICK' ? 20 : 30
  return {
    battleId: battle.id,
    mode: battle.mode,
    outcome: battle.outcome,
    endReason: Math.max(battle.challengerEnergy, battle.opponentEnergy) >= winThreshold ? 'ENERGY_THRESHOLD' : 'DECK_EXHAUSTED',
    winThreshold,
    challenger: { player: battle.challenger, energy: battle.challengerEnergy, trophiesDelta: battle.challengerTrophiesDelta },
    opponent: { player: battle.opponent, energy: battle.opponentEnergy, trophiesDelta: battle.opponentTrophiesDelta },
    playedAt: battle.playedAt,
  }
}

/** Enables the Arena fixtures explicitly, with live API data as the default. */
export const mockArenaEnabled = import.meta.env.VITE_MOCK_ARENA === 'true'
