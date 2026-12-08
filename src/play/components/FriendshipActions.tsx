import { CheckIcon, UserPlusIcon, XIcon } from '@phosphor-icons/react'
import { useCallback } from 'react'
import { Link } from 'react-router'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Skeleton, SkeletonBlock } from '@/shared/components/Loading'
import { formatDate } from '@/shared/dates'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { communityService, type Relationship } from '../api/community'
import { paths } from '../routes/paths'

/**
 * Friendship with the Summoner of a public profile: send a request, answer theirs, cancel yours, or see since when you are friends.
 * Removing a friend is on the Friends screen, with its confirmation.
 */
export function FriendshipActions({ username }: { username: string }) {
  const { user } = useCurrentUser()
  const load = useCallback((signal: AbortSignal) => communityService.relationshipWith(username, signal), [username])
  const { status, data, errorMessage, reload } = useApiQuery(load)

  const act = useApiAction(
    async (action: 'send' | 'accept' | 'reject' | 'cancel', friendshipId?: number) => {
      if (action === 'send') await communityService.sendFriendRequest(username)
      else if (friendshipId === undefined) return
      else if (action === 'accept') await communityService.acceptFriendRequest(friendshipId)
      else if (action === 'reject') await communityService.rejectFriendRequest(friendshipId)
      else await communityService.removeFriendship(friendshipId)
      reload()
    },
    { trackPendingArgs: true },
  )
  const pending = (action: string) => act.pending && act.pendingArgs?.[0] === action

  return (
    <section aria-labelledby="friendship-title" className="column gap-xs">
      <h2 id="friendship-title" className="h3">
        Friendship
      </h2>
      <Skeleton loading={status === 'loading'} label="Loading friendship…" fallback={<SkeletonBlock shape="button" label="Add friend" />}>
        {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
        {data && <State relationship={data} username={username} timeZone={user.timezone} pending={pending} busy={act.pending} run={(action, id) => void act.run(action, id)} />}
      </Skeleton>
      {act.errorMessage && <ErrorBox message={act.errorMessage} />}
    </section>
  )
}

/** Props of {@link State}. */
interface StateProps {
  relationship: Relationship
  username: string
  timeZone: string
  pending: (action: string) => boolean
  busy: boolean
  run: (action: 'send' | 'accept' | 'reject' | 'cancel', friendshipId?: number) => void
}

/** The sentence and the buttons for one state of the friendship. */
function State({ relationship, username, timeZone, pending, busy, run }: StateProps) {
  if (relationship.kind === 'friend') {
    return (
      <p>
        You have been friends since {formatDate(relationship.friend.since, timeZone)}. <Link to={paths.friends}>See your friends</Link>
      </p>
    )
  }

  if (relationship.kind === 'incoming') {
    const id = relationship.request.friendshipId
    return (
      <div className="column gap-xs">
        <p className="wrap-anywhere">{username} sent you a friend request.</p>
        <div className="row gap-s">
          <Button icon={<CheckIcon size={18} weight="bold" />} disabled={busy} pending={pending('accept')} onClick={() => run('accept', id)}>
            {pending('accept') ? 'Accepting…' : 'Accept'}
          </Button>
          <Button icon={<XIcon size={18} weight="bold" />} disabled={busy} pending={pending('reject')} onClick={() => run('reject', id)}>
            {pending('reject') ? 'Rejecting…' : 'Reject'}
          </Button>
        </div>
      </div>
    )
  }

  if (relationship.kind === 'outgoing') {
    return (
      <div className="column gap-xs">
        <p>Request sent on {formatDate(relationship.request.createdAt, timeZone)}. Waiting for an answer.</p>
        <div className="row">
          <Button disabled={busy} pending={pending('cancel')} onClick={() => run('cancel', relationship.request.friendshipId)}>
            {pending('cancel') ? 'Cancelling…' : 'Cancel request'}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="row">
      <Button icon={<UserPlusIcon size={18} weight="bold" />} disabled={busy} pending={pending('send')} onClick={() => run('send')}>
        {pending('send') ? 'Sending…' : 'Add friend'}
      </Button>
    </div>
  )
}
