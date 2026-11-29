import { useCallback, useState } from 'react'
import { useParams } from 'react-router'
import { cardsService } from '@/shared/api/cards'
import { formatDate, formatDateTime } from '@/shared/dates'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { CardFace } from '@/shared/components/card/CardFace'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { collectionService } from '../api/collection'
import { usePageTitle } from '../hooks/usePageTitle'

/** Bonus of an advantage, for example "+3 ATK". */
function bonus({ type, value }: { type: string; value: number }) {
  return `+${value} ${type === 'ATTACK' ? 'ATK' : type === 'DEFENSE' ? 'DEF' : type}`
}

/** Card screen: one owned card in detail, with its copies and the factions it prevails over or is overpowered by. */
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
  const prevailsOver = card ? advantages.filter((item) => item.dominantFactionId === card.faction.id).map((item) => `${nameOf(item.dominatedFactionId)} (${bonus(item)})`) : []
  const overpoweredBy = card ? advantages.filter((item) => item.dominatedFactionId === card.faction.id).map((item) => `${nameOf(item.dominantFactionId)} (${bonus(item)})`) : []
  const [now] = useState(Date.now)
  const left = data?.expiresAt && new Date(data.expiresAt).getTime() < now

  return (
    <section>
      {status === 'loading' && <output>Loading…</output>}

      {/* A card the Summoner does not own gives a "could not be found" message. */}
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}

      {status === 'success' && (
        <>
          <CardFace card={data.card} headingLevel={2} sizes="(min-width: 40rem) 20rem, 80vw" loading="eager" />

          <p>
            Copies owned: {data.quantity}
            <br />
            Arrived on <time dateTime={data.acquiredAt}>{formatDate(data.acquiredAt, user.timezone)}</time>
          </p>

          {/* Wanderer time left: expiresAt is null for every other rarity. The rules say it must always be visible. */}
          {data.expiresAt && (
            <p>
              {left ? 'Left on' : 'Leaves on'} <time dateTime={data.expiresAt}>{formatDateTime(data.expiresAt, user.timezone)}</time>
            </p>
          )}

          {/* Faction matchups, with the terms of the rules. Only elemental factions have them. */}
          {(prevailsOver.length > 0 || overpoweredBy.length > 0) && (
            <section aria-labelledby="matchups">
              <h2 id="matchups" className="h3">
                Matchups
              </h2>
              {prevailsOver.length > 0 && (
                <p>
                  <span aria-hidden="true">▲ </span>Prevails over: {prevailsOver.join(', ')}
                </p>
              )}
              {overpoweredBy.length > 0 && (
                <p>
                  <span aria-hidden="true">▼ </span>Overpowered by: {overpoweredBy.join(', ')}
                </p>
              )}
            </section>
          )}
        </>
      )}
    </section>
  )
}
