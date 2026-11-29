import { ClockCounterClockwiseIcon, CopyIcon, GearIcon, ShieldCheckIcon, UsersIcon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { authService } from '@/shared/api/auth'
import { ButtonLink, Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { BattleRecord, SummonerIdentity } from '../components/SummonerProfile'
import { summonerDateFormat } from '../content/summonerDates'
import { paths } from '../routes/paths'
import styles from './ProfilePage.module.css'

/**
 * Profile screen: who you are in the game, your battle record and your account. Data from the session (useCurrentUser),
 * reloaded at each visit: trophies, battles and email verification change after login.
 */
export function ProfilePage() {
  const { user, reload } = useCurrentUser()

  // On failure the data of the session stays on screen
  useEffect(() => {
    reload().catch(() => undefined)
  }, [reload])
  const { stats } = user
  // The backend sends it only while the shield is active
  const { protectedUntil } = user

  return (
    <div className="column gap-l">
      <SummonerIdentity player={user} timeZone={user.timezone} />
      {protectedUntil && (
        <p className={`row gap-2xs ${styles.protected}`}>
          <ShieldCheckIcon size={20} weight="bold" aria-hidden="true" />
          <span>Your Ship is protected from Ranked attacks until {summonerDateFormat(user.timezone).format(new Date(protectedUntil))}.</span>
        </p>
      )}

      <BattleRecord stats={stats} />

      <AccountSection />

      <nav aria-label="Profile" className={`row gap-s ${styles.links}`}>
        <ButtonLink to={paths.friends} icon={<UsersIcon size={20} weight="bold" />}>
          Friends
        </ButtonLink>
        <ButtonLink to={paths.battleHistory} icon={<ClockCounterClockwiseIcon size={20} weight="bold" />}>
          Battle history
        </ButtonLink>
        <ButtonLink to={paths.settings} icon={<GearIcon size={20} weight="bold" />}>
          Settings
        </ButtonLink>
      </nav>
    </div>
  )
}

/** Email and its verification, invite code. Shards are already in the top bar and in the shop. */
function AccountSection() {
  const { user } = useCurrentUser()
  const resend = useApiAction(authService.resendVerification)
  const [copied, setCopied] = useState<'yes' | 'no'>()

  async function copyInviteCode() {
    try {
      await navigator.clipboard.writeText(user.inviteCode)
      setCopied('yes')
    } catch {
      // Clipboard refused (permissions, old browser): the code stays selectable on the page
      setCopied('no')
    }
  }

  return (
    <section aria-labelledby="profile-account" className="column gap-s">
      <h2 id="profile-account" className="h3">
        Account
      </h2>
      <dl className={styles.details}>
        <div>
          <dt>Email</dt>
          <dd className="column gap-2xs">
            <span className={styles.email}>{user.email}</span>
            {user.emailVerified ? (
              <span className={styles.verified}>Verified</span>
            ) : (
              <span className="column gap-2xs">
                <span className={styles.unverified}>Not verified yet: some rewards wait for it.</span>
                {resend.success ? (
                  <output>We sent you a new link. Check your inbox.</output>
                ) : (
                  <Button className={styles.inlineAction} disabled={resend.pending} onClick={() => void resend.run()}>
                    {resend.pending ? 'Sending…' : 'Send the link again'}
                  </Button>
                )}
                {resend.errorMessage && <ErrorBox message={resend.errorMessage} />}
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt>Invite code</dt>
          <dd className="column gap-2xs">
            <span className="row gap-xs">
              <code className={styles.code}>{user.inviteCode}</code>
              <Button icon={<CopyIcon size={18} weight="bold" />} onClick={() => void copyInviteCode()}>
                Copy
              </Button>
            </span>
            {/* Read by screen readers when it changes */}
            <output className={styles.hint}>{copied === 'yes' ? 'Copied.' : copied === 'no' ? 'Copy did not work: select the code instead.' : ''}</output>
          </dd>
        </div>
        {user.invitedBy && (
          <div>
            <dt>Invited by</dt>
            <dd>{user.invitedBy}</dd>
          </div>
        )}
      </dl>
    </section>
  )
}
