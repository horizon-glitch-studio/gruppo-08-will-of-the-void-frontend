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
import { collectionService } from '../api/collection'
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

/** Collection screen: owned cards with filters, and the Archive tab with the Wanderers that left. */
export function ShipCollectionPage() {
  const [params, setParams] = useSearchParams()
  const { user } = useCurrentUser()
  const timeZone = user?.timezone
  const [now] = useState(Date.now)

  // Everything the user chooses lives in the URL (?tab=archive&factionId=2&rarityId=3&page=1),
  // so a filtered view can be linked, reloaded and reached with the back button.
  const archive = params.get('tab') === 'archive'
  const factionId = toInt(params.get('factionId'))
  const rarityId = toInt(params.get('rarityId'))
  const availableInDeck = params.get('availableInDeck') === 'true'
  const page = toInt(params.get('page'))
  const hasFilters = factionId !== undefined || rarityId !== undefined || availableInDeck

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

  const load = useCallback(
    async (signal: AbortSignal) => {
      if (archive) {
        const result = await collectionService.archive({ page, size: PAGE_SIZE }, signal)
        return { kind: 'archive' as const, result }
      }
      const result = await collectionService.list({ factionId, rarityId, availableInDeck: availableInDeck || undefined, page, size: PAGE_SIZE }, signal)
      return { kind: 'collection' as const, result }
    },
    [archive, factionId, rarityId, availableInDeck, page],
  )
  const { status, data, errorMessage, reload } = useApiQuery(load)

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

      {/* Filters: only on the Cards tab, the Archive endpoint has none. Name search and sorting need the backend (G13). */}
      {!archive && (
        <form className={styles.filters} onSubmit={(event) => event.preventDefault()}>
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
            <Button tone="ship" onClick={() => update({ factionId: undefined, rarityId: undefined, availableInDeck: undefined, page: undefined })}>
              Clear filters
            </Button>
          )}
          {gameData.status === 'error' && <p role="alert">Filters could not be loaded.</p>}
        </form>
      )}

      {status === 'loading' && <output>Loading…</output>}
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}

      {status === 'success' && (
        <>
          {/* totalItems counts distinct cards, not copies */}
          <p className={styles.count}>
            {data.result.totalItems} {plural(data.result.totalItems, archive ? 'archived card' : 'card')}
          </p>

          {data.result.items.length === 0 && (
            <p className={styles.empty}>{archive ? 'No Wanderer has left your Ship yet.' : hasFilters ? 'No cards match these filters.' : 'You have no cards yet. Open a pack in the Shop.'}</p>
          )}

          {data.kind === 'collection' && data.result.items.length > 0 && (
            <ul className={styles.grid}>
              {data.result.items.map((item) => {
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

          {/* Archive: Wanderers that left, visible but not playable, so no link to a card screen */}
          {data.kind === 'archive' && data.result.items.length > 0 && (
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
