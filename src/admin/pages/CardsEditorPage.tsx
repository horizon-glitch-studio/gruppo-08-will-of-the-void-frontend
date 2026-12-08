import { ArrowLeftIcon } from '@phosphor-icons/react'
import { useCallback } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { cardsService } from '@/shared/api/cards'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { LoadingStatus } from '@/shared/components/Loading'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { adminCardsService } from '../api/cards'
import { AdminPageHeader } from '../components/AdminPageHeader'
import { CardEditorForm } from '../components/CardEditorForm'
import styles from './CardsPage.module.css'

/** Loads the card and form options for creating or editing a catalog entry. */
export function CardsEditorPage() {
  const { cardId } = useParams()
  const { state } = useLocation()
  const catalog = typeof state?.catalog === 'string' && /^\/cards(?:\?|$)/.test(state.catalog) ? state.catalog : '/cards'
  const load = useCallback((signal: AbortSignal) => (cardId ? adminCardsService.get(cardId, signal) : Promise.resolve(null)), [cardId])
  const card = useApiQuery(load)
  const gameData = useApiQuery(cardsService.getGameData)

  return (
    <section className={`column gap-m ${styles.ship}`}>
      <div className="column gap-2xs">
        <div>
          <Link className="row gap-3xs" to={catalog}>
            <ArrowLeftIcon size={16} aria-hidden="true" />
            Back to cards
          </Link>
        </div>
        <AdminPageHeader title={cardId ? 'Edit card' : 'New card'} />
      </div>
      {(card.status === 'loading' || gameData.status === 'loading') && <LoadingStatus label="Loading card editor…" />}
      {card.errorMessage && <ErrorBox message={card.errorMessage} onRetry={card.reload} />}
      {gameData.errorMessage && <ErrorBox message={gameData.errorMessage} onRetry={gameData.reload} />}
      {card.status === 'success' && gameData.data && (
        <CardEditorForm key={cardId ?? 'new'} card={card.data} factions={gameData.data.factions} rarities={gameData.data.rarities} catalog={catalog} created={state?.created === true} />
      )}
    </section>
  )
}
