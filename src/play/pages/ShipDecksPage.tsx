import { PencilSimpleIcon, PlusIcon, ShieldIcon, TrashIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { cardImage, CARD_IMAGE_SIZE } from '@/shared/api/card-images'
import { cardsService } from '@/shared/api/cards'
import { Button, ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { Skeleton, SkeletonBlock, SkeletonPanel, SkeletonText, SkeletonList } from '@/shared/components/Loading'
import { Modal } from '@/shared/components/Modal'
import { Panel } from '@/shared/components/Panel'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { decksService, type Deck } from '../api/decks'
import { deckCover } from '../cardSort'
import { ShipDeckStatusIcon } from '../components/ShipDeckStatusIcon'
import { deckErrorText, deckStatusLabel } from '../labels'
import { paths } from '../routes/paths'
import styles from './ShipDecksPage.module.css'

type DeckAction = 'setDefense' | 'remove'

/** Orders of the list, kept in the URL so it survives a visit to the editor. The API sends the decks by creation. */
const SORTS = {
  edited: { label: 'Recently edited', compare: (a: Deck, b: Deck) => b.updatedAt.localeCompare(a.updatedAt) },
  name: { label: 'Name', compare: (a: Deck, b: Deck) => a.name.localeCompare(b.name, 'en-US', { sensitivity: 'base' }) },
  created: { label: 'Oldest first', compare: (a: Deck, b: Deck) => a.id - b.id },
}
type Sort = keyof typeof SORTS

/** Decks screen: the saved decks with their status, defense deck selection and deletion. */
export function ShipDecksPage() {
  const { status, data, refreshing, errorMessage, reload } = useApiQuery(decksService.list)

  // The deck limit comes from the game rules. If this call fails, the page works without the "x / 20" counter.
  const gameData = useApiQuery(cardsService.getGameData)
  const maxDecks = gameData.status === 'success' ? gameData.data.deckRules.maxSavedDecks : undefined
  const deckSize = gameData.status === 'success' ? gameData.data.deckRules.deckSize : undefined

  // Deletion asks for confirmation in a modal: the browser keeps the focus inside and gives it back to "Delete deck" on close.
  const [deleting, setDeleting] = useState<Deck>()

  // After an action the list reloads and the button used may go away: the focus moves on instead of going back to the top of the page.
  // After a deletion to the counter; after choosing a defense deck to its panel, now the first of the list. It waits for the new list.
  const countRef = useRef<HTMLParagraphElement>(null)
  const refocus = useRef<'count' | number>(undefined)
  useEffect(() => {
    if (status !== 'success' || refreshing || refocus.current === undefined) return
    const target = refocus.current
    refocus.current = undefined
    if (target === 'count') countRef.current?.focus()
    else document.getElementById(`deck-panel-${target}`)?.focus()
  }, [status, refreshing])

  const change = useApiAction(
    async (action: DeckAction, deckId: number) => {
      if (action === 'setDefense') {
        await decksService.setDefense(deckId)
        refocus.current = deckId
      } else {
        await decksService.remove(deckId)
        refocus.current = 'count'
      }
      setDeleting(undefined)
      reload()
    },
    { trackPendingArgs: true },
  )

  const [searchParams, setSearchParams] = useSearchParams()
  const sortParam = searchParams.get('sort')
  const sort: Sort = sortParam && sortParam in SORTS ? (sortParam as Sort) : 'edited'
  // The defense deck stays first whatever the order: it is the one other Summoners face in Ranked.
  const decks = status === 'success' ? [...data].sort((a, b) => Number(b.isDefenseDeck) - Number(a.isDefenseDeck) || SORTS[sort].compare(a, b)) : []

  const limitReached = maxDecks !== undefined && status === 'success' && data.length >= maxDecks

  return (
    <div className={`column gap-m ${styles.page}`}>
      {/* At the limit the action is replaced by a text, because the API refuses a new deck (DECK_LIMIT_REACHED) */}
      <div className={`glass glass-box ${styles.toolbar}`}>
        <Field
          as="select"
          label="Sort by"
          value={sort}
          onChange={(event) => setSearchParams(event.target.value === 'edited' ? {} : { sort: event.target.value }, { replace: true, preventScrollReset: true })}
        >
          {Object.entries(SORTS).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Field>
        {limitReached ? (
          <p className={styles.count}>You reached the deck limit. Delete a deck to create a new one.</p>
        ) : (
          <ButtonLink to={paths.deckNew} variant="primary" tone="ship" icon={<PlusIcon size={20} weight="bold" />}>
            New deck
          </ButtonLink>
        )}
      </div>

      <Skeleton loading={status === 'loading'} label="Loading decks…" className="column gap-m" fallback={<DeckListSkeleton />}>
        {errorMessage && <ErrorBox message={errorMessage} onRetry={reload} />}

        {status === 'success' && (
          <>
            <p ref={countRef} tabIndex={-1} className={`glass glass-pill ${styles.count}`}>
              {maxDecks !== undefined ? `${data.length} / ${maxDecks} decks` : `${data.length} decks`}
            </p>

            {/* Every Summoner gets a starter deck at registration, so this should rarely appear */}
            {data.length === 0 && <p className={`glass glass-box ${styles.empty}`}>You have no decks yet.</p>}

            {/* While the delete modal is open its error shows inside it, not here too */}
            {change.errorMessage && !deleting && <ErrorBox message={change.errorMessage} />}

            <ul className={styles.list} aria-busy={refreshing || undefined} data-refreshing={refreshing || undefined}>
              {decks.map((deck) => {
                const cover = deckCover(deck.cards, deck.coverCardId)
                const image = cover && cardImage(cover.imageUrl)
                return (
                  <li key={deck.id}>
                    <Panel as="article" id={`deck-panel-${deck.id}`} tabIndex={-1} tone="ship" className={styles.deck} aria-labelledby={`deck-${deck.id}`}>
                      {/* Cover art on the left, decorative: an empty deck or a card without image leaves the space empty */}
                      <span className={styles.cover}>{image && <img src={image.src} srcSet={image.srcSet} sizes="7rem" {...CARD_IMAGE_SIZE} alt="" loading="lazy" decoding="async" />}</span>
                      <div className={styles.head}>
                        <h2 id={`deck-${deck.id}`} className={styles.name}>
                          {deck.name}
                        </h2>
                        {/* The defense deck is the one other Summoners face in Ranked: without a valid one, the Summoner cannot play Ranked */}
                        {deck.isDefenseDeck && (
                          <span className={styles.defense}>
                            <ShieldIcon size={18} weight="fill" aria-hidden="true" />
                            Defense deck
                          </span>
                        )}
                      </div>

                      <p className={styles.status} data-status={deck.status}>
                        <ShipDeckStatusIcon status={deck.status} />
                        {deckStatusLabel(deck.status)}
                        <span className={styles.size}>
                          {deck.totalCards}
                          {deckSize !== undefined ? ` / ${deckSize}` : ''} cards
                        </span>
                      </p>

                      {deck.validationErrors.length > 0 && (
                        <ul className={styles.errors}>
                          {deck.validationErrors.map((error, index) => (
                            <li key={`${error.code}-${index}`}>{deckErrorText(error)}</li>
                          ))}
                        </ul>
                      )}

                      {!deck.isDefenseDeck && deck.status !== 'VALID' && <p className={styles.hint}>Only a valid deck can defend your Ship.</p>}

                      {/* All buttons are disabled while one request is running. The deck name is hidden text, so each action says which deck it is about */}
                      <div className={styles.actions}>
                        <ButtonLink to={paths.deck(deck.id)} variant={deck.status === 'VALID' ? 'secondary' : 'primary'} tone="ship" icon={<PencilSimpleIcon size={18} weight="bold" />}>
                          {deck.status === 'VALID' ? 'Edit deck' : 'Fix deck'}
                          <span className="visually-hidden"> {deck.name}</span>
                        </ButtonLink>
                        {/* The defense deck can be replaced by choosing another one, so there is no "remove" action: a Summoner with no defense deck cannot play Ranked */}
                        {!deck.isDefenseDeck && deck.status === 'VALID' && (
                          <Button
                            tone="ship"
                            disabled={change.pending || refreshing}
                            pending={change.pendingArgs?.[0] === 'setDefense' && change.pendingArgs[1] === deck.id}
                            onClick={() => change.run('setDefense', deck.id)}
                            icon={<ShieldIcon size={18} weight="bold" />}
                          >
                            {change.pendingArgs?.[0] === 'setDefense' && change.pendingArgs[1] === deck.id ? 'Setting defense…' : 'Set as defense'}
                            <span className="visually-hidden"> deck: {deck.name}</span>
                          </Button>
                        )}
                        <Button tone="danger" disabled={change.pending || refreshing} onClick={() => setDeleting(deck)} icon={<TrashIcon size={18} weight="bold" />}>
                          Delete deck<span className="visually-hidden"> {deck.name}</span>
                        </Button>
                      </div>
                    </Panel>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </Skeleton>

      <Modal open={deleting !== undefined} onClose={() => setDeleting(undefined)} title="Delete deck">
        <div className="column gap-s">
          <p>
            Delete <strong>{deleting?.name}</strong>? This cannot be undone.
          </p>
          {change.errorMessage && <ErrorBox message={change.errorMessage} />}
          <div className={styles.actions}>
            <Button onClick={() => setDeleting(undefined)}>Keep deck</Button>
            <Button tone="danger" variant="primary" disabled={change.pending} pending={change.pending} onClick={() => deleting && change.run('remove', deleting.id)}>
              {change.pending ? 'Deleting…' : 'Delete deck'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

/** Placeholder of the deck list: count, then deck panels with the real elements and the real action labels. */
function DeckListSkeleton() {
  return (
    <div className="column gap-m">
      <SkeletonText className={styles.count} width="6rem" />
      <SkeletonList count={3} className={styles.list}>
        <SkeletonPanel className={styles.deck}>
          <span className={styles.cover} data-skeleton />
          <div className={styles.head}>
            <SkeletonText as="h2" className={styles.name} width="12rem" />
          </div>
          <SkeletonText className={styles.status} width="10rem" />
          <div className={styles.actions}>
            <SkeletonBlock shape="button" label="Edit deck" />
            <SkeletonBlock shape="button" label="Delete deck" />
          </div>
        </SkeletonPanel>
      </SkeletonList>
    </div>
  )
}
