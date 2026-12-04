import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { cardsService } from '@/shared/api/cards'
import { LoadingStatus, Skeleton, SkeletonBlock, SkeletonCards } from '@/shared/components/Loading'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { CardFace } from '@/shared/components/card/CardFace'
import { formatDate, formatDateTime } from '@/shared/dates'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { collectionService } from '../api/collection'
import { sortCards, toCardSort } from '../cardSort'
import { CardFilters } from '../components/CardFilters'
import { LinkTabs } from '../components/LinkTabs'
import { Pagination } from '../components/Pagination'
import { toInt, useUrlParams } from '../hooks/useUrlParams'
import { plural } from '../labels'
import { paths } from '../routes/paths'
import { timeUntil } from '../timeLeft'
import styles from './ShipCollectionPage.module.css'

const PAGE_SIZE = 20

/**
 * Largest width of a grid column, about 23.75rem with --card-min: 15.5rem (two columns just before a third fits). Two columns below 40rem.
 * No min() or max() here: Safari does not support them in sizes.
 */
const CARD_SIZES = '(min-width: 40rem) 24rem, calc(50vw - 1.5rem)'

/**
 * Collection screen: owned cards with filters, and the Archive tab with the Wanderers that left.
 * The Cards tab loads the whole collection once and filters, searches, sorts and paginates it in the browser:
 * a filter shows at once, without a request. Only "Only cards I can play" asks the backend again, because the backend decides
 * which cards can go in a deck. The Archive stays paginated by the backend.
 */
export function ShipCollectionPage() {
  const [params, update] = useUrlParams()
  const { user } = useCurrentUser()
  const timeZone = user?.timezone
  const [now] = useState(Date.now)

  // Everything the user chooses lives in the URL (?tab=archive&q=fire&factionId=2&rarityId=3&sort=rarest&page=1),
  // so a filtered view can be linked and reloaded. Changes replace the history entry: Back leaves the page instead of undoing a filter.
  const archive = params.get('tab') === 'archive'
  const search = params.get('q') ?? ''
  const factionId = toInt(params.get('factionId'))
  const rarityId = toInt(params.get('rarityId'))
  const availableInDeck = params.get('availableInDeck') === 'true'
  const sort = toCardSort(params.get('sort'))
  const page = toInt(params.get('page'))
  const hasFilters = search.trim() !== '' || factionId !== undefined || rarityId !== undefined || availableInDeck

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
  const { status, data, errorMessage, refreshing, reload } = useApiQuery(load)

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
      {/* Sort and filters: only on the Cards tab, the Archive endpoint has none */}
      {!archive && (
        <CardFilters
          values={{ sort, rarityId: rarityId === undefined ? '' : String(rarityId), factionId: factionId === undefined ? '' : String(factionId), search, playable: availableInDeck }}
          onChange={(changes) =>
            update({
              ...('sort' in changes && { sort: changes.sort === 'catalog' ? undefined : changes.sort }),
              ...('rarityId' in changes && { rarityId: changes.rarityId || undefined }),
              ...('factionId' in changes && { factionId: changes.factionId || undefined }),
              ...('search' in changes && { q: changes.search || undefined }),
              ...('playable' in changes && { availableInDeck: changes.playable ? 'true' : undefined }),
              page: undefined,
            })
          }
          factions={gameData.status === 'success' ? gameData.data.factions : []}
          rarities={gameData.status === 'success' ? gameData.data.rarities : []}
          showPlayable
          error={gameData.status === 'error' ? 'Filters could not be loaded.' : undefined}
        />
      )}

      {!archive && gameData.status === 'loading' && <LoadingStatus size="inline" label="Loading faction and rarity options…" />}
      <Skeleton
        loading={status === 'loading'}
        label={archive ? 'Loading Archive…' : 'Loading cards…'}
        className="column gap-m"
        fallback={
          <div className="column gap-m">
            <SkeletonBlock width="5rem" />
            <SkeletonCards className={styles.grid} count={6} />
          </div>
        }
      >
        {refreshing && <LoadingStatus size="inline" label={archive ? 'Updating Archive…' : 'Updating cards…'} />}
        {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}

        {status === 'success' && data.kind === 'collection' && (
          <>
            {/* Distinct cards, not copies. A live region: the count changes as the filters change, with no page load */}
            <p className={styles.count} aria-live="polite" aria-busy={refreshing || undefined}>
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
      </Skeleton>
    </div>
  )
}
