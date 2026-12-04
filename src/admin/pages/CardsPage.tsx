import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { adminCardsService } from '../api/cards'
import { AdminPageHeader } from '../components/AdminPageHeader'

/** Cards screen of the backoffice. */
export function CardsPage() {
  const { status, data: cards, errorMessage, reload } = useApiQuery(adminCardsService.list)

  return (
    <section className="column">
      <AdminPageHeader title="Cards" />
      {status === 'loading' && <output>Loading…</output>}
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
      {status === 'success' && <p>Catalog preview: {cards.map(({ name }) => name).join(', ')}</p>}
    </section>
  )
}
