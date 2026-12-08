import { CheckCircleIcon, CircleDashedIcon, ClockCounterClockwiseIcon, CopyIcon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { authService } from '@/shared/api/auth'
import { ButtonLink, Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { AvatarPicker } from '../components/AvatarPicker'
import { ProfileInvites } from '../components/ProfileInvites'
import { SummonerName } from '../components/SummonerName'
import { BattleRecord, SummonerIdentity } from '../components/SummonerProfile'
import { paths } from '../routes/paths'
import styles from './ProfilePage.module.css'

/**
 * Profile screen: who you are in the game (the pencil on the avatar opens its choice), your battle record with the way to the battle history, and your account, divided by rules.
 * Data from the session (useCurrentUser), reloaded at each visit: trophies, battles and email verification change after login.
 * The Ranked shield is shown in the Arena, Settings in the account menu.
 */
export function ProfilePage() {
  const { user, reload } = useCurrentUser()
  const [picking, setPicking] = useState(false)

  // On failure the data of the session stays on screen
  useEffect(() => {
    reload().catch(() => undefined)
  }, [reload])
  const { stats } = user

  return (
    <div className="column gap-l">
      <SummonerIdentity player={user} timeZone={user.timezone} onEditAvatar={() => setPicking(true)} />
      <AvatarPicker open={picking} onClose={() => setPicking(false)} />
      <hr />
      <BattleRecord stats={stats}>
        <ButtonLink to={paths.battleHistory} className={styles.history} icon={<ClockCounterClockwiseIcon size={20} weight="bold" />}>
          Battle history
        </ButtonLink>
      </BattleRecord>
      <hr />
      <AccountSection />
    </div>
  )
}

/** Email and its verification, invite code, who invited you and the Summoners you invited. Shards are already in the top bar and in the shop. */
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
            {/* Status icon like the deck status (ShipDeckStatusIcon). Verified is said in words for screen readers, not verified in the sentence below */}
            <span className={styles.emailLine}>
              {user.emailVerified ? <CheckCircleIcon className={styles.verifiedIcon} size={20} weight="bold" aria-hidden="true" /> : <CircleDashedIcon size={20} weight="bold" aria-hidden="true" />}
              <span className={styles.email}>
                {user.email}
                {user.emailVerified && <span className="visually-hidden"> (verified)</span>}
              </span>
            </span>
            {!user.emailVerified && (
              <span className="column gap-2xs">
                <span className={styles.unverified}>Not verified yet. Verifying unlocks trades, the invite bonus and the email verification bonus.</span>
                {resend.success ? (
                  <output>We sent you a new link. Check your inbox.</output>
                ) : (
                  <Button className={styles.inlineAction} disabled={resend.pending} pending={resend.pending} onClick={() => void resend.run()}>
                    {resend.pending ? 'Sending…' : 'Send link again'}
                  </Button>
                )}
                {resend.errorMessage && <ErrorBox message={resend.errorMessage} />}
              </span>
            )}
          </dd>
        </div>
        <div className={styles.firstLine}>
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
          <div className={styles.firstLine}>
            <dt>Invited by</dt>
            <dd>
              <SummonerName username={user.invitedBy} avatar={user.invitedByAvatar} />
            </dd>
          </div>
        )}
        <div className={styles.listed}>
          <dt>Your invites</dt>
          <dd>
            <ProfileInvites />
          </dd>
        </div>
      </dl>
    </section>
  )
}
