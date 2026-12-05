import { CurrencyEthIcon, ListIcon, TrophyIcon, UserIcon } from '@phosphor-icons/react'
import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Badge } from '@/shared/components/Badge'
import { IconButton } from '@/shared/components/IconButton'
import { Panel } from '@/shared/components/Panel'
import { Stat } from '@/shared/components/Stat'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { notificationsService } from '../api/notifications'
import { paths } from '../routes/paths'
import { ACCOUNT_MENU_ID, AccountMenu } from './AccountMenu'
import { Avatar } from './Avatar'
import { SITE_MENU_ID, SiteMenu } from './SiteMenu'
import styles from './TopBar.module.css'

const numbers = new Intl.NumberFormat('en-US')
const UNREAD_POLL_MS = 30_000

/** Frame shared by both top bars: site menu button, wordmark, and whatever goes on the right. */
function TopBarFrame({ variant, logo, children }: { variant: 'player' | 'minimal' | 'guest'; logo: ReactNode; children?: ReactNode }) {
  return (
    <div className={styles.bar} data-variant={variant}>
      <Panel as="header">
        <div className={styles.content}>
          <IconButton popoverTarget={SITE_MENU_ID} label="Site menu">
            <ListIcon size={28} weight="bold" />
          </IconButton>
          {logo}
          {children}
        </div>
      </Panel>
      <SiteMenu />
    </div>
  )
}

/**
 * Top bar of the platform: site menu, logo (desktop), Shards (link to the Shards shop), Trophies (link to the leaderboard)
 * and account menu (your avatar, or the user icon without one) with unread notifications, counted again every 30 seconds and after each change in the drawer.
 * minimal (the story): no Shards and Trophies, the wordmark always visible in the middle, as on the login screens.
 */
export function TopBar({ minimal = false }: { minimal?: boolean }) {
  const { user } = useCurrentUser()
  const unread = useApiQuery(notificationsService.unreadCount)
  const { reload: reloadUnread } = unread

  // The API has no push: the count is asked again every 30 seconds while the page is visible
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') reloadUnread()
    }, UNREAD_POLL_MS)
    return () => clearInterval(timer)
  }, [reloadUnread])

  return (
    <>
      <TopBarFrame
        variant={minimal ? 'minimal' : 'player'}
        logo={
          <Link to={paths.hub} className={`logo-glow ${styles.logo}`} aria-label="Hub">
            <span className={`logo ${styles.wordmark}`} />
          </Link>
        }
      >
        <div className={`row gap-m ${styles.end}`}>
          {!minimal && (
            <div className={styles.stats}>
              <Link to={paths.shopShards} className={styles.statLink} aria-label={`Shards: ${numbers.format(user.shardBalance)}`}>
                <Stat label="Shards" value={user.shardBalance} icon={<CurrencyEthIcon size={24} weight="bold" />} />
              </Link>
              <Link to={paths.leaderboard} className={styles.statLink} aria-label={`Trophies: ${numbers.format(user.trophies)}`}>
                <Stat label="Trophies" value={user.trophies} icon={<TrophyIcon size={24} weight="bold" />} />
              </Link>
            </div>
          )}
          <IconButton popoverTarget={ACCOUNT_MENU_ID} className={styles.account} label="Account and notifications">
            {user.avatar ? <Avatar avatar={user.avatar} username={user.username} size="1.75rem" /> : <UserIcon size={28} weight="bold" />}
            {unread.status === 'success' && (
              <span className={styles.badge}>
                <Badge count={unread.data.count} label="unread notifications" />
              </span>
            )}
          </IconButton>
        </div>
      </TopBarFrame>
      <AccountMenu unread={unread.data?.count} onNotificationsChange={reloadUnread} />
    </>
  )
}

/**
 * Top bar of the account access screens (login, register…), before there is a player: only the site menu and the wordmark.
 * The wordmark leads to the site home, since the hub needs a login.
 */
export function GuestTopBar() {
  return (
    <TopBarFrame
      variant="guest"
      logo={
        <a href="/" className={`logo-glow ${styles.logo}`} aria-label="Will of the Void home">
          <span className={`logo ${styles.wordmark}`} />
        </a>
      }
    />
  )
}
