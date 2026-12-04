import { CardsIcon, CurrencyEthIcon, HouseIcon, ListIcon, PackageIcon, PlayIcon, SignOutIcon } from '@phosphor-icons/react'
import { useSyncExternalStore } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { Starfield } from '@/play/components/Starfield'
import { authService } from '@/shared/api/auth'
import { Button } from '@/shared/components/Button'
import { Drawer } from '@/shared/components/Drawer'
import { IconButton } from '@/shared/components/IconButton'
import { Panel } from '@/shared/components/Panel'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import styles from './AdminLayout.module.css'

const sections = [
  { to: '/', label: 'Overview', icon: HouseIcon },
  { to: '/cards', label: 'Cards', icon: CardsIcon },
  { to: '/packs', label: 'Packs', icon: PackageIcon },
  { to: '/shards', label: 'Grant Shards', icon: CurrencyEthIcon },
]

const menuId = 'backoffice-menu'
const desktopQuery = '(min-width: 64rem)'

function subscribeToDesktop(onChange: () => void) {
  const media = window.matchMedia(desktopQuery)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function isDesktop() {
  return window.matchMedia(desktopQuery).matches
}

function AdminNavigation({ inDrawer = false }: { inDrawer?: boolean }) {
  return (
    <nav className={styles.navigation} aria-label="Backoffice">
      {sections.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} end={to === '/'} onClick={inDrawer ? () => document.getElementById(menuId)?.hidePopover() : undefined}>
          <Icon size={20} aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}

function OpenPlayLink() {
  return (
    <Panel as="a" inline href="/play/" className="button" data-variant="primary" data-size="md" shape="pointed">
      <span className="button-label">
        <PlayIcon size={18} weight="fill" aria-hidden="true" />
        <span className="button-text">Open Play</span>
      </span>
    </Panel>
  )
}

/** Branded access screen for the backoffice. */
export function AdminLoginLayout() {
  return (
    <div className={styles.layout}>
      <Starfield />
      <main className={styles.login}>
        <a href="/" className="logo-glow" aria-label="Will of the Void home">
          <span className={`logo ${styles.wordmark}`} />
        </a>
        <Outlet />
      </main>
    </div>
  )
}

/** Navigation and account controls for the protected backoffice pages. */
export function AdminLayout() {
  const { user } = useCurrentUser()
  const logout = useApiAction(authService.logout)
  const desktop = useSyncExternalStore(subscribeToDesktop, isDesktop)

  return (
    <div className={styles.layout}>
      <Starfield />
      <a className="skip-link" href="#admin-main">
        Skip to content
      </a>
      <Panel as="header" className={styles.top}>
        <div className={`container ${styles.topContent}`}>
          {!desktop && (
            <IconButton className={styles.menuButton} label="Backoffice menu" popoverTarget={menuId}>
              <ListIcon size={28} weight="bold" />
            </IconButton>
          )}
          <Link to="/" className={`logo-glow ${styles.brand}`} aria-label="Will of the Void backoffice home">
            <span className={`logo ${styles.wordmark}`} />
          </Link>
          <div className="row gap-xs">
            <span className={styles.account}>{user.username}</span>
            <Button icon={<SignOutIcon size={18} />} onClick={logout.run} disabled={logout.pending} pending={logout.pending}>
              {logout.pending ? 'Logging out…' : 'Log out'}
            </Button>
          </div>
        </div>
      </Panel>
      <div className={`container ${styles.workspace}`}>
        {desktop && (
          <div className={styles.sidebar}>
            <AdminNavigation />
            <div className={styles.desktopPlay}>
              <OpenPlayLink />
            </div>
          </div>
        )}
        <main className={styles.main} id="admin-main" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      {!desktop && (
        <Drawer id={menuId} title="Backoffice" className={styles.mobileDrawer}>
          <div className={styles.drawerBody}>
            <AdminNavigation inDrawer />
            <div>
              <OpenPlayLink />
            </div>
          </div>
        </Drawer>
      )}
    </div>
  )
}
