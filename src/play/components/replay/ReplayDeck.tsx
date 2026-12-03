import type { SideState } from '../../replay'
import styles from './ReplayDeck.module.css'

/** The deck of one side, in a corner of the Arena: cards left to draw, and the creatures already defeated. `deck` names it for screen readers: "your deck", "the deck of Orion". */
export function ReplayDeck({ deck, state, deckSize }: { deck: string; state: SideState; deckSize: number }) {
  const remaining = deckSize - state.deployed

  return (
    <div className={styles.deck}>
      <p>
        {remaining} {remaining === 1 ? 'card' : 'cards'} left<span className="visually-hidden"> in {deck}</span>
      </p>
      {state.defeated.length > 0 && <p className={styles.defeated}>Defeated: {state.defeated.map((card) => card.name).join(', ')}</p>}
    </div>
  )
}
