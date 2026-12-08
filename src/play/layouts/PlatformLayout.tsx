import { Outlet, useSearchParams } from 'react-router'
import { BonusNotice } from '../components/BonusNotice'
import { BottomNav } from '../components/BottomNav'
import { PageHeader } from '../components/PageHeader'
import { PreferencesSync } from '../components/PreferencesSync'
import { TopBar } from '../components/TopBar'
import { backgrounds } from '../content/backgrounds'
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
  const background = backgroundName ? backgrounds[backgroundName] : undefined

  return (
    <div className={styles.layout} data-narrow={meta?.narrow || undefined}>
      <PreferencesSync />
      {/*
       * Sets the scene only: fixed behind the whole screen, under the text on panels and .glass.
       * A square image covers the screen, so it follows the larger side of the window. Half of it: at --opacity-background the detail of a larger file does not show, and the file weighs about half
       */}
      {background && <img className={styles.background} src={background.src} srcSet={background.srcSet} sizes="max(50vw, 50vh)" alt="" decoding="async" />}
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
