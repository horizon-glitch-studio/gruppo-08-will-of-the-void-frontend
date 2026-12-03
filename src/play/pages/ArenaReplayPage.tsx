import { useCallback } from 'react'
import { useParams } from 'react-router'
import { arenaService } from '@/play/api/arena'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { ReplayViewer } from '../components/replay/ReplayViewer'
import { readReplay } from '../replay'

/** Replay screen: loads the replay of one match, already simulated by the server, and plays its events back. */
export function ArenaReplayPage() {
  const { battleId = '' } = useParams()
  const load = useCallback((signal: AbortSignal) => arenaService.replay(battleId, signal), [battleId])
  const { status, data, errorMessage, reload } = useApiQuery(load)

  if (status === 'loading') return <output>Loading…</output>
  if (status === 'error') return <ErrorBox message={errorMessage} onRetry={reload} />

  const doc = readReplay(data)
  if (!doc) return <p>This replay uses a format the viewer does not know.</p>

  return <ReplayViewer key={battleId} doc={doc} battleId={battleId} />
}
