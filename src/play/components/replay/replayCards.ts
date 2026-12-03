import type { Card } from '@/shared/api/cards'
import type { CardSnapshot } from '../../replay'

/** Cards of the catalog by id, for the faces of the creatures in a replay. Empty when the catalog could not be loaded. */
export type CardCatalog = ReadonlyMap<number, Card>

/**
 * The card to draw for a creature of the replay: the catalog card (art, description, rarity steps) with the stats of the snapshot,
 * which are the ones the battle was played with. Without the catalog card (not loaded, or no longer in the catalog)
 * the snapshot alone: name, faction, rarity and stats, no art.
 */
export function replayCard(snapshot: CardSnapshot, catalog: CardCatalog): Card {
  const known = catalog.get(snapshot.cardId)
  if (known) return { ...known, attack: snapshot.baseAttack, defense: snapshot.baseDefense }
  return {
    id: snapshot.cardId,
    name: snapshot.name,
    description: null,
    imageUrl: null,
    imageAlt: null,
    faction: { id: 0, name: snapshot.faction, inert: false },
    rarity: { id: 0, name: snapshot.rarity, sortOrder: 0, maxCopiesPerDeck: 0, maxPerDeck: null, durationDays: null, tradeable: false },
    attack: snapshot.baseAttack,
    defense: snapshot.baseDefense,
  }
}
