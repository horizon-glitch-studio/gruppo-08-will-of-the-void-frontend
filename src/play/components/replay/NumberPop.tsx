import type { ReactNode } from 'react'
import { useChangeCount } from './useChangeCount'
import styles from './NumberPop.module.css'

/** A number of the replay (DEF, Energy, pile counts, clash and round) that grows a little and back when `value` changes. */
export function NumberPop({ value, children }: { value: number | undefined; children: ReactNode }) {
  const changes = useChangeCount(value)
  // New at every change, so the animation plays again
  return (
    <span key={changes} className={changes > 0 ? styles.pop : undefined}>
      {children}
    </span>
  )
}
