import { useCallback } from 'react'
import { useParams } from 'react-router'
import { ApiError } from '@/shared/api/client'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Skeleton } from '@/shared/components/Loading'
import { Panel } from '@/shared/components/Panel'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { communityService } from '../api/community'
import { mockArenaEnabled, mockSummoner } from '../api/mock/arena'
import { FriendshipActions } from '../components/FriendshipActions'
import { BattleRecord, SummonerIdentity, SummonerProfileSkeleton } from '../components/SummonerProfile'

/** Public identity, battle record and friendship of a Summoner, reached from the Arena, the friends list and the community search. Your own name shows no friendship. */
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

  return (
    <Skeleton loading={status === 'loading'} label="Loading Summoner…" fallback={<SummonerProfileSkeleton />}>
      {status === 'error' &&
        (error instanceof ApiError && error.status === 404 ? (
          <Panel>
            <p>This Summoner could not be found.</p>
          </Panel>
        ) : (
          <ErrorBox message={errorMessage} onRetry={reload} />
        ))}
      {status === 'success' && (
        <div className="column gap-l">
          <SummonerIdentity player={data} timeZone={user.timezone} />
          <BattleRecord stats={data.stats} />
          {data.id !== user.id && !mockArenaEnabled && <FriendshipActions username={data.username} />}
        </div>
      )}
    </Skeleton>
  )
}
