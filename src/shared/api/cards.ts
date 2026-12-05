import { apiRequest } from './client'
import { queryString, type ApiId, type PageQuery, type PageResponse } from './queries'

interface Faction {
  id: number
  name: string
  inert: boolean
}

interface Rarity {
  id: number
  name: string
  sortOrder: number
  maxCopiesPerDeck: number
  maxPerDeck: number | null
  durationDays: number | null
  tradeable: boolean
}

export interface Card {
  id: number
  name: string
  description: string | null
  /** Image path without width and extension, as `/cards/lava/basaltaur`: see cardImage. */
  imageUrl: string | null
  /** What the image shows, for its alt text. Null for a card without image. */
  imageAlt: string | null
  faction: Faction
  rarity: Rarity
  attack: number
  defense: number
}

export interface CardFilters extends PageQuery {
  factionId?: number
  rarityId?: number
  search?: string
  sort?: 'id' | 'name' | 'attack' | 'defense' | 'rarity'
}

interface GameData {
  factions: Faction[]
  rarities: Rarity[]
  advantages: { dominantFactionId: number; dominatedFactionId: number; type: string; value: number }[]
  deckRules: { deckSize: number; maxPerElementalFaction: number; maxSavedDecks: number }
  /** Shard amounts of the bonuses, already computed by the backend from its configuration (app.economy). */
  economy: Economy
}

/** Shard amounts and conditions of the economy (GET /game-data). Amounts in Shards, days and opponents as counts. */
export interface Economy {
  daily: number
  registration: number
  comeback: number
  email: number
  invite: number
  /** First time a Summoner reaches an Orbit in a season. */
  orbit: number
  /** End of season reward for the Orbit held at the reset. */
  seasonOrbit1: number
  seasonOrbit2: number
  seasonOrbit3: number
  seasonOrbit4: number
  /** Days away that earn the comeback bonus. */
  comebackAbsenceDays: number
  /** Days between two comeback bonuses. */
  comebackIntervalDays: number
  /** Different opponents the invited Summoner must battle before the invite bonus. */
  inviteRequiredOpponents: number
}

const list = (filters: CardFilters = {}, signal?: AbortSignal) => apiRequest<PageResponse<Card>>(`/cards${queryString(filters)}`, { signal })

/** Reads the active catalog, including cards on every page of the API. */
async function listAll(signal?: AbortSignal) {
  const cards: Card[] = []
  let totalPages = 1
  for (let page = 0; page < totalPages; page++) {
    const result = await list({ page, size: 100 }, signal)
    cards.push(...result.items)
    totalPages = result.totalPages
  }
  return cards
}

/** Public card catalog and game rules. */
export const cardsService = {
  list,
  listAll,
  get: (id: ApiId, signal?: AbortSignal) => apiRequest<Card>(`/cards/${encodeURIComponent(id)}`, { signal }),
  getGameData: (signal?: AbortSignal) => apiRequest<GameData>('/game-data', { signal }),
}
