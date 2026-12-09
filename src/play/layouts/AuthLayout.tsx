import { Outlet, ScrollRestoration } from 'react-router'
import { Starfield } from '../components/Starfield'
import { GuestTopBar } from '../components/TopBar'
import styles from './AuthLayout.module.css'

/** Layout of the account access screens (login, register, password, email verification): the hub starfield behind, guest top bar (site menu and wordmark), then the screen. */
export function AuthLayout() {
  return (
    <div className={styles.layout}>
      {/* A new screen opens at the top, Back and Forward return to where the page was */}
      <ScrollRestoration />
      <Starfield />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <GuestTopBar />
      <main id="main" className={styles.main}>
        <Outlet />
      </main>
    </div>
  )
}
