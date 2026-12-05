import { CheckCircleIcon, CircleDashedIcon } from '@phosphor-icons/react'
import { usersService, type Invite } from '@/shared/api/users'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Skeleton, SkeletonBlock, SkeletonText } from '@/shared/components/Loading'
import { MeterBar } from '@/shared/components/MeterBar'
import { formatDate } from '@/shared/dates'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { SummonerRow, SummonerRows, SummonerRowsSkeleton } from './SummonerRow'
import styles from './ProfileInvites.module.css'

/**
 * Summoners who registered with your invite code: avatar, name and registration date, then the steps to the invite bonus (verified email and different opponents faced).
 * Content of a row of the Account details on the profile.
 */
export function ProfileInvites() {
  const { user } = useCurrentUser()
  const { status, data, errorMessage, reload } = useApiQuery(usersService.getInvites)

  return (
    <Skeleton loading={status === 'loading'} label="Loading your invites…" fallback={<InvitesSkeleton />}>
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
      {data &&
        (data.length === 0 ? (
          <p className={styles.empty}>No one has registered with your invite code yet.</p>
        ) : (
          <SummonerRows label="Summoners you invited">
            {data.map((invite) => (
              <li key={invite.id}>
                <SummonerRow username={invite.username} avatar={invite.avatar} detail={`Summoner since ${formatDate(invite.registeredAt, user.timezone)}`}>
                  <Progress invite={invite} />
                </SummonerRow>
              </li>
            ))}
          </SummonerRows>
        ))}
    </Skeleton>
  )
}

/** The bonus received, or the two steps toward it. */
function Progress({ invite }: { invite: Invite }) {
  const { emailVerified, distinctOpponents, requiredOpponents, bonusReceived } = invite
  const Mark = emailVerified ? CheckCircleIcon : CircleDashedIcon

  if (bonusReceived)
    return (
      <p className={styles.line}>
        <CheckCircleIcon className={styles.done} size={18} weight="bold" aria-hidden="true" />
        Invite bonus received
      </p>
    )
  return (
    <div className={styles.progress}>
      <p className={styles.line}>
        <Mark className={emailVerified ? styles.done : undefined} size={18} weight="bold" aria-hidden="true" />
        {emailVerified ? 'Email verified' : 'Email not verified yet'}
      </p>
      <div className={styles.opponents}>
        <p>
          Different opponents: {Math.min(distinctOpponents, requiredOpponents)}/{requiredOpponents}
        </p>
        <MeterBar value={distinctOpponents} max={requiredOpponents} />
      </div>
    </div>
  )
}

/** Placeholder: two invites with avatar, name, date and the steps. */
function InvitesSkeleton() {
  return (
    <SummonerRowsSkeleton count={2}>
      <div className={styles.progress}>
        <SkeletonText className={styles.line} width="9rem" />
        <div className={styles.opponents}>
          <SkeletonText width="11rem" />
          <SkeletonBlock shape="meter" />
        </div>
      </div>
    </SummonerRowsSkeleton>
  )
}
