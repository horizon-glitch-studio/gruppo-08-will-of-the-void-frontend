import { useId } from 'react'
import { cardImage } from '@/shared/api/card-images'
import type { Card } from '@/shared/api/cards'
import type { DeckStatus, Validation } from '../api/decks'
import { deckErrorText, deckStatusLabel } from '../labels'
import { CopyStepper } from './CopyStepper'
import styles from './DeckPanel.module.css'
import { DeckStatusIcon } from './DeckStatusIcon'

/** Cards of the deck in one faction or rarity, with the limit of the rules (none for inert factions and rarities without a limit). */
export type Counter = { name: string; count: number; limit?: number }

export type Row = { card: Card; copies: number; max?: number; canAdd: boolean; playable: boolean }

/** Small square crop of the card art, for the rows. Decorative: the name is written next to it. */
function CardThumb({ card }: { card: Card }) {
  const image = cardImage(card.imageUrl)
  return <span className={styles.thumb}>{image && <img src={image.src} srcSet={image.srcSet} sizes="3rem" alt="" loading="lazy" decoding="async" />}</span>
}

/** One card as a compact row: art, name, rarity and faction, − copies +. Used for the deck and for the collection without images. */
function CardRow({ row, onChange }: { row: Row; onChange: (copies: number) => void }) {
  const { card } = row
  return (
    <li className={styles.row} data-maxed={(!row.canAdd && row.copies === 0) || undefined}>
      <CardThumb card={card} />
      <div className={styles.rowText}>
        <span className={styles.rowName}>{card.name}</span>
        <span className={styles.rowMeta}>
          {card.rarity.name} · {card.faction.name}
        </span>
        {!row.playable && <span className={styles.notPlayable}>No longer playable</span>}
      </div>
      <CopyStepper name={card.name} copies={row.copies} max={row.max} canAdd={row.canAdd} onChange={onChange} />
    </li>
  )
}

/** List of card rows. */
export function CardRows({ rows, onChange, labelledBy }: { rows: Row[]; onChange: (cardId: number, copies: number) => void; labelledBy?: string }) {
  return (
    <ul className={styles.rows} aria-labelledby={labelledBy}>
      {rows.map((row) => (
        <CardRow key={row.card.id} row={row} onChange={(copies) => onChange(row.card.id, copies)} />
      ))}
    </ul>
  )
}

/** Props of {@link DeckPanel}. */
export interface DeckPanelProps {
  total: number
  deckSize: number
  validation?: Validation
  limits: { title: string; items: Counter[] }[]
  rows: Row[]
  onChange: (cardId: number, copies: number) => void
}

/** Count, status, limits and cards of the deck. Shown beside the collection on wide screens, in a drawer on small ones. Save is outside: by the name, in the drawer header and in the bottom bar. */
export function DeckPanel({ total, deckSize, validation, limits, rows, onChange }: DeckPanelProps) {
  const listId = useId()
  // An empty deck is not checked by the server: it is incomplete.
  const status: DeckStatus = total === 0 ? 'INCOMPLETE' : (validation?.status ?? 'INCOMPLETE')
  return (
    <div className={styles.panelBody}>
      <div className={styles.summary}>
        <p className={styles.total}>
          <strong>{total}</strong> / {deckSize} cards
        </p>
        <p className={styles.status}>
          <DeckStatusIcon status={status} />
          {deckStatusLabel(status)}
        </p>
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
