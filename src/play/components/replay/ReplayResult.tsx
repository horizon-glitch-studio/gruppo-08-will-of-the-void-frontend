import { ButtonLink } from '@/shared/components/Button'
import { battleEndReasonLabel } from '../../labels'
import { paths } from '../../routes/paths'
import { BattleSummoners } from '../BattleSummoners'
import styles from './ReplayResult.module.css'

/** One side at the end of the replay. avatar: the key from the replay, null without one. */
type ResultSide = { name: string; avatar: string | null; energy: number }

/** Props of {@link ReplayResult}. */
interface ReplayResultProps {
  outcome: 'WIN' | 'LOSS' | 'DRAW'
  endReason: string
  threshold: number
  you: ResultSide
  opponent: ResultSide
  battleId: string
}

const TITLES = { WIN: 'Victory', LOSS: 'Defeat', DRAW: 'Draw' } as const

/** Result in the middle of the Arena when the replay reaches the end: outcome, why the battle ended, the two Summoners with their final Energy as on the battle result, link back to it. */
export function ReplayResult({ outcome, endReason, threshold, you, opponent, battleId }: ReplayResultProps) {
  return (
    <section aria-label="Result" className={`glass ${styles.result}`}>
      <h2 className={styles.outcome} data-outcome={outcome}>
        {TITLES[outcome]}
      </h2>
      <p className={styles.reason}>{battleEndReasonLabel(endReason)}</p>
      <BattleSummoners you={you} opponent={opponent} threshold={threshold} compact />
      <ButtonLink to={paths.battle(battleId)} variant="primary" tone="arena">
        Back to the result
      </ButtonLink>
    </section>
  )
}
