import { useCallback } from 'react'
import { useParams } from 'react-router'
import { ApiError } from '@/shared/api/client'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Panel } from '@/shared/components/Panel'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { communityService } from '../api/community'
import { mockArenaEnabled, mockSummoner } from '../api/mock/arena'
import { BattleRecord, SummonerIdentity } from '../components/SummonerProfile'

/** Public identity and battle record for a Summoner reached from the Arena. */
export function CommunitySummonerPage() {
  const { username = '' } = useParams()
  const { user } = useCurrentUser()
  const load = useCallback(
    (signal: AbortSignal) => {
      const sample = mockArenaEnabled ? mockSummoner(username) : undefined
      return sample ? Promise.resolve(sample) : communityService.getSummoner(username, signal)
    },
    [username],
  )
  const { status, data, error, errorMessage, reload } = useApiQuery(load)

  if (status === 'loading') return <output>Loading Summoner…</output>
  if (status === 'error') {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <Panel>
          <p>This Summoner could not be found.</p>
        </Panel>
      )
    }
    return <ErrorBox message={errorMessage} onRetry={reload} />
  }

  return (
    <div className="column gap-l">
      <SummonerIdentity player={data} timeZone={user.timezone} />
      <BattleRecord stats={data.stats} />
    </div>
  )
}
