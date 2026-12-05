import { GearIcon, MagnifyingGlassIcon, PlanetIcon, SignOutIcon, UserIcon, UsersThreeIcon, type Icon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { NavLink } from 'react-router'
import { authService } from '@/shared/api/auth'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Drawer } from '@/shared/components/Drawer'
import { LoadingStatus } from '@/shared/components/Loading'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { communityService } from '../api/community'
import { paths } from '../routes/paths'
import styles from './AccountMenu.module.css'

/** Id of the account drawer, for the button that opens it. */
export const ACCOUNT_MENU_ID = 'account-menu'

/** Links of the drawer. end: current only on that exact path (Profile is not current on Friends). */
const accountLinks: { to: string; label: string; Icon: Icon; end?: boolean }[] = [
  { to: paths.hub, label: 'Hub', Icon: PlanetIcon, end: true },
  { to: paths.profile, label: 'Profile', Icon: UserIcon, end: true },
  { to: paths.friends, label: 'Friends', Icon: UsersThreeIcon },
  { to: paths.community, label: 'Community', Icon: MagnifyingGlassIcon },
  { to: paths.settings, label: 'Settings', Icon: GearIcon },
]

/**
 * Right drawer: account links with icons (Friends with the requests waiting for an answer), notifications and log out.
 * What it loads waits for the first opening and reloads at each one, so the drawer sends no request from every page.
 */
export function AccountMenu() {
  const { user } = useCurrentUser()
  const [openings, setOpenings] = useState(0)
  const logout = useApiAction(authService.logout)

  return (
    <Drawer id={ACCOUNT_MENU_ID} title={user.username} side="right" onToggle={(open) => open && setOpenings((count) => count + 1)}>
      <div className="column gap-m">
        <nav aria-label="Account">
          <ul className={styles.links}>
            {accountLinks.map(({ to, label, Icon, end }) => (
              <li key={to}>
                <NavLink to={to} end={end} className={styles.link}>
                  <Icon size={24} weight="bold" aria-hidden="true" />
                  <span className={styles.label}>{label}</span>
                  {to === paths.friends && openings > 0 && <FriendRequestsBadge openings={openings} />}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <hr />
        <Notifications />
        <hr />

        <div className="column gap-xs">
          <Button className={styles.logout} onClick={() => void logout.run()} disabled={logout.pending} pending={logout.pending} icon={<SignOutIcon size={20} weight="bold" />}>
            {logout.pending ? 'Logging out…' : 'Log out'}
          </Button>
          {logout.errorMessage && <ErrorBox message={logout.errorMessage} />}
        </div>
      </div>
    </Drawer>
  )
}

const loadIncomingRequests = (signal: AbortSignal) => communityService.listFriendRequests('incoming', { size: 1 }, signal)

/** Friend requests waiting for an answer: the total of a one-item page, reloaded at each opening. Nothing while loading or on error. */
function FriendRequestsBadge({ openings }: { openings: number }) {
  const { data, reload } = useApiQuery(loadIncomingRequests)
  useReloadOnOpening(openings, reload)
  return data ? <Badge count={data.totalItems} label="friend requests" /> : null
}

/** Calls reload when the drawer opens again: the first opening already loads, by mounting. */
function useReloadOnOpening(openings: number, reload: () => void) {
  const [first] = useState(openings)
  useEffect(() => {
    if (openings > first) reload()
  }, [openings, first, reload])
}

/** Notifications of the drawer. */
function Notifications() {
  const notifications = useApiQuery(communityService.listNotifications)

  return (
    <section aria-labelledby="notifications-title" className="column gap-xs">
      <h3 id="notifications-title">Notifications</h3>
      {notifications.status === 'loading' && <LoadingStatus size="inline" label="Loading notifications…" />}
      {notifications.status === 'error' && <ErrorBox message={notifications.errorMessage} onRetry={notifications.reload} />}
      {notifications.status === 'success' &&
        (notifications.data.length === 0 ? (
          <p>No notifications yet.</p>
        ) : (
          <ul className="list-plain column gap-2xs">
            {notifications.data.map((notification) => (
              <li key={notification.id}>{notification.type}</li>
            ))}
          </ul>
        ))}
    </section>
  )
}
