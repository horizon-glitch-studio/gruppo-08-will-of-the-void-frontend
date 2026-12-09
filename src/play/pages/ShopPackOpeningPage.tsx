import { useCallback, useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router'
import type { Card } from '@/shared/api/cards'
import { ApiError } from '@/shared/api/client'
import { ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Skeleton, SkeletonBlock, SkeletonCards, SkeletonText } from '@/shared/components/Loading'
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
/** The symbol on the card back: 62% of the card. */
const BACK_SIZES = '(min-width: 40rem) 7.5rem, calc(31vw - 1rem)'

/** Time between two cards turning, after a purchase. */
const REVEAL_STEP = 400

/** A count as a word inside a sentence: "two". */
const word = (count: number) => (NUMBER_WORDS[count] ?? String(count)).toLowerCase()

/** Names as in a sentence: "A", "A and B", "A, B and C". */
function joinNames(names: string[]) {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** First line of the Void: the cards drawn, and how many are new. Only the purchase knows which cards are new: from the history, the count alone. */
function passengersLine(drawn: number, newCount: number | undefined) {
  const head = `${NUMBER_WORDS[drawn] ?? drawn} ${drawn === 1 ? 'passenger' : 'passengers'} on board.`
  if (newCount === undefined) return head
  if (newCount === 0) return `${head} You already knew ${drawn === 1 ? 'it' : 'all of them'}.`
  if (newCount >= drawn) return `${head} ${drawn === 1 ? 'A stranger' : 'All strangers'}. Interesting.`
  return `${head} ${NUMBER_WORDS[newCount] ?? newCount} ${newCount === 1 ? 'is' : 'are'} new to your Ship.`
}

/**
 * Second line of the Void, for the rarest cards found: Wanderers (Noble Gas, the only rarity with a duration), then Elect (Gem), then Champion.
 * Elect and Champion are the rarity names of the backend. No line without any of them.
 */
function rarityLine(cards: Card[]) {
  const names = (test: (card: Card) => boolean) => [...new Set(cards.filter(test).map((card) => card.name))]
  const wanderers = names((card) => card.rarity.durationDays !== null)
  if (wanderers.length === 1) return `Not every day you meet a Noble Gas. Enjoy ${wanderers[0]}'s company. It won't last long.`
  if (wanderers.length > 1) return `Not every day you meet ${word(wanderers.length)} Noble Gases. Enjoy the company of ${joinNames(wanderers)}. It won't last long.`
  const gems = names((card) => card.rarity.name === 'Elect')
  if (gems.length === 1) return `How delightful, a Gem. Not even I can digest them. Let ${gems[0]} lead your creatures to victory.`
  if (gems.length > 1) return `How delightful, ${word(gems.length)} Gems. Not even I can digest them. Let ${joinNames(gems)} lead your creatures to victory.`
  const champions = names((card) => card.rarity.name === 'Champion')
  if (champions.length === 1) return `One of them is a Champion: ${champions[0]}.`
  if (champions.length > 1) return `${NUMBER_WORDS[champions.length] ?? champions.length} of them are Champions: ${joinNames(champions)}.`
  return undefined
}

/**
 * Pack opening screen: the cards found in one pack. The result is loaded by id, so a reload keeps it.
 * Right after a purchase the cards arrive face down and turn one after the other,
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
  const newCount = purchase?.cards.filter((item) => item.isNew).length
  const rarity = status === 'success' ? rarityLine(data.cards.map((item) => item.card)) : undefined

  return (
    <Skeleton
      className={`column gap-m ${styles.page}`}
      loading={status === 'loading'}
      label="Loading the pack contents…"
      fallback={
        <div className="column gap-m">
          <div className={styles.intro}>
            <SkeletonText className={styles.lead} width="16rem" />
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
            <ButtonLink to={`${paths.shopHistory}?tab=packs`} tone="shop" className={styles.back}>
              See your opened packs
            </ButtonLink>
          </div>
        ) : (
          <ErrorBox message={errorMessage} onRetry={reload} />
        ))}

      {status === 'success' && (
        <>
          <div className={styles.intro}>
            {/* The voice of the Void. The rarity line names the cards: it shows once they have all turned, in a space kept from the start */}
            <div className={`glass ${styles.lead}`}>
              <p>{passengersLine(drawnCount, newCount)}</p>
              {rarity && <p className={revealed < total ? styles.waiting : undefined}>{rarity}</p>}
            </div>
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
                  <CardFlip revealed={shown} backSizes={BACK_SIZES}>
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
