import { TrophyIcon } from '@phosphor-icons/react'
import styles from './TrophyCount.module.css'

const numbers = new Intl.NumberFormat('en-US')

/** A Summoner's Trophies in a line of text: the trophy icon, then "1,240 Trophies". The icon is decorative, the word says it. */
export function TrophyCount({ trophies }: { trophies: number }) {
  return (
    <span className={styles.count}>
      <TrophyIcon size="1.1em" weight="bold" aria-hidden="true" />
      {numbers.format(trophies)} Trophies
    </span>
  )
}
