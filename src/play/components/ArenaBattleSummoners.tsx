import { SkeletonBlock, SkeletonText } from '@/shared/components/Loading'
import { MeterBar } from '@/shared/components/MeterBar'
import { useSummonerAvatar } from '../hooks/useSummonerAvatar'
import { Avatar } from './Avatar'
import styles from './ArenaBattleSummoners.module.css'

/** One side of a finished battle. avatar: the key, null without one. */
interface BattleSide {
  name: string
  avatar: string | null
  energy: number
}

/**
 * One Summoner: the avatar beside the name, the final Energy in large type and the Energy bar up to the win threshold.
 * The opponent is mirrored (avatar on the outer side, the bar fills from the outer edge). The avatar hides when the column is narrow.
 */
function Summoner({ side, player, threshold }: { side: 'you' | 'opponent'; player: BattleSide; threshold: number }) {
  const avatar = useSummonerAvatar(player.name, player.avatar)
  return (
    <div className={styles.player} data-side={side}>
      <Avatar avatar={avatar} username={player.name} sizes="6rem" className={styles.avatar} />
      <div className={styles.info}>
        <p className={styles.name}>
          {side === 'you' ? (
            'You'
          ) : (
            <>
              <span className="visually-hidden">Opponent: </span>
              {player.name}
            </>
          )}
        </p>
        <p className={styles.energy}>
          {player.energy}
          <span className="visually-hidden"> Energy</span>
        </p>
        <MeterBar className={styles.meter} value={player.energy} max={threshold} />
      </div>
    </div>
  )
}

/**
 * The two Summoners of a finished battle with their final Energy: you on the left, the opponent on the right. Battle result screen and end of the replay.
 * compact: a smaller Energy, for a narrow box (the end of the replay).
 */
export function ArenaBattleSummoners({ you, opponent, threshold, compact = false }: { you: BattleSide; opponent: BattleSide; threshold: number; compact?: boolean }) {
  return (
    <div className={styles.players} data-size={compact ? 'compact' : undefined}>
      <Summoner side="you" player={you} threshold={threshold} />
      <span className={styles.versus} aria-hidden="true">
        VS
      </span>
      <Summoner side="opponent" player={opponent} threshold={threshold} />
    </div>
  )
}

/** Placeholder of {@link ArenaBattleSummoners}, with the same classes: the VS is known, the rest are placeholders. */
export function ArenaBattleSummonersSkeleton() {
  const player = (side: 'you' | 'opponent') => (
    <div className={styles.player} data-side={side}>
      <SkeletonBlock shape="avatar" className={styles.avatar} />
      <div className={styles.info}>
        <SkeletonText className={styles.name} width="4rem" />
        <SkeletonText className={styles.energy} width="2rem" />
        <SkeletonBlock shape="meter" className={styles.meter} />
      </div>
    </div>
  )
  return (
    <div className={styles.players}>
      {player('you')}
      <span className={styles.versus} aria-hidden="true">
        VS
      </span>
      {player('opponent')}
    </div>
  )
}
