import { useCallback, useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router'
import { ApiError } from '@/shared/api/client'
import { Button, ButtonLink } from '@/shared/components/Button'
import { Skeleton, SkeletonBlock, SkeletonCards, SkeletonText } from '@/shared/components/Loading'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { CardFace } from '@/shared/components/card/CardFace'
import { CardFlip } from '@/shared/components/card/CardFlip'
import { formatDateTime } from '@/shared/dates'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion'
import { shopService, type OpeningState } from '../api/shop'
import { paths } from '../routes/paths'
import { timeUntil } from '../timeLeft'
import styles from './ShopPackOpeningPage.module.css'

const NUMBER_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

/** Width of a card: two columns on a phone, 12rem from 40rem (five in a row on wide screens). */
const CARD_SIZES = '(min-width: 40rem) 12rem, calc(50vw - 1.5rem)'

/** Time between two cards turning, after a purchase. */
const REVEAL_STEP = 400

/**
 * Pack opening screen: the cards found in one pack. The result is loaded by id, so a reload keeps it.
 * Right after a purchase the cards arrive face down and turn one after the other ("Reveal all" skips the wait),
 * with "New" and the time left of a Wanderer, which only the purchase response has. From the history they are shown at once.
 * An id that is missing or another player's gives a message and the way to the opened packs, with no retry.
 */
export function ShopPackOpeningPage() {
  const { openingId = '' } = useParams()
  const location = useLocation()
  const { user } = useCurrentUser()
  const reducedMotion = usePrefersReducedMotion()
  const load = useCallback((signal: AbortSignal) => shopService.getOpening(openingId, signal), [openingId])
  const { status, data, error, errorMessage, reload } = useApiQuery(load)
  // Missing or another player's: the backend answers 404 for both, and trying again cannot help
  const notFound = error instanceof ApiError && error.status === 404

  const purchase = (location.state as OpeningState | null)?.openingId === Number(openingId) ? (location.state as OpeningState) : undefined
  const total = status === 'success' ? data.cards.length : 0
  // Cards drawn, copies included: a slot can hold more copies of one card
  const drawnCount = status === 'success' ? data.cards.reduce((sum, item) => sum + item.quantity, 0) : 0
  const [revealed, setRevealed] = useState(purchase && !reducedMotion ? 0 : Number.POSITIVE_INFINITY)
  const [now] = useState(Date.now)

  useEffect(() => {
    if (status !== 'success' || revealed >= total) return
    const timer = setTimeout(() => setRevealed((count) => count + 1), revealed === 0 ? REVEAL_STEP * 2 : REVEAL_STEP)
    return () => clearTimeout(timer)
  }, [status, revealed, total])

  const drawn = (cardId: number) => purchase?.cards.filter((item) => item.cardId === cardId) ?? []

  return (
    <Skeleton
      className={`column gap-m ${styles.page}`}
      loading={status === 'loading'}
      label="Loading the pack contents…"
      fallback={
        <div className="column gap-m">
          <div className={styles.intro}>
            <SkeletonText className={styles.lead} width="16rem" />
            <SkeletonBlock shape="button" label="Reveal all" />
          </div>
          <SkeletonCards className={styles.cards} count={purchase?.cards.length || 5} />
          <div className={styles.actions}>
            <SkeletonBlock shape="button" label="Buy another" />
            <SkeletonBlock shape="button" label="See your cards" />
          </div>
        </div>
      }
    >
      {status === 'error' &&
        (notFound ? (
          <div className="column gap-s">
            <ErrorBox message={errorMessage} />
            <ButtonLink to={paths.shopHistory} tone="shop" className={styles.back}>
              See your opened packs
            </ButtonLink>
          </div>
        ) : (
          <ErrorBox message={errorMessage} onRetry={reload} />
        ))}

      {status === 'success' && (
        <>
          <div className={styles.intro}>
            <p className={styles.lead}>
              {NUMBER_WORDS[drawnCount] ?? drawnCount} new {drawnCount === 1 ? 'passenger' : 'passengers'} on board
            </p>
            {revealed < total && <Button onClick={() => setRevealed(Number.POSITIVE_INFINITY)}>Reveal all</Button>}
          </div>

          {/* An ordered list: the order of the slots matters, but the API does not return the slot number */}
          <ol className={styles.cards}>
            {data.cards.map(({ card, quantity }, index) => {
              const items = drawn(card.id)
              const isNew = items.some((item) => item.isNew)
              const expiresAt = items.find((item) => item.expiresAt)?.expiresAt
              const shown = index < revealed
              return (
                <li key={`${card.id}-${index}`} className={styles.slot}>
                  <CardFlip revealed={shown}>
                    <CardFace card={card} headingLevel={2} sizes={CARD_SIZES} loading="eager" />
                  </CardFlip>
                  {/* Shown when the card turns, so nobody reads it before */}
                  {shown && (isNew || quantity > 1 || expiresAt) && (
                    <p className={styles.caption}>
                      {isNew && <span>New</span>}
                      {quantity > 1 && <span>×{quantity} copies</span>}
                      {expiresAt && (
                        <span className={styles.leaving} title={formatDateTime(expiresAt, user.timezone)}>
                          Leaves {timeUntil(expiresAt, now)}
                        </span>
                      )}
                    </p>
                  )}
                </li>
              )
            })}
          </ol>

          <div className={styles.actions}>
            <ButtonLink to={paths.shopPacks} tone="shop" variant="primary">
              Buy another
            </ButtonLink>
            <ButtonLink to={paths.cards} tone="ship">
              See your cards
            </ButtonLink>
          </div>
        </>
      )}
    </Skeleton>
  )
}
