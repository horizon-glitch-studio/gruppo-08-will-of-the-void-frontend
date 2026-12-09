import type { To } from 'react-router'
import { ButtonLink } from '@/shared/components/Button'
import type { Tone } from '@/shared/components/Panel'
import styles from './LinkTabs.module.css'

interface LinkTab {
  label: string
  to: To
  current: boolean
}

/**
 * Views of the same page kept in the URL (Cards and Archive, Received and Sent): links, so a view can be linked and reloaded.
 * The current one is filled and marked with aria-current. Changing view keeps the scroll position.
 */
export function LinkTabs({ label, tone, tabs }: { label: string; tone: Tone; tabs: LinkTab[] }) {
  return (
    <nav aria-label={label}>
      <ul className={styles.tabs}>
        {tabs.map((tab) => (
          <li key={tab.label}>
            <ButtonLink to={tab.to} preventScrollReset tone={tone} variant={tab.current ? 'primary' : 'secondary'} aria-current={tab.current ? 'page' : undefined}>
              {tab.label}
            </ButtonLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
