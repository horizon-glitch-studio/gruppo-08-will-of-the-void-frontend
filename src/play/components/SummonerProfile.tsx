import { SwordIcon, TrophyIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import type { BattleStats, PublicProfile } from '@/shared/api/users'
import { Panel } from '@/shared/components/Panel'
import { orbitName } from '@/shared/orbits'
import { formatDate } from '@/shared/dates'
import styles from './SummonerProfile.module.css'

const numbers = new Intl.NumberFormat('en-US')

/** Public identity in both the personal and public profile screens. */
export function SummonerIdentity({ player, timeZone }: { player: PublicProfile; timeZone: string }) {
  return (
    <Panel as="section" aria-labelledby="profile-name" className={styles.identity}>
      <div className={styles.identityRow}>
        {/* Preset avatars have no images yet: the initial stands in, in a circle like the avatar will be */}
        <span className={styles.avatar} aria-hidden="true">
          {player.username.charAt(0).toUpperCase()}
        </span>
        <div className="column gap-3xs">
          <h2 id="profile-name" className={styles.name}>
            {player.username}
          </h2>
          <p className={styles.meta}>
            <span>{orbitName(player.league)}</span>
            <span aria-hidden="true">·</span>
            <span className="row gap-3xs">
              <TrophyIcon size={18} weight="bold" aria-hidden="true" />
              {numbers.format(player.trophies)} trophies
            </span>
          </p>
          <p className={styles.since}>Summoner since {formatDate(player.createdAt, timeZone)}</p>
        </div>
      </div>
    </Panel>
  )
}

/** Battle totals and win rate visible on a Summoner's profile. children: added at the end of the block, for example the link to the battle history. */
export function BattleRecord({ stats, children }: { stats: BattleStats; children?: ReactNode }) {
  const hasBattles = stats.matchesPlayed > 0

  return (
    <section aria-labelledby="profile-record" className="column gap-s">
      <h2 id="profile-record" className="h3">
        Battle record
      </h2>
      <dl className={styles.stats}>
        <div className={styles.rate}>
          <dt>Win rate</dt>
          <dd>{hasBattles ? `${numbers.format(stats.winRate)}%` : '–'}</dd>
          {hasBattles && (
            <dd className={styles.measure} aria-hidden="true">
              <meter min={0} max={100} value={stats.winRate} />
            </dd>
          )}
        </div>
        <Record label="Battles" mark={<SwordIcon size={20} weight="bold" />} value={numbers.format(stats.matchesPlayed)} />
        <Record label="Wins" mark="▲" outcome="WIN" value={numbers.format(stats.wins)} />
        <Record label="Losses" mark="▼" outcome="LOSS" value={numbers.format(stats.losses)} />
        <Record label="Draws" mark="=" outcome="DRAW" value={numbers.format(stats.draws)} />
      </dl>
      {children}
    </section>
  )
}

/** One number of the battle record. The mark is the Arena icon or the advantage signs of the rulebook (▲ ▼ =), only decoration. */
function Record({ label, mark, outcome, value }: { label: string; mark?: ReactNode; outcome?: 'WIN' | 'LOSS' | 'DRAW'; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className="row gap-2xs">
        {mark && (
          <span className={styles.mark} data-outcome={outcome} aria-hidden="true">
            {mark}
          </span>
        )}
        {value}
      </dd>
    </div>
  )
}
