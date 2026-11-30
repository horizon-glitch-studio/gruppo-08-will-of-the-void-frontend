import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { cardsService } from '@/shared/api/cards'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { CardFace } from '@/shared/components/card/CardFace'
import { formatDate, formatDateTime } from '@/shared/dates'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { collectionService, type CollectionItem } from '../api/collection'
import { LinkTabs } from '../components/LinkTabs'
import { Pagination } from '../components/Pagination'
import { plural } from '../labels'
import { paths } from '../routes/paths'
import { timeUntil } from '../timeLeft'
import styles from './ShipCollectionPage.module.css'

const PAGE_SIZE = 20

/**
 * Largest width of a grid column, about 18.5rem with --_column-min: 12rem (ShipCollectionPage.module.css). Two columns below 40rem.
 * No min() or max() here: Safari does not support them in sizes.
 */
const CARD_SIZES = '(min-width: 40rem) 18.5rem, calc(50vw - 1.5rem)'

/** Reads a whole number from the URL. Returns undefined when it is missing or not valid. */
function toInt(value: string | null) {
  if (value === null || value === '') return undefined
  const number = Number(value)
  return Number.isInteger(number) && number >= 0 ? number : undefined
}

/** Orders of the Cards tab. Catalog order when the URL has none. */
const SORTS = {
  catalog: 'Faction',
  newest: 'Newest first',
  oldest: 'Oldest first',
  rarest: 'Rarest first',
  common: 'Most common first',
  copies: 'Most copies first',
} as const
type Sort = keyof typeof SORTS

function toSort(value: string | null): Sort {
  return value !== null && value in SORTS ? (value as Sort) : 'catalog'
}

/**
 * Catalog order: faction (Lava, Electro, Radio, Ice, Metal, Matte, Gem, Noble Gas: the order of their ids),
 * then from the rarest rarity (higher sortOrder) to the most common, then name.
 */
function catalogOrder(a: CollectionItem, b: CollectionItem) {
  return a.card.faction.id - b.card.faction.id || b.card.rarity.sortOrder - a.card.rarity.sortOrder || a.card.name.localeCompare(b.card.name)
}

/** Sorts a copy of the cards. Ties keep the catalog order. */
function sortCards(items: CollectionItem[], sort: Sort) {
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

/**
 * Collection screen: owned cards with filters, and the Archive tab with the Wanderers that left.
 * The Cards tab loads the whole collection once and filters, searches, sorts and paginates it in the browser:
 * a filter shows at once, without a request. Only "Only cards I can play" asks the backend again, because the backend decides
 * which cards can go in a deck. The Archive stays paginated by the backend.
 */
export function ShipCollectionPage() {
  const [params, setParams] = useSearchParams()
  const { user } = useCurrentUser()
  const timeZone = user?.timezone
  const [now] = useState(Date.now)

  // Everything the user chooses lives in the URL (?tab=archive&q=fire&factionId=2&rarityId=3&sort=rarest&page=1),
  // so a filtered view can be linked, reloaded and reached with the back button.
  const archive = params.get('tab') === 'archive'
  const search = params.get('q') ?? ''
  const factionId = toInt(params.get('factionId'))
  const rarityId = toInt(params.get('rarityId'))
  const availableInDeck = params.get('availableInDeck') === 'true'
  const sort = toSort(params.get('sort'))
  const page = toInt(params.get('page'))
  const hasFilters = search.trim() !== '' || factionId !== undefined || rarityId !== undefined || availableInDeck

  /** Changes some URL parameters. A value of undefined removes the parameter. */
  function update(changes: Record<string, string | undefined>) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        for (const [key, value] of Object.entries(changes)) {
          if (value === undefined) next.delete(key)
          else next.set(key, value)
        }
        return next
      },
      { replace: true },
    )
  }

  // Factions and rarities for the filter menus. The same data feeds the card badges later.
  const gameData = useApiQuery(cardsService.getGameData)

  // The page number reloads only the Archive: the Cards tab paginates in the browser
  const archivePage = archive ? page : undefined
  const load = useCallback(
    async (signal: AbortSignal) => {
      if (archive) {
        const result = await collectionService.archive({ page: archivePage, size: PAGE_SIZE }, signal)
        return { kind: 'archive' as const, result }
      }
      const items = await collectionService.listAll({ availableInDeck: availableInDeck || undefined }, signal)
      return { kind: 'collection' as const, items }
    },
    [archive, archivePage, availableInDeck],
  )
  const { status, data, errorMessage, reload } = useApiQuery(load)

  // Cards tab: filter, search and sort the loaded collection, then cut the current page
  const owned = status === 'success' && data.kind === 'collection' ? data.items : []
  const query = search.trim().toLowerCase()
  const visible = sortCards(
    owned.filter(
      (item) =>
        (query === '' || item.card.name.toLowerCase().includes(query)) &&
        (factionId === undefined || item.card.faction.id === factionId) &&
        (rarityId === undefined || item.card.rarity.id === rarityId),
    ),
    sort,
  )
  const cardPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const cardPage = Math.min(page ?? 0, cardPages - 1)
  const shown = visible.slice(cardPage * PAGE_SIZE, (cardPage + 1) * PAGE_SIZE)

  return (
    <div className={`column gap-m ${styles.page}`}>
      <LinkTabs
        label="Collection sections"
        tone="ship"
        tabs={[
          { label: 'Cards', to: { search: '' }, current: !archive },
          { label: 'Archive', to: { search: '?tab=archive' }, current: archive },
        ]}
      />

      {/* Filters: only on the Cards tab, the Archive endpoint has none */}
      {!archive && (
        <form className={styles.filters} onSubmit={(event) => event.preventDefault()}>
          <Field type="search" label="Name" value={search} placeholder="Search by name…" onChange={(event) => update({ q: event.target.value || undefined, page: undefined })} />
          <Field as="select" label="Faction" value={factionId ?? ''} onChange={(event) => update({ factionId: event.target.value || undefined, page: undefined })}>
            <option value="">All factions</option>
            {gameData.status === 'success' &&
              gameData.data.factions.map((faction) => (
                <option key={faction.id} value={faction.id}>
                  {faction.name}
                </option>
              ))}
          </Field>
          <Field as="select" label="Rarity" value={rarityId ?? ''} onChange={(event) => update({ rarityId: event.target.value || undefined, page: undefined })}>
            <option value="">All rarities</option>
            {gameData.status === 'success' &&
              gameData.data.rarities.map((rarity) => (
                <option key={rarity.id} value={rarity.id}>
                  {rarity.name}
                </option>
              ))}
          </Field>
          <Field as="select" label="Sort" value={sort} onChange={(event) => update({ sort: event.target.value === 'catalog' ? undefined : event.target.value, page: undefined })}>
            {Object.entries(SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Field>
          <label className={styles.switch}>
            <input
              type="checkbox"
              // No aria-checked: the browser exposes the checked state of the native checkbox (ARIA in HTML)
              // oxlint-disable-next-line jsx-a11y/role-has-required-aria-props
              role="switch"
              checked={availableInDeck}
              onChange={(event) => update({ availableInDeck: event.target.checked ? 'true' : undefined, page: undefined })}
            />
            Only cards I can play
          </label>
          {hasFilters && (
            <Button tone="ship" onClick={() => update({ q: undefined, factionId: undefined, rarityId: undefined, availableInDeck: undefined, page: undefined })}>
              Clear filters
            </Button>
          )}
          {gameData.status === 'error' && <p role="alert">Filters could not be loaded.</p>}
        </form>
      )}

      {status === 'loading' && <output>Loading…</output>}
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}

      {status === 'success' && data.kind === 'collection' && (
        <>
          {/* Distinct cards, not copies. A live region: the count changes as the filters change, with no page load */}
          <p className={styles.count} aria-live="polite">
            {visible.length} {plural(visible.length, 'card')}
          </p>

          {visible.length === 0 && <p className={styles.empty}>{owned.length === 0 && !hasFilters ? 'You have no cards yet. Open a pack in the Shop.' : 'No cards match these filters.'}</p>}

          {shown.length > 0 && (
            <ul className={styles.grid}>
              {shown.map((item) => {
                const left = item.expiresAt !== null && new Date(item.expiresAt).getTime() < now
                return (
                  <li key={item.card.id} className={styles.item} data-left={left || undefined}>
                    <Link to={paths.card(item.card.id)} className={styles.cardLink}>
                      <CardFace card={item.card} headingLevel={2} sizes={CARD_SIZES} />
                    </Link>
                    {(item.quantity > 1 || item.expiresAt) && (
                      <p className={styles.caption}>
                        {item.quantity > 1 && <span>×{item.quantity} copies</span>}
                        {/* Wanderer time left: the rules say it must always be visible */}
                        {item.expiresAt &&
                          (left ? (
                            <span>
                              Left on <time dateTime={item.expiresAt}>{formatDate(item.expiresAt, timeZone)}</time>
                            </span>
                          ) : (
                            <span className={styles.leaving}>
                              Leaves{' '}
                              <time dateTime={item.expiresAt} title={formatDateTime(item.expiresAt, timeZone)}>
                                {timeUntil(item.expiresAt, now)}
                              </time>
                            </span>
                          ))}
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          <Pagination page={cardPage} totalPages={cardPages} tone="ship" onChange={(next) => update({ page: String(next) })} />
        </>
      )}

      {/* Archive: Wanderers that left, visible but not playable, so no link to a card screen */}
      {status === 'success' && data.kind === 'archive' && (
        <>
          <p className={styles.count}>
            {data.result.totalItems} {plural(data.result.totalItems, 'archived card')}
          </p>

          {data.result.items.length === 0 && <p className={styles.empty}>No Wanderer has left your Ship yet.</p>}

          {data.result.items.length > 0 && (
            <ul className={styles.grid}>
              {data.result.items.map((item) => (
                <li key={item.id} className={styles.item} data-left>
                  <CardFace card={item.card} headingLevel={2} sizes={CARD_SIZES} />
                  <p className={styles.caption}>
                    <span>
                      Left on <time dateTime={item.departedAt}>{formatDate(item.departedAt, timeZone)}</time>
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          )}

          <Pagination page={data.result.page} totalPages={data.result.totalPages} tone="ship" onChange={(next) => update({ page: String(next) })} />
        </>
      )}
    </div>
  )
}
