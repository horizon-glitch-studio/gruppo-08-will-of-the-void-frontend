import type { Card } from '@/shared/api/cards'
import { Field } from '@/shared/components/Field'
import { SkeletonBlock, SkeletonList } from '@/shared/components/Loading'
import { CardThumb } from './CardThumb'
import { ShipCopyStepper } from './ShipCopyStepper'
import styles from './ShipTradeCards.module.css'

/** A card that can go in a trade: the copies its owner has, the copies chosen, and whether it is already on the other side. */
export type TradeRow = { card: Card; owned: number; copies: number; otherSide?: boolean }

/** Rarity and faction ids ('' for all). */
export type TradeFilterValues = { rarityId: string; factionId: string }

/** Rarity and faction of the cards of one side. Only the rarities that can be traded are offered. */
export function TradeFilters({
  values,
  onChange,
  factions,
  rarities,
}: {
  values: TradeFilterValues
  onChange: (values: TradeFilterValues) => void
  factions: { id: number; name: string }[]
  rarities: { id: number; name: string; tradeable: boolean }[]
}) {
  return (
    <div className={styles.filters}>
      <Field as="select" label="Rarity" value={values.rarityId} onChange={(event) => onChange({ ...values, rarityId: event.target.value })}>
        <option value="">All rarities</option>
        {rarities
          .filter((rarity) => rarity.tradeable)
          .map((rarity) => (
            <option key={rarity.id} value={rarity.id}>
              {rarity.name}
            </option>
          ))}
      </Field>
      <Field as="select" label="Faction" value={values.factionId} onChange={(event) => onChange({ ...values, factionId: event.target.value })}>
        <option value="">All factions</option>
        {factions.map((faction) => (
          <option key={faction.id} value={faction.id}>
            {faction.name}
          </option>
        ))}
      </Field>
    </div>
  )
}

/**
 * Card rows with − copies + (copies chosen / copies owned). A card already on the other side of the trade cannot be added here:
 * the trade cannot move the same card both ways. highlight: chosen cards get the Ship tint (off in the summary, where every card is chosen).
 */
export function TradeCardRows({ rows, onChange, labelledBy, highlight = true }: { rows: TradeRow[]; onChange: (row: TradeRow, copies: number) => void; labelledBy?: string; highlight?: boolean }) {
  return (
    <ul className={styles.rows} aria-labelledby={labelledBy}>
      {rows.map((row) => (
        <li key={row.card.id} className={styles.row} data-picked={(highlight && row.copies > 0) || undefined}>
          <CardThumb card={row.card} />
          <div className={styles.rowText}>
            <span className={styles.rowName}>{row.card.name}</span>
            <span className={styles.rowMeta}>
              {row.card.rarity.name} · {row.card.faction.name}
            </span>
            {row.otherSide && <span className={styles.rowMeta}>Already on the other side</span>}
          </div>
          <ShipCopyStepper
            name={row.card.name}
            copies={row.copies}
            max={row.owned}
            canAdd={!row.otherSide && row.copies < row.owned}
            where="in the trade"
            onChange={(copies) => onChange(row, copies)}
          />
        </li>
      ))}
    </ul>
  )
}

/** Placeholder of the card rows: art, name and details, the stepper. */
export function TradeCardRowsSkeleton({ count }: { count: number }) {
  return (
    <SkeletonList count={count} className={styles.rows} itemClassName={styles.row}>
      <SkeletonBlock shape="image" width="3rem" />
      <div className={styles.rowText}>
        <SkeletonBlock width="8rem" />
        <SkeletonBlock width="6rem" />
      </div>
      <SkeletonBlock shape="control" width="7rem" />
    </SkeletonList>
  )
}
