import { ButtonLink } from '@/shared/components/Button'
import { battleEndReasonLabel } from '../../labels'
import { paths } from '../../routes/paths'
import styles from './ReplayResult.module.css'

/** Props of {@link ReplayResult}. */
interface ReplayResultProps {
  outcome: 'WIN' | 'LOSS' | 'DRAW'
  endReason: string
  you: { name: string; energy: number }
  opponent: { name: string; energy: number }
  battleId: string
}

const TITLES = { WIN: 'Victory', LOSS: 'Defeat', DRAW: 'Draw' } as const

/** Result in the middle of the Arena when the replay reaches the end: outcome, why the battle ended, final Energy, link back to the battle result. */
export function ReplayResult({ outcome, endReason, you, opponent, battleId }: ReplayResultProps) {
  return (
    <section aria-label="Result" className={`glass ${styles.result}`}>
      <h2 className={styles.outcome} data-outcome={outcome}>
        {TITLES[outcome]}
      </h2>
      <p className={styles.reason}>{battleEndReasonLabel(endReason)}</p>
      <p className={styles.energy}>
        <strong>You</strong> {you.energy} · <strong>{opponent.name}</strong> {opponent.energy}
        <span className="visually-hidden"> Energy</span>
      </p>
      <ButtonLink to={paths.battle(battleId)} variant="primary" tone="arena">
        Back to the result
      </ButtonLink>
    </section>
  )
}
