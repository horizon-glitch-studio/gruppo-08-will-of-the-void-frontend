import { Field } from '@/shared/components/Field'
import { LoadingStatus } from '@/shared/components/Loading'
import { useId } from 'react'
import type { Card } from '@/shared/api/cards'
import type { DeckStatus, Validation } from '../api/decks'
import { deckErrorText, deckStatusLabel } from '../labels'
import { CardThumb } from './CardThumb'
import { ShipCopyStepper } from './ShipCopyStepper'
import styles from './ShipDeckPanel.module.css'
import { ShipDeckStatusIcon } from './ShipDeckStatusIcon'

/** Cards of the deck in one faction or rarity, with the limit of the rules (none for inert factions and rarities without a limit). */
export type Counter = { name: string; count: number; limit?: number }

export type Row = { card: Card; copies: number; max?: number; canAdd: boolean; playable: boolean }

/**
 * One card as a compact row: art, name, rarity and faction, − copies +. Used for the deck and for the collection without images.
 * In the collection the whole row is the add button and a card already in the deck is tinted with the Ship color;
 * wide screens show the count instead of − + (the deck beside has them).
 */
function CardRow({ row, collection, onChange }: { row: Row; collection: boolean; onChange: (copies: number) => void }) {
  const { card } = row
  return (
    <li className={styles.row} data-maxed={(!row.canAdd && row.copies === 0) || undefined} data-in-deck={(collection && row.copies > 0) || undefined}>
      <CardThumb card={card} />
      <div className={styles.rowText}>
        <span className={styles.rowName}>{card.name}</span>
        <span className={styles.rowMeta}>
          {card.rarity.name} · {card.faction.name}
        </span>
        {!row.playable && <span className={styles.notPlayable}>No longer playable</span>}
      </div>
      {collection ? (
        <>
          <button type="button" className={styles.add} disabled={!row.canAdd} onClick={() => onChange(row.copies + 1)}>
            <span className="visually-hidden">
              Add one {card.name}, {row.copies}
              {row.max !== undefined && ` of ${row.max}`} in the deck
            </span>
          </button>
          <div className={styles.rowStepper}>
            <ShipCopyStepper name={card.name} copies={row.copies} max={row.max} canAdd={row.canAdd} onChange={onChange} />
          </div>
          <p className={styles.rowCount} aria-hidden="true">
            {row.copies}
            {row.max !== undefined && <span className={styles.rowMax}> / {row.max}</span>}
          </p>
        </>
      ) : (
        <ShipCopyStepper name={card.name} copies={row.copies} max={row.max} canAdd={row.canAdd} onChange={onChange} />
      )}
    </li>
  )
}

/** List of card rows: the rows of the deck, or with collection the rows of the collection, each one an add button. */
export function CardRows({ rows, collection = false, onChange, labelledBy }: { rows: Row[]; collection?: boolean; onChange: (cardId: number, copies: number) => void; labelledBy?: string }) {
  return (
    <ul className={styles.rows} aria-labelledby={labelledBy}>
      {rows.map((row) => (
        <CardRow key={row.card.id} row={row} collection={collection} onChange={(copies) => onChange(row.card.id, copies)} />
      ))}
    </ul>
  )
}

/** Choice of the deck cover among its cards, in the order of the deck. The first option, null, is the default cover (see deckCover). */
export function CoverSelect({ rows, value, onChange }: { rows: Row[]; value: number | null; onChange: (cardId: number | null) => void }) {
  return (
    <Field as="select" label="Cover" value={value ?? ''} onChange={(event) => onChange(event.target.value === '' ? null : Number(event.target.value))}>
      <option value="">Default (rarest)</option>
      {rows.map(({ card }) => (
        <option key={card.id} value={card.id}>
          {card.name}
        </option>
      ))}
    </Field>
  )
}

/** Props of {@link ShipDeckPanel}. */
export interface ShipDeckPanelProps {
  total: number
  deckSize: number
  validation?: Validation
  validating?: boolean
  limits: { title: string; items: Counter[] }[]
  rows: Row[]
  onChange: (cardId: number, copies: number) => void
}

/** Count, status, limits and cards of the deck. Shown beside the collection on wide screens, in a drawer on small ones. Save is outside: by the name, in the drawer header and in the bottom bar. */
export function ShipDeckPanel({ total, deckSize, validation, validating, limits, rows, onChange }: ShipDeckPanelProps) {
  const listId = useId()
  // An empty deck is not checked by the server: it is incomplete.
  const status: DeckStatus = total === 0 ? 'INCOMPLETE' : (validation?.status ?? 'INCOMPLETE')
  return (
    <div className={styles.panelBody}>
      <div className={styles.summary}>
        <p className={styles.total}>
          <strong>{total}</strong> / {deckSize} cards
        </p>
        {validating ? (
          <LoadingStatus size="inline" label="Checking deck…" />
        ) : (
          <p className={styles.status}>
            <ShipDeckStatusIcon status={status} />
            {deckStatusLabel(status)}
          </p>
        )}
      </div>

      {total > 0 && validation && validation.validationErrors.length > 0 && (
        <ul className={styles.errors}>
          {validation.validationErrors.map((error, index) => (
            <li key={`${error.code}-${index}`}>{deckErrorText(error)}</li>
          ))}
        </ul>
      )}

      {/* The limits are also checked by the server: here they only help while building. A passed limit is an error, so it gets the danger color and words */}
      {limits.map(({ title, items }) =>
        items.length === 0 ? null : (
          <div key={title}>
            <h3 className={styles.limitsTitle}>{title}</h3>
            <ul className={styles.limits}>
              {items.map((item) => {
                const state = item.limit === undefined ? undefined : item.count > item.limit ? 'over' : item.count === item.limit ? 'max' : undefined
                return (
                  <li key={item.name} data-state={state}>
                    <span>{item.name}</span>
                    <span className={styles.limitCount}>
                      {item.count}
                      {item.limit !== undefined && ` / ${item.limit}`}
                      {state === 'over' && <span className="visually-hidden">, over the limit</span>}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        ),
      )}

      <h3 id={listId} className={styles.limitsTitle}>
        In the deck
      </h3>
      {rows.length === 0 ? <p className={styles.muted}>Add cards from your collection.</p> : <CardRows rows={rows} onChange={onChange} labelledBy={listId} />}
    </div>
  )
}
