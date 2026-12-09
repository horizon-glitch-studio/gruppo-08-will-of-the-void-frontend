import type { CSSProperties, ReactNode } from 'react'
import { CardBack } from '@/shared/components/card/CardBack'
import { CardFace } from '@/shared/components/card/CardFace'
import type { SideState } from '../../replay'
import { NumberPop } from './NumberPop'
import { replayCard, type CardCatalog } from './replayCards'
import styles from './ReplayPiles.module.css'

/** Cards drawn in a pile: the top ones only, each a little offset from the one under it. */
const VISIBLE = 3

/** Props of {@link ReplayPiles}. */
interface ReplayPilesProps {
  /** Names the deck for screen readers: "your deck", "the deck of Orion". */
  deck: string
  state: SideState
  deckSize: number
  catalog: CardCatalog
}

/**
 * A pile of up to three cards (bottom first), offset sideways and down; an empty slot keeps its place when there are none.
 * Each card is keyed by its id, so a card already in the pile stays the same element when a new one comes on top.
 * With `arrive`, a new card fades in once the creature has left the Arena (ReplayCreature).
 */
function Pile({ cards, arrive }: { cards: { id: number; node: ReactNode }[]; arrive?: boolean }) {
  return (
    <div className={styles.pile} data-arrive={arrive || undefined} aria-hidden="true">
      {cards.length === 0 && <span className={styles.slot} />}
      {/* The bottom card first, so the top one is painted last */}
      {cards.map((card, index) => (
        <div key={card.id} className={styles.card} style={{ '--_depth': cards.length - 1 - index } as CSSProperties}>
          {card.node}
        </div>
      ))}
    </div>
  )
}

/**
 * The two small piles of one side, next to its creature toward the middle of the Arena:
 * the cards left to draw (face down, "17/30") and the defeated creatures (face up, art only, "13 defeated").
 * The piles are pictures: the counts and the defeated names are written for screen readers.
 */
export function ReplayPiles({ deck, state, deckSize, catalog }: ReplayPilesProps) {
  const remaining = deckSize - state.deployed
  const backs = Array.from({ length: Math.min(remaining, VISIBLE) }, (_, index) => ({ id: index, node: <CardBack sizes="2.5rem" /> }))
  const faces = state.defeated.slice(-VISIBLE).map((card) => ({ id: card.deckPosition, node: <CardFace card={replayCard(card, catalog)} artOnly sizes="4rem" /> }))

  return (
    <div className={styles.piles}>
      <div className={styles.stack}>
        <Pile cards={backs} />
        <p className={styles.count}>
          <NumberPop value={remaining}>{remaining}</NumberPop>/{deckSize}
          <span className="visually-hidden"> cards left in {deck}</span>
        </p>
      </div>
      <div className={styles.stack}>
        <Pile cards={faces} arrive />
        <p className={styles.count}>
          <span aria-hidden="true">
            <NumberPop value={state.defeated.length}>{state.defeated.length}</NumberPop> defeated
          </span>
          <span className="visually-hidden">{state.defeated.length === 0 ? `No creature defeated from ${deck}` : `Defeated from ${deck}: ${state.defeated.map((card) => card.name).join(', ')}`}</span>
        </p>
      </div>
    </div>
  )
}
