import { useRef, useState } from 'react'
import { decksService, type Deck } from '../api/decks'

/**
 * The preferred attack deck, saved by the server, for the screens where the Summoner chooses a deck to play with.
 * pick: the deck to show among the valid decks. The one chosen on the screen, else the preferred attack deck, else the first.
 * A preferred deck that is no longer valid is not among them, so the first valid deck is used without a message.
 * save: makes the chosen deck the preferred one, so the next screens start from it. The battle requests still send the deck id.
 */
export function useAttackDeck() {
  // The deck saved on this screen, until the decks reload with the new isAttackDeck
  const [savedId, setSavedId] = useState<number>()
  // Saves in order, so the last deck chosen is the one that stays when the Summoner changes it quickly
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  function pick(validDecks: Deck[], chosenId: number | undefined) {
    const preferred = (deck: Deck) => (savedId === undefined ? deck.isAttackDeck : deck.id === savedId)
    return validDecks.find((deck) => deck.id === chosenId) ?? validDecks.find(preferred) ?? validDecks[0]
  }

  // Only a preference: if saving fails, the match is still played with the deck chosen, so no error is shown
  function save(deckId: number) {
    setSavedId(deckId)
    queue.current = queue.current.then(() => decksService.setAttack(deckId)).catch(() => undefined)
  }

  return { pick, save }
}
