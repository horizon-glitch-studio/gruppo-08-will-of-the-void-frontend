import type { Card } from '@/shared/api/cards'
import type { CollectionItem } from './api/collection'

/** Orders of the owned cards (Cards and the deck editor). Catalog order when none is chosen. */
export const CARD_SORTS = {
  catalog: 'Faction',
  newest: 'Newest first',
  oldest: 'Oldest first',
  rarest: 'Rarest first',
  common: 'Most common first',
  copies: 'Most copies first',
} as const

/** Orders for the catalog, whose cards have no acquisition date or quantity. */
export const CATALOG_SORTS = { catalog: CARD_SORTS.catalog, rarest: CARD_SORTS.rarest, common: CARD_SORTS.common } as const

export type CardSort = keyof typeof CARD_SORTS

/** Reads a sort from the URL or a field: the catalog order when it is missing or unknown. */
export function toCardSort(value: string | null, catalog = false): CardSort {
  return value !== null && Object.hasOwn(catalog ? CATALOG_SORTS : CARD_SORTS, value) ? (value as CardSort) : 'catalog'
}

/**
 * Catalog order: faction (Lava, Electro, Radio, Ice, Metal, Matte, Gem, Noble Gas: the order of their ids),
 * then from the rarest rarity (higher sortOrder) to the most common, then name.
 */
export function catalogOrder(a: { card: Card }, b: { card: Card }) {
  return a.card.faction.id - b.card.faction.id || b.card.rarity.sortOrder - a.card.rarity.sortOrder || a.card.name.localeCompare(b.card.name)
}

/** Sorts catalog cards without using ownership data. */
export function sortCatalog<T extends { card: Card }>(items: T[], sort: CardSort) {
  if (sort === 'catalog') return [...items].sort(catalogOrder)
  const direction = sort === 'common' ? 1 : -1
  return [...items].sort((a, b) => direction * (a.card.rarity.sortOrder - b.card.rarity.sortOrder) || catalogOrder(a, b))
}

/** Sorts a copy of the owned cards. Ties keep the catalog order. */
export function sortCards(items: CollectionItem[], sort: CardSort) {
  // Arrival to the minute: the cards of one pack arrive a few milliseconds apart, so they tie and keep the catalog order
  const arrived = (item: CollectionItem) => Math.floor(new Date(item.acquiredAt).getTime() / 60000)
  const order = {
    catalog: () => 0,
    newest: (a: CollectionItem, b: CollectionItem) => arrived(b) - arrived(a),
    oldest: (a: CollectionItem, b: CollectionItem) => arrived(a) - arrived(b),
    rarest: (a: CollectionItem, b: CollectionItem) => b.card.rarity.sortOrder - a.card.rarity.sortOrder,
    common: (a: CollectionItem, b: CollectionItem) => a.card.rarity.sortOrder - b.card.rarity.sortOrder,
    copies: (a: CollectionItem, b: CollectionItem) => b.quantity - a.quantity,
  }[sort]
  return [...items].sort((a, b) => order(a, b) || catalogOrder(a, b))
}

/** Cover of a deck: the chosen card when it is still in the deck, else the rarest card (higher sortOrder), the lowest id on a tie. None for an empty deck. */
export function deckCover(cards: { card: Card }[], coverCardId: number | null): Card | undefined {
  const chosen = cards.find(({ card }) => card.id === coverCardId)
  return (chosen ?? [...cards].sort((a, b) => b.card.rarity.sortOrder - a.card.rarity.sortOrder || a.card.id - b.card.id)[0])?.card
}
