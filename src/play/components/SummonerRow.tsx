import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { SkeletonBlock, SkeletonList, SkeletonText } from '@/shared/components/Loading'
import { useBackToHere } from '../hooks/usePageMeta'
import { paths } from '../routes/paths'
import styles from './SummonerRow.module.css'

/** Props of {@link SummonerRow}. */
interface SummonerRowProps {
  username: string
  /** One line under the name, for example the Trophies or a date. */
  detail?: ReactNode
  /** Buttons on the right, under the name on narrow screens. */
  actions?: ReactNode
}

/** A Summoner in a list (friends, requests, search results): the name links to the public profile, whose back link returns here. */
export function SummonerRow({ username, detail, actions }: SummonerRowProps) {
  const backHere = useBackToHere()

  return (
    <div className={styles.row}>
      <div className={styles.text}>
        <Link to={paths.summoner(username)} state={backHere} className={styles.name}>
          {username}
        </Link>
        {detail && <span className={styles.detail}>{detail}</span>}
      </div>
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

/** Placeholder of a list of SummonerRow: name, detail and the real button labels. */
export function SummonerRowsSkeleton({ count = 3, actions = [] }: { count?: number; actions?: string[] }) {
  return (
    <SkeletonList count={count} className={styles.rows}>
      <div className={styles.row}>
        <div className={styles.text}>
          <SkeletonText as="span" className={styles.name} width="8rem" />
          <SkeletonText as="span" className={styles.detail} width="10rem" />
        </div>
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
