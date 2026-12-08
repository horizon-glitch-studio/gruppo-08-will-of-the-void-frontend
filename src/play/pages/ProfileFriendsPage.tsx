import { CheckIcon, MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react'
import { useState, type ReactNode } from 'react'
import { Badge } from '@/shared/components/Badge'
import { Button, ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Skeleton } from '@/shared/components/Loading'
import { Modal } from '@/shared/components/Modal'
import { formatDate } from '@/shared/dates'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { communityService, MAX_FRIENDS, type Friend } from '../api/community'
import { SummonerRow, SummonerRows, SummonerRowsSkeleton } from '../components/SummonerRow'
import { TrophyCount } from '../components/TrophyCount'
import { paths } from '../routes/paths'
import styles from './ProfileFriendsPage.module.css'

/**
 * Friends screen: requests received (accept or reject), friends (remove, after a confirmation) and requests sent (cancel).
 * One request loads the three lists; after each answer they reload, keeping the rows on screen meanwhile.
 */
export function ProfileFriendsPage() {
  const { user } = useCurrentUser()
  const { status, data, errorMessage, reload } = useApiQuery(communityService.listAll)
  const [removing, setRemoving] = useState<Friend>()

  // The id of the friendship the action runs on: its row shows the pending label
  const answer = useApiAction(
    async (friendshipId: number, action: 'accept' | 'reject' | 'cancel' | 'remove') => {
      if (action === 'accept') await communityService.acceptFriendRequest(friendshipId)
      else if (action === 'reject') await communityService.rejectFriendRequest(friendshipId)
      else await communityService.removeFriendship(friendshipId)
      setRemoving(undefined)
      reload()
    },
    { trackPendingArgs: true },
  )
  const pendingOn = (friendshipId: number, action: string) => answer.pending && answer.pendingArgs?.[0] === friendshipId && answer.pendingArgs[1] === action
  const loading = status === 'loading'

  return (
    <div className="column gap-l">
      <ButtonLink to={paths.community} className={styles.find} icon={<MagnifyingGlassIcon size={20} weight="bold" />}>
        Find Summoners
      </ButtonLink>

      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
      {answer.errorMessage && !removing && <ErrorBox message={answer.errorMessage} />}

      <Section title="Requests received" count={data?.incoming.totalItems} loading={loading} label="Loading friends…" actions={['Accept', 'Reject']}>
        {data &&
          (data.incoming.items.length === 0 ? (
            <p className={styles.empty}>No requests waiting for you.</p>
          ) : (
            <SummonerRows>
              {data.incoming.items.map((request) => (
                <li key={request.friendshipId}>
                  <SummonerRow
                    username={request.username}
                    avatar={request.avatar}
                    detail={`Sent ${formatDate(request.createdAt, user.timezone)}`}
                    actions={
                      <>
                        <Button
                          icon={<CheckIcon size={18} weight="bold" />}
                          disabled={answer.pending}
                          pending={pendingOn(request.friendshipId, 'accept')}
                          onClick={() => void answer.run(request.friendshipId, 'accept')}
                        >
                          {pendingOn(request.friendshipId, 'accept') ? 'Accepting…' : 'Accept'}
                          <span className="visually-hidden"> {request.username}</span>
                        </Button>
                        <Button
                          icon={<XIcon size={18} weight="bold" />}
                          disabled={answer.pending}
                          pending={pendingOn(request.friendshipId, 'reject')}
                          onClick={() => void answer.run(request.friendshipId, 'reject')}
                        >
                          {pendingOn(request.friendshipId, 'reject') ? 'Rejecting…' : 'Reject'}
                          <span className="visually-hidden"> {request.username}</span>
                        </Button>
                      </>
                    }
                  />
                </li>
              ))}
            </SummonerRows>
          ))}
      </Section>

      <Section title="Friends" count={data?.friends.totalItems} max={MAX_FRIENDS} loading={loading} actions={['Remove']}>
        {data &&
          (data.friends.items.length === 0 ? (
            <p className={styles.empty}>No friends yet. Find Summoners and send them a request.</p>
          ) : (
            <SummonerRows>
              {data.friends.items.map((friend) => (
                <li key={friend.friendshipId}>
                  <SummonerRow
                    username={friend.username}
                    avatar={friend.avatar}
                    detail={
                      <>
                        <TrophyCount trophies={friend.trophies} /> · Friends since {formatDate(friend.since, user.timezone)}
                      </>
                    }
                    actions={
                      <Button disabled={answer.pending} onClick={() => setRemoving(friend)}>
                        Remove<span className="visually-hidden"> {friend.username}</span>
                      </Button>
                    }
                  />
                </li>
              ))}
            </SummonerRows>
          ))}
      </Section>

      <Section title="Requests sent" count={data?.outgoing.totalItems} loading={loading} actions={['Cancel']}>
        {data &&
          (data.outgoing.items.length === 0 ? (
            <p className={styles.empty}>No requests waiting for an answer.</p>
          ) : (
            <SummonerRows>
              {data.outgoing.items.map((request) => (
                <li key={request.friendshipId}>
                  <SummonerRow
                    username={request.username}
                    avatar={request.avatar}
                    detail={`Sent ${formatDate(request.createdAt, user.timezone)}`}
                    actions={
                      <Button disabled={answer.pending} pending={pendingOn(request.friendshipId, 'cancel')} onClick={() => void answer.run(request.friendshipId, 'cancel')}>
                        {pendingOn(request.friendshipId, 'cancel') ? 'Cancelling…' : 'Cancel'}
                        <span className="visually-hidden"> request to {request.username}</span>
                      </Button>
                    }
                  />
                </li>
              ))}
            </SummonerRows>
          ))}
      </Section>

      <Modal open={removing !== undefined} onClose={() => !answer.pending && setRemoving(undefined)} title="Remove friend?">
        {removing && (
          <div className="column gap-m">
            <p className="wrap-anywhere">{removing.username} will no longer be in your friends. You can send a new request later.</p>
            {answer.errorMessage && <ErrorBox message={answer.errorMessage} />}
            <div className="row gap-s">
              <Button variant="primary" disabled={answer.pending} pending={answer.pending} onClick={() => void answer.run(removing.friendshipId, 'remove')}>
                {answer.pending ? 'Removing…' : 'Remove'}
              </Button>
              <Button disabled={answer.pending} onClick={() => setRemoving(undefined)}>
                Keep
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

/** Props of {@link Section}. */
interface SectionProps {
  title: string
  /** Once loaded: a badge after the title, or the count out of max under it. */
  count?: number
  /** Shown as "count/max" under the title, the count large. */
  max?: number
  loading: boolean
  /** Read by screen readers while loading: given to one section only. */
  label?: string
  /** Button labels of the placeholder rows. */
  actions: string[]
  children: ReactNode
}

/** One list of the screen, with its heading and the count; placeholder rows while loading. */
function Section({ title, count, max, loading, label, actions, children }: SectionProps) {
  const id = `friends-${title.toLowerCase().replaceAll(' ', '-')}`

  return (
    <section aria-labelledby={id} className="column gap-xs">
      <div>
        <h2 id={id} className={`h3 ${styles.title}`}>
          {title}
          {count !== undefined && !max && <Badge count={count} label={title.toLowerCase()} />}
        </h2>
        {count !== undefined && max && (
          <p className={styles.tally}>
            <span aria-hidden="true">
              <span className={styles.tallyCount}>{count}</span>/{max}
            </span>
            <span className="visually-hidden">
              {count} of {max} friends
            </span>
          </p>
        )}
      </div>
      <Skeleton loading={loading} label={label} fallback={<SummonerRowsSkeleton count={2} actions={actions} />}>
        {children}
      </Skeleton>
    </section>
  )
}
