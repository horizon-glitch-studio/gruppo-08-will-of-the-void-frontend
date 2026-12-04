import { SkeletonBlock, SkeletonText } from '@/shared/components/Loading'
import { MeterBar } from '@/shared/components/MeterBar'
import { battleModeLabel } from '../../labels'
import { NumberPop } from './NumberPop'
import { useChangeCount } from './useChangeCount'
import styles from './ReplayHeader.module.css'

/** Props of {@link ReplayHeader}. */
interface ReplayHeaderProps {
  mode: string
  threshold: number
  clash: number
  round: number
  you: { name: string; energy: number }
  opponent: { name: string; energy: number }
}

/**
 * One Summoner: avatar on the outer side, name and Energy on one line, the Energy bar up to the win threshold under them. You are mirrored, on the right.
 * The bar slides to the new value, and glows when the Energy goes up.
 */
function Player({ side, name, energy, threshold }: { side: 'you' | 'opponent'; name: string; energy: number; threshold: number }) {
  const gains = useChangeCount(energy, (previous, next) => next > previous)
  return (
    <div className={styles.player} data-side={side}>
      {/* Space of the avatar: the initial until the preset avatars have images */}
      <span className={styles.avatar} aria-hidden="true">
        {name.charAt(0).toUpperCase()}
      </span>
      <div className={styles.info}>
        <div className={styles.line}>
          <h2 className={styles.name}>
            {side === 'you' ? (
              'You'
            ) : (
              <>
                <span className="visually-hidden">Opponent: </span>
                {name}
              </>
            )}
          </h2>
          <p className={styles.energy}>
            <span aria-hidden="true">· </span>Energy{' '}
            <span className={styles.ratio}>
              <NumberPop value={energy}>{energy}</NumberPop>/{threshold}
            </span>
          </p>
        </div>
        <span className={styles.bar}>
          <MeterBar className={styles.meter} value={energy} max={threshold} />
          {/* New at every gain, so the glow plays again */}
          {gains > 0 && <span key={gains} className={styles.glow} />}
        </span>
      </div>
    </div>
  )
}

/** Top of the replay: the opponent on the left, mode and position in the match, you on the right (as in the Arena below). */
export function ReplayHeader({ mode, threshold, clash, round, you, opponent }: ReplayHeaderProps) {
  return (
    <header className={`glass ${styles.header}`}>
      <Player side="opponent" name={opponent.name} energy={opponent.energy} threshold={threshold} />
      <p className={styles.status}>
        <span className={styles.rules}>
          {battleModeLabel(mode)} · win at {threshold}
        </span>
        <span className={styles.position}>
          Clash <NumberPop value={clash}>{clash}</NumberPop> · Round <NumberPop value={round}>{round}</NumberPop>
        </span>
      </p>
      <Player side="you" name={you.name} energy={you.energy} threshold={threshold} />
    </header>
  )
}

/** Header while the replay loads: the real layout with placeholders, pulsing on their own (the header glass stays still). */
export function ReplayHeaderSkeleton() {
  const player = (side: 'you' | 'opponent') => (
    <div className={styles.player} data-side={side}>
      <SkeletonBlock shape="avatar" className={`pulse ${styles.avatar}`} />
      <div className={styles.info}>
        <div className={styles.line}>
          <SkeletonText as="h2" className={`pulse ${styles.name}`} width="6rem" />
        </div>
        <SkeletonBlock shape="meter" className={`pulse ${styles.meter}`} />
      </div>
    </div>
  )
  return (
    <header className={`glass ${styles.header}`} aria-hidden="true">
      {player('opponent')}
      <SkeletonText className={`pulse ${styles.status}`} width="10rem" />
      {player('you')}
    </header>
  )
}
