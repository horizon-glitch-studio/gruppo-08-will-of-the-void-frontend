import { GearIcon, MagnifyingGlassIcon, PlanetIcon, ShieldCheckIcon, SignOutIcon, UserIcon, UsersThreeIcon, type Icon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { NavLink } from 'react-router'
import { authService } from '@/shared/api/auth'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Drawer } from '@/shared/components/Drawer'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { backofficeHref } from '@/shared/site-links'
import { communityService } from '../api/community'
import { paths } from '../routes/paths'
import { Avatar } from './Avatar'
import { Notifications } from './Notifications'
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
 * Right drawer: your avatar and name, account links with icons (Friends with the requests waiting for an answer), notifications and log out.
 * unread: the unread count of the top bar, shown by the Notifications heading. onNotificationsChange: after a notification is read or deleted, so that count follows.
 * What it loads waits for the first opening and reloads at each one, so the drawer sends no request from every page.
 */
export function AccountMenu({ unread, onNotificationsChange }: { unread?: number; onNotificationsChange: () => void }) {
  const { user } = useCurrentUser()
  const [openings, setOpenings] = useState(0)
  const logout = useApiAction(authService.logout)

  return (
    <Drawer
      id={ACCOUNT_MENU_ID}
      title={user.username}
      side="right"
      header={
        <div className={styles.identity} aria-hidden="true">
          <Avatar avatar={user.avatar} username={user.username} size="3.5rem" />
          <span className={`h2 drawer-title ${styles.name}`}>{user.username}</span>
        </div>
      }
      onToggle={(open) => open && setOpenings((count) => count + 1)}
    >
      <div className="column gap-m">
        <nav aria-label="Account">
          <ul className="drawer-links">
            {accountLinks.map(({ to, label, Icon, end }) => (
              <li key={to}>
                <NavLink to={to} end={end} className="drawer-link">
                  <Icon size={24} weight="bold" aria-hidden="true" />
                  <span className="drawer-link-label">{label}</span>
                  {to === paths.friends && openings > 0 && <FriendRequestsBadge openings={openings} />}
                </NavLink>
              </li>
            ))}
            {user.role === 'ADMIN' && (
              <li>
                <a href={backofficeHref} className="drawer-link">
                  <ShieldCheckIcon size={24} weight="bold" aria-hidden="true" />
                  <span className="drawer-link-label">Backoffice</span>
                </a>
              </li>
            )}
          </ul>
        </nav>

        <hr />
        {openings > 0 && <Notifications key={openings} unread={unread} onChange={onNotificationsChange} />}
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
