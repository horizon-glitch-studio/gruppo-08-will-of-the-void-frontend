import type { ComponentProps } from 'react'
import { PackOdds } from '@/play/components/PackOdds'
import styles from './PackOddsDetails.module.css'

/** Drop rates of a pack, folded under summary, for the backoffice pack and event pages. */
export function PackOddsDetails({ pack, summary }: { pack: ComponentProps<typeof PackOdds>['pack']; summary: string }) {
  return (
    <details className={styles.odds}>
      <summary>{summary}</summary>
      <PackOdds pack={pack} />
    </details>
  )
}
