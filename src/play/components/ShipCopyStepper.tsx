import { MinusIcon, PlusIcon } from '@phosphor-icons/react'
import { RoundButton } from '@/shared/components/RoundButton'
import styles from './ShipCopyStepper.module.css'

/** Props of {@link ShipCopyStepper}. */
interface ShipCopyStepperProps {
  /** Card name, hidden text of the buttons, so each one says which card it is about. */
  name: string
  copies: number
  /** Most copies allowed (by the deck rules, or the copies owned in a trade), shown as "1 / 3". Leave out to show the copies only. */
  max?: number
  canAdd: boolean
  /** Hidden text after the copies, for screen readers: where the copies are. */
  where?: string
  onChange: (copies: number) => void
}

/** − copies + for one card of a deck or a trade. Both buttons stay in place, disabled when they cannot act, so the row never shifts. */
export function ShipCopyStepper({ name, copies, max, canAdd, where = 'in the deck', onChange }: ShipCopyStepperProps) {
  return (
    <div className={styles.stepper}>
      <RoundButton className={styles.step} label={`Remove one ${name}`} disabled={copies === 0} onClick={() => onChange(copies - 1)}>
        <MinusIcon size={18} weight="bold" />
      </RoundButton>
      <output className={styles.copies}>
        {copies}
        {max !== undefined && <span className={styles.max}> / {max}</span>}
        <span className="visually-hidden"> {where}</span>
      </output>
      <RoundButton className={styles.step} label={`Add one ${name}`} disabled={!canAdd} onClick={() => onChange(copies + 1)}>
        <PlusIcon size={18} weight="bold" />
      </RoundButton>
    </div>
  )
}
