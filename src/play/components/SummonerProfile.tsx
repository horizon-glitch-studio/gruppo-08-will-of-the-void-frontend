import { PencilSimpleIcon, SwordIcon, TrophyIcon } from '@phosphor-icons/react'
import { useId, type ReactNode } from 'react'
import type { BattleStats, PublicProfile } from '@/shared/api/users'
import { SkeletonBlock, SkeletonPanel, SkeletonText } from '@/shared/components/Loading'
import { IconButton } from '@/shared/components/IconButton'
import { MeterBar } from '@/shared/components/MeterBar'
import { Panel } from '@/shared/components/Panel'
import { orbitName, type Orbit } from '@/shared/orbits'
import { formatDate } from '@/shared/dates'
import { Avatar } from './Avatar'
import styles from './SummonerProfile.module.css'

const numbers = new Intl.NumberFormat('en-US')
const AVATAR_SIZE = 'clamp(3rem, 12vw, 5rem)'

/** Public identity in both the personal and public profile screens. onEditAvatar: your own profile, a pencil on the avatar opens the choice. */
export function SummonerIdentity({ player, timeZone, onEditAvatar }: { player: PublicProfile; timeZone: string; onEditAvatar?: () => void }) {
  return (
    <Panel as="section" aria-labelledby="profile-name" className={styles.identity}>
      <div className={styles.identityRow}>
        <div className={styles.avatarSlot}>
          <Avatar avatar={player.avatar} username={player.username} size={AVATAR_SIZE} sizes="5rem" className={styles.avatar} />
          {onEditAvatar && (
            <IconButton label="Change avatar" className={styles.edit} onClick={onEditAvatar}>
              <PencilSimpleIcon size={16} weight="bold" />
            </IconButton>
          )}
        </div>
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

/** Props of {@link BattleRecord}. */
interface BattleRecordProps {
  stats: BattleStats
  /** Trophies and Orbit, in one box beside the win rate: for the match screens, where the identity card is not shown. */
  standing?: { trophies: number; league: Orbit }
  /** Heading of the block. Default: "Battle record". */
  title?: string
  /** Added at the end of the block, for example the link to the battle history. */
  children?: ReactNode
}

/** Battle totals and win rate visible on a Summoner's profile and on the match screens. */
export function BattleRecord({ stats, standing, title = 'Battle record', children }: BattleRecordProps) {
  const hasBattles = stats.matchesPlayed > 0
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className="column gap-s">
      <h2 id={headingId} className="h3">
        {title}
      </h2>
      <dl className={styles.stats} data-standing={standing ? '' : undefined}>
        {standing && (
          <div className={styles.standing}>
            <dt>Trophies</dt>
            <dd className="row gap-2xs">
              <span className={styles.mark} aria-hidden="true">
                <TrophyIcon size={20} weight="bold" />
              </span>
              {numbers.format(standing.trophies)}
            </dd>
            <dt>Orbit</dt>
            <dd>{orbitName(standing.league)}</dd>
          </div>
        )}
        <div className={styles.rate}>
          <dt>Win rate</dt>
          <dd>{hasBattles ? `${numbers.format(stats.winRate)}%` : '–'}</dd>
          {hasBattles && (
            <dd className={styles.measure} aria-hidden="true">
              <MeterBar value={stats.winRate} max={100} />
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

/** Placeholder of a Summoner profile: the identity panel and the battle record with its real labels. */
export function SummonerProfileSkeleton() {
  return (
    <div className="column gap-l">
      <SkeletonPanel className={styles.identity}>
        <div className={styles.identityRow}>
          <SkeletonBlock shape="avatar" width={AVATAR_SIZE} />
          <div className="column gap-3xs">
            <SkeletonText as="h2" className={styles.name} width="12rem" />
            <SkeletonText className={styles.meta} width="10rem" />
            <SkeletonText className={styles.since} width="14rem" />
          </div>
        </div>
      </SkeletonPanel>
      <section className="column gap-s">
        <h2 className="h3">Battle record</h2>
        <dl className={styles.stats}>
          {['Win rate', 'Battles', 'Wins', 'Losses', 'Draws'].map((label) => (
            <div key={label} className={label === 'Win rate' ? styles.rate : undefined}>
              <dt>{label}</dt>
              <SkeletonText as="dd" width="3rem" />
              {label === 'Win rate' && (
                <dd className={styles.measure} aria-hidden="true">
                  <SkeletonBlock shape="meter" />
                </dd>
              )}
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
