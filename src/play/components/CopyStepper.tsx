import { MinusIcon, PlusIcon, XIcon } from '@phosphor-icons/react'
import { RoundButton } from '@/shared/components/RoundButton'
import styles from './CopyStepper.module.css'

/** Props of {@link CopyStepper}. */
interface CopyStepperProps {
  /** Card name, hidden text of the buttons, so each one says which card it is about. */
  name: string
  copies: number
  /** Copies allowed in the deck for this card, shown as "1 / 3". Leave out to show the copies only. */
  max?: number
  canAdd: boolean
  /** One X button that removes the card, instead of − copies +: for a deck row of a card that allows a single copy. */
  removeOnly?: boolean
  onChange: (copies: number) => void
}

/**
 * − copies + for one card of a deck. Both buttons stay in place, disabled when they cannot act, so the row never shifts.
 * With removeOnly, a single X button removes the card from the deck.
 */
export function CopyStepper({ name, copies, max, canAdd, removeOnly = false, onChange }: CopyStepperProps) {
  if (removeOnly) {
    return (
      <RoundButton className={styles.step} label={`Remove ${name} from the deck`} onClick={() => onChange(0)}>
        <XIcon size={18} weight="bold" />
      </RoundButton>
    )
  }

  return (
    <div className={styles.stepper}>
      <RoundButton className={styles.step} label={`Remove one ${name}`} disabled={copies === 0} onClick={() => onChange(copies - 1)}>
        <MinusIcon size={18} weight="bold" />
      </RoundButton>
      <output className={styles.copies}>
        {copies}
        {max !== undefined && <span className={styles.max}> / {max}</span>}
        <span className="visually-hidden"> in the deck</span>
      </output>
      <RoundButton className={styles.step} label={`Add one ${name}`} disabled={!canAdd} onClick={() => onChange(copies + 1)}>
        <PlusIcon size={18} weight="bold" />
      </RoundButton>
    </div>
  )
}
