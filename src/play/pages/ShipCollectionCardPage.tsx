import { useCallback, useState } from 'react'
import { useParams } from 'react-router'
import { cardsService } from '@/shared/api/cards'
import { formatDate, formatDateTime } from '@/shared/dates'
import { Skeleton, SkeletonBlock } from '@/shared/components/Loading'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { CardFace } from '@/shared/components/card/CardFace'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { collectionService } from '../api/collection'
import { usePageTitle } from '../hooks/usePageTitle'
import styles from './ShipCollectionCardPage.module.css'

/**
 * Card screen: one owned card in detail, with its copies and the factions it prevails over or is overpowered by.
 * The card shows without its description, so more of the art is visible: the description has its own section beside it, under the matchups.
 */
export function ShipCollectionCardPage() {
  const { cardId = '' } = useParams()
  const { user } = useCurrentUser()
  const load = useCallback((signal: AbortSignal) => collectionService.get(cardId, signal), [cardId])
  const { status, data, errorMessage, reload } = useApiQuery(load)
  usePageTitle(status === 'success' ? data.card.name : undefined)

  // Factions and advantages come from the public game rules. If this call fails, the page still shows the card
  // and only the matchups are left out.
  const gameData = useApiQuery(cardsService.getGameData)

  const card = status === 'success' ? data.card : undefined
  const advantages = gameData.status === 'success' ? gameData.data.advantages : []
  const factions = gameData.status === 'success' ? gameData.data.factions : []
  const nameOf = (factionId: number) => factions.find((faction) => faction.id === factionId)?.name ?? ''

  // Inert factions (Gem, Noble Gas) never give or receive an advantage, so both lists are empty for them.
  const prevailsOver = card ? advantages.filter((item) => item.dominantFactionId === card.faction.id).map((item) => nameOf(item.dominatedFactionId)) : []
  const overpoweredBy = card ? advantages.filter((item) => item.dominatedFactionId === card.faction.id).map((item) => nameOf(item.dominantFactionId)) : []
  const [now] = useState(Date.now)
  const left = data?.expiresAt && new Date(data.expiresAt).getTime() < now

  return (
    <Skeleton
      loading={status === 'loading'}
      label="Loading card details…"
      fallback={
        <div className={styles.page}>
          <div className={styles.card}>
            <SkeletonBlock shape="card" />
          </div>
          <div className={`column gap-s ${styles.info}`}>
            <div className={styles.facts}>
              {['copies', 'date'].map((fact) => (
                <div className="column gap-xs" key={fact}>
                  <SkeletonBlock width="4rem" />
                  <SkeletonBlock shape="heading" width="6rem" />
                </div>
              ))}
            </div>
            <SkeletonBlock width="45%" />
          </div>
        </div>
      }
    >
      {status !== 'loading' && (
        <div className={styles.page}>
          {/* A card the Summoner does not own gives a "could not be found" message. */}
          {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
          {status === 'success' && (
            <>
              <div className={styles.card} data-left={left || undefined}>
                <CardFace card={data.card} headingLevel={2} sizes="(min-width: 40rem) 20rem, 80vw" loading="eager" description={false} />
              </div>

              <div className={styles.info}>
                <dl className={styles.facts}>
                  <div>
                    <dt>Copies</dt>
                    <dd>{data.quantity}</dd>
                  </div>
                  <div>
                    <dt>Arrived</dt>
                    <dd>
                      <time dateTime={data.acquiredAt}>{formatDate(data.acquiredAt, user.timezone)}</time>
                    </dd>
                  </div>
                  {/* Wanderer time left: expiresAt is null for every other rarity. The rules say it must always be visible. */}
                  {data.expiresAt && (
                    <div>
                      <dt>{left ? 'Left' : 'Leaves'}</dt>
                      <dd>
                        <time dateTime={data.expiresAt}>{formatDateTime(data.expiresAt, user.timezone)}</time>
                      </dd>
                    </div>
                  )}
                </dl>

                {/* Faction matchups, with the terms of the rules. Only elemental factions have them. */}
                {(prevailsOver.length > 0 || overpoweredBy.length > 0) && (
                  <section aria-labelledby="matchups" className="column gap-xs">
                    <h2 id="matchups" className="h3">
                      Matchups
                    </h2>
                    {prevailsOver.length > 0 && (
                      <p className={styles.prevails}>
                        <span aria-hidden="true">▲ </span>Prevails over {prevailsOver.join(', ')}
                      </p>
                    )}
                    {overpoweredBy.length > 0 && (
                      <p className={styles.overpowered}>
                        <span aria-hidden="true">▼ </span>Overpowered by {overpoweredBy.join(', ')}
                      </p>
                    )}
                  </section>
                )}

                {data.card.description && (
                  <section aria-labelledby="card-description" className="column gap-xs">
                    <h2 id="card-description" className="h3">
                      Description
                    </h2>
                    <p>{data.card.description}</p>
                  </section>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </Skeleton>
  )
}
