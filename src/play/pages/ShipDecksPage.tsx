import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { cardsService } from '@/shared/api/cards'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { decksService } from '../api/decks'
import { deckErrorText, deckStatusLabel } from '../labels'
import { paths } from '../routes/paths'

type DeckAction = 'setDefense' | 'remove'

/** Decks screen: the saved decks with their status, defense deck selection and deletion. */
export function ShipDecksPage() {
  const { status, data, errorMessage, reload } = useApiQuery(decksService.list)

  // The deck limit comes from the game rules. If this call fails, the page works without the "x / 20" counter.
  const gameData = useApiQuery(cardsService.getGameData)
  const maxDecks = gameData.status === 'success' ? gameData.data.deckRules.maxSavedDecks : undefined
  const deckSize = gameData.status === 'success' ? gameData.data.deckRules.deckSize : undefined

  // Deletion asks for a second click on the same deck. The focus moves to "Confirm delete" so keyboard users do not lose their place.
  const [confirmingId, setConfirmingId] = useState<number>()
  const confirmRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (confirmingId !== undefined) confirmRef.current?.focus()
  }, [confirmingId])

  const change = useApiAction(async (action: DeckAction, deckId: number) => {
    if (action === 'setDefense') await decksService.setDefense(deckId)
    else await decksService.remove(deckId)
    setConfirmingId(undefined)
    reload()
  })

  const limitReached = maxDecks !== undefined && status === 'success' && data.length >= maxDecks

  return (
    <section>
      {status === 'loading' && <output>Loading…</output>}

      {/* STYLE: error state with a "Try again" button. */}
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}

      {status === 'success' && (
        <>
          {/* STYLE: deck counter and "New deck" action. At the limit the action is replaced by a text,
              because the API refuses a new deck (DECK_LIMIT_REACHED). */}
          <p>{maxDecks !== undefined ? `${data.length} / ${maxDecks} decks` : `${data.length} decks`}</p>
          {limitReached ? <p>You reached the deck limit. Delete a deck to create a new one.</p> : <Link to={paths.deckNew}>New deck</Link>}

          {data.length === 0 && (
            // STYLE: empty state. Every Summoner gets a starter deck at registration, so this should rarely appear.
            <p>You have no decks yet.</p>
          )}

          {/* STYLE: list of decks. In the Figma each deck is a tile with an "Open deck" action and a "Fix deck" one for incomplete decks. */}
          <ul>
            {data.map((deck) => (
              <li key={deck.id}>
                <Link to={paths.deck(deck.id)}>{deck.name}</Link>

                {/* STYLE: deck status. The API sends INCOMPLETE, VALID or INVALID: only VALID decks can be played.
                    It should not rely on color alone. */}
                <p>
                  {deckStatusLabel(deck.status)} · {deck.totalCards}
                  {deckSize !== undefined ? ` / ${deckSize}` : ''} cards
                </p>

                {deck.validationErrors.length > 0 && (
                  <ul>
                    {deck.validationErrors.map((error, index) => (
                      <li key={`${error.code}-${index}`}>{deckErrorText(error)}</li>
                    ))}
                  </ul>
                )}

                {/* STYLE: defense deck badge. The defense deck is the one other Summoners face in Ranked:
                    without a valid one, the Summoner cannot play Ranked. */}
                {deck.isDefenseDeck && <p>Defense deck</p>}

                {/* STYLE: deck actions. All buttons are disabled while one request is running.
                    The deck name is hidden text for screen readers, so "Edit" and "Delete" say which deck they are about. */}
                <Link to={paths.deck(deck.id)}>
                  {deck.status === 'VALID' ? 'Edit' : 'Fix deck'}
                  <span className="visually-hidden"> {deck.name}</span>
                </Link>{' '}
                {/* The defense deck can be replaced by choosing another one, so there is no "remove" action:
                    a Summoner with no defense deck cannot play Ranked. */}
                {!deck.isDefenseDeck &&
                  (deck.status === 'VALID' ? (
                    <button type="button" disabled={change.pending} onClick={() => change.run('setDefense', deck.id)}>
                      Set as defense deck<span className="visually-hidden"> {deck.name}</span>
                    </button>
                  ) : (
                    <p>Only a valid deck can defend your Ship.</p>
                  ))}{' '}
                {confirmingId === deck.id ? (
                  // STYLE: delete confirmation. A modal is also possible: only this block changes.
                  <>
                    <button type="button" ref={confirmRef} disabled={change.pending} onClick={() => change.run('remove', deck.id)}>
                      Confirm delete<span className="visually-hidden"> {deck.name}</span>
                    </button>{' '}
                    <button type="button" onClick={() => setConfirmingId(undefined)}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <button type="button" disabled={change.pending} onClick={() => setConfirmingId(deck.id)}>
                    Delete<span className="visually-hidden"> {deck.name}</span>
                  </button>
                )}
              </li>
            ))}
          </ul>

          {/* STYLE: error of the last action. */}
          {change.errorMessage && <ErrorBox message={change.errorMessage} />}

          {/* NOTE: the list reloads from the server after every action, so the page may flash "Loading…" for a moment.
              A fix in useApiQuery (keep the old data while reloading) would help every page: to be decided with the PM.
              Not available yet: duplicate a deck (the API has no "duplicate" route). */}
        </>
      )}
    </section>
  )
}
