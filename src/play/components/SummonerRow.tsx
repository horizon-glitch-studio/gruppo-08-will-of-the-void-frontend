import type { ReactNode } from 'react'
import { SkeletonBlock, SkeletonList } from '@/shared/components/Loading'
import { SummonerName, SummonerNameSkeleton } from './SummonerName'
import styles from './SummonerRow.module.css'

/** Props of {@link SummonerRow}. */
interface SummonerRowProps {
  username: string
  /** Avatar key, null without one. Left out where the data does not carry it: it comes from the public profile. */
  avatar?: string | null
  /** Lines under the name, for example the Trophies or a date. */
  detail?: ReactNode
  /** Buttons on the right, under the name on narrow screens. */
  actions?: ReactNode
}

/** A Summoner in a list (friends, requests, search results): avatar, the name linking to the public profile, the detail and the actions. */
export function SummonerRow({ username, avatar, detail, actions }: SummonerRowProps) {
  return (
    <div className={styles.row}>
      <SummonerName username={username} avatar={avatar} detail={detail} className={styles.identity} />
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  )
}

/** The list that holds SummonerRow items, each in its own li. */
export function SummonerRows({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <ul className={styles.rows} aria-label={label}>
      {children}
    </ul>
  )
}

/** Placeholder of a list of SummonerRow: avatar, name, detail and the real button labels. */
export function SummonerRowsSkeleton({ count = 3, actions = [] }: { count?: number; actions?: string[] }) {
  return (
    <SkeletonList count={count} className={styles.rows}>
      <div className={styles.row}>
        <SummonerNameSkeleton className={styles.identity} />
        {actions.length > 0 && (
          <div className={styles.actions}>
            {actions.map((action) => (
              <SkeletonBlock key={action} shape="button" label={action} />
            ))}
          </div>
        )}
      </div>
    </SkeletonList>
  )
}
