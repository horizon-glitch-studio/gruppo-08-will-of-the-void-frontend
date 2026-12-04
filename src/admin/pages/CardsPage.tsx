import { authService } from '@/shared/api/auth'
import { Skeleton, SkeletonBlock, VoidSpinner } from '@/shared/components/Loading'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { adminCardsService } from '../api/cards'

/** Cards screen of the backoffice. */
export function CardsPage() {
  const { status, data: cards, errorMessage, reload } = useApiQuery(adminCardsService.list)
  const logout = useApiAction(authService.logout)

  return (
    <section>
      <title>Cards – Will of the Void admin</title>
      <h1>Cards</h1>
      <Skeleton loading={status === 'loading'} label="Loading the card catalog…" fallback={<SkeletonBlock width="min(100%, 32rem)" />}>
        {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
        {status === 'success' && <p>Catalog preview: {cards.map(({ name }) => name).join(', ')}</p>}
      </Skeleton>
      <button type="button" onClick={logout.run} disabled={logout.pending} aria-busy={logout.pending || undefined}>
        {logout.pending && <VoidSpinner />}
        {logout.pending ? ' Logging out…' : 'Log out'}
      </button>
      {logout.errorMessage && <ErrorBox message={logout.errorMessage} />}{' '}
    </section>
  )
}
