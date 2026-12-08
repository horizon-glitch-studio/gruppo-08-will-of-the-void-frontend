import { UserPlusIcon } from '@phosphor-icons/react'
import { useCallback } from 'react'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { SkeletonBlock } from '@/shared/components/Loading'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { communityService } from '../api/community'

/**
 * Add friend in a Summoner row of the community search, without opening the profile.
 * Shown only when there is no friendship yet; after the request it stays off, as "Request sent". Friends and requests to answer are handled on the profile.
 */
export function FriendsAddButton({ username }: { username: string }) {
  const load = useCallback((signal: AbortSignal) => communityService.relationshipWith(username, signal), [username])
  const { status, data, errorMessage, refreshing, reload } = useApiQuery(load)
  const send = useApiAction(async () => {
    await communityService.sendFriendRequest(username)
    reload()
  })

  if (status === 'loading') return <SkeletonBlock shape="button" label="Add friend" />
  if (status === 'error') return <ErrorBox message={errorMessage} onRetry={reload} />
  if (data.kind === 'friend' || data.kind === 'incoming') return null
  if (data.kind === 'outgoing') return <Button disabled>Request sent</Button>
  return (
    <>
      {/* Off until the relationship has reloaded after the request, so it cannot be sent twice */}
      <Button icon={<UserPlusIcon size={18} weight="bold" />} pending={send.pending || refreshing} disabled={send.pending || refreshing} onClick={() => void send.run()}>
        {send.pending || refreshing ? 'Sending…' : 'Add friend'}
        <span className="visually-hidden"> {username}</span>
      </Button>
      {send.errorMessage && <ErrorBox message={send.errorMessage} />}
    </>
  )
}
