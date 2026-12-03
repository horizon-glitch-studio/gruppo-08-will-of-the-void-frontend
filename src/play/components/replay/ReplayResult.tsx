import { ButtonLink } from '@/shared/components/Button'
import { paths } from '../../routes/paths'

const END_REASONS: Record<string, string> = { ENERGY_THRESHOLD: 'Energy threshold reached', DECK_EXHAUSTED: 'A deck ran out of cards' }

/** Props of {@link ReplayResult}. */
interface ReplayResultProps {
  outcome: 'Victory' | 'Defeat' | 'Draw'
  endReason: string
  you: { name: string; energy: number }
  opponent: { name: string; energy: number }
  battleId: string
}

/** Result, shown when the replay reaches the end: outcome, why the battle ended, final Energy, link back to the battle result. */
export function ReplayResult({ outcome, endReason, you, opponent, battleId }: ReplayResultProps) {
  return (
    <section aria-label="Result" className="column gap-xs">
      <h2 className="h3">{outcome}</h2>
      <p>{END_REASONS[endReason] ?? endReason}</p>
      <p>
        {you.name} {you.energy} · {opponent.name} {opponent.energy}
      </p>
      <ButtonLink to={paths.battle(battleId)} variant="primary" tone="arena">
        Back to the result
      </ButtonLink>
    </section>
  )
}
