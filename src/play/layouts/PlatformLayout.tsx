import { Outlet, ScrollRestoration, useSearchParams } from 'react-router'
import { BonusNotice } from '../components/BonusNotice'
import { BottomNav } from '../components/BottomNav'
import { PageHeader } from '../components/PageHeader'
import { PreferencesSync } from '../components/PreferencesSync'
import { ScreenBackground } from '../components/ScreenBackground'
import { TopBar } from '../components/TopBar'
import { usePageMeta } from '../hooks/usePageMeta'
import styles from './PlatformLayout.module.css'

/**
 * Layout of the logged-in platform: top bar, page header and content (with the Shard bonus notice over its top), bottom navigation.
 * Title, back link and background image come from the route handle (routes/meta.ts). The hub has neither header nor bottom navigation; immersive screens (the story) have a minimal top bar, their own links and no bottom navigation.
 */
export function PlatformLayout() {
  const { meta, back } = usePageMeta()
  const [search] = useSearchParams()
  const isHub = meta?.isHub ?? false
  const backgroundName = typeof meta?.background === 'function' ? meta.background(search) : meta?.background

  return (
    <div className={styles.layout} data-narrow={meta?.narrow || undefined}>
      <PreferencesSync />
      {/* A new screen opens at the top, Back and Forward return to where the page was. Changes of the URL parameters on the same screen (filters, tabs, pages) keep the position: they pass preventScrollReset */}
      <ScrollRestoration />
      {backgroundName && <ScreenBackground name={backgroundName} />}
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <TopBar minimal={meta?.immersive} />
      <main id="main" className={`container column gap-m ${styles.main}`} data-hub={isHub || undefined} data-immersive={meta?.immersive || undefined}>
        <BonusNotice hidden={meta?.immersive ?? false} />
        {meta && <PageHeader title={meta.title} back={meta.immersive ? undefined : back} hideTitle={isHub || meta.immersive || meta.hideTitle} />}
        <Outlet />
      </main>
      {!isHub && !meta?.immersive && !meta?.hideNav && <BottomNav />}
    </div>
  )
}
