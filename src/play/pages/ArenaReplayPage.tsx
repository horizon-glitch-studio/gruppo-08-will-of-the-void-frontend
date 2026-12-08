import { useCallback } from 'react'
import { useParams } from 'react-router'
import { arenaService } from '@/play/api/arena'
import { cardsService } from '@/shared/api/cards'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { ReplayViewer, ReplayViewerSkeleton } from '../components/replay/ReplayViewer'
import type { CardCatalog } from '../components/replay/replayCards'
import { readReplay } from '../replay'

/** The whole catalog in one request (it holds fewer than 100 cards). A failure gives an empty catalog: the replay then draws the cards from its own data. */
async function loadCatalog(signal: AbortSignal): Promise<CardCatalog> {
  try {
    const page = await cardsService.list({ size: 100 }, signal)
    return new Map(page.items.map((card) => [card.id, card]))
  } catch (error) {
    if (signal.aborted) throw error
    return new Map()
  }
}

/** Replay screen: loads the replay of one match, already simulated by the server, together with the card catalog, and plays its events back. */
export function ArenaReplayPage() {
  const { battleId = '' } = useParams()
  const load = useCallback(
    async (signal: AbortSignal) => {
      const [replay, catalog] = await Promise.all([arenaService.replay(battleId, signal), loadCatalog(signal)])
      return { replay, catalog }
    },
    [battleId],
  )
  const { status, data, errorMessage, reload } = useApiQuery(load)

  // Not inside Skeleton: the viewer takes the height of the page, and announces the loading itself
  if (status === 'loading') return <ReplayViewerSkeleton />
  if (status === 'error') return <ErrorBox message={errorMessage} onRetry={reload} />

  const doc = readReplay(data.replay)
  if (!doc) return <p>This replay uses a format the viewer does not know.</p>

  return <ReplayViewer key={battleId} doc={doc} catalog={data.catalog} battleId={battleId} />
}
