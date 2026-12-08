import { CardsIcon, ListIcon, WarningIcon } from '@phosphor-icons/react'
import { useCallback, useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { cardsService, type Card } from '@/shared/api/cards'
import { Button } from '@/shared/components/Button'
import { Drawer } from '@/shared/components/Drawer'
import { Skeleton, VoidSpinner } from '@/shared/components/Loading'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { Panel } from '@/shared/components/Panel'
import { CardFace } from '@/shared/components/card/CardFace'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { collectionService } from '../api/collection'
import { decksService, type DeckStatus, type Validation } from '../api/decks'
import { deckCover, sortCards } from '../cardSort'
import { BottomBar } from '../components/BottomBar'
import { CardThumb } from '../components/CardThumb'
import { ShipCardFilters, type CardFilterValues } from '../components/ShipCardFilters'
import { ShipCopyStepper } from '../components/ShipCopyStepper'
import { ShipDeckHelpHeading } from '../components/ShipDeckHelpHeading'
import { CardRows, CoverSelect, ShipDeckPanel, type Counter, type ShipDeckPanelProps, type Row } from '../components/ShipDeckPanel'
import { ShipDeckStatusIcon } from '../components/ShipDeckStatusIcon'
import { UnsavedChangesModal } from '../components/UnsavedChangesModal'
import { useUnsavedChanges } from '../hooks/useUnsavedChanges'
import { deckStatusLabel } from '../labels'
import { paths } from '../routes/paths'
import styles from './ShipDeckEditorPage.module.css'
import { ShipDeckEditorSkeleton } from './ShipDeckEditorSkeleton'

/** Everything the editor needs: playable cards, the deck being edited (none for a new deck) and the game rules. */
async function loadEditorData(deckId: string | undefined, signal: AbortSignal) {
  const [owned, deck, gameData] = await Promise.all([
    collectionService.listAll({ availableInDeck: true }, signal),
    deckId ? decksService.get(deckId, signal) : Promise.resolve(undefined),
    cardsService.getGameData(signal),
  ])
  return { owned, deck, gameData }
}

type EditorData = Awaited<ReturnType<typeof loadEditorData>>

/** Deck editor screen: create a new deck or edit a saved one. Route /ship/decks/new or /ship/decks/:deckId. */
export function ShipDeckEditorPage() {
  const { deckId } = useParams()
  const load = useCallback((signal: AbortSignal) => loadEditorData(deckId, signal), [deckId])
  const { status, data, errorMessage, reload } = useApiQuery(load)

  const showImages = readShowImages()

  return (
    <section>
      <Skeleton loading={status === 'loading'} label="Loading the deck editor…" fallback={<ShipDeckEditorSkeleton showImages={showImages} cover={deckId !== undefined} />}>
        {/* A deck that does not exist gives a "could not be found" message */}
        {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}

        {/* `key` makes the editor start again when the route changes (new deck <-> saved deck). */}
        {status === 'success' && <DeckEditor key={deckId ?? 'new'} {...data} />}
      </Skeleton>
    </section>
  )
}

/**
 * Width of a card in the collection grid: two columns on a phone, columns of at least --card-min (15.5rem) on wider screens.
 * Largest column: about 23.75rem from 40rem (two columns just before a third fits), 20.5rem from 64rem (beside the deck panel).
 */
const CARD_SIZES = '(min-width: 64rem) 21rem, (min-width: 40rem) 24rem, calc(50vw - 1.5rem)'

/** The collection shows whole cards or compact rows. The choice is kept in this browser only. */
const VIEW_KEY = 'wotv.deckEditor.cardImages'

function readShowImages() {
  try {
    return localStorage.getItem(VIEW_KEY) !== 'false'
  } catch {
    return true
  }
}

/** The editor itself: name, collection to add from, the deck with live checks, save. */
function DeckEditor({ owned, deck, gameData }: EditorData) {
  const navigate = useNavigate()
  const collectionId = useId()
  const drawerId = useId()
  const [name, setName] = useState(deck?.name ?? '')
  // Cards in the deck: card id -> copies.
  const initial = useMemo(() => Object.fromEntries((deck?.cards ?? []).map(({ card, quantity }) => [card.id, quantity])), [deck])
  const [quantities, setQuantities] = useState<Record<number, number>>(initial)
  // Chosen cover. A card that leaves the deck stops being the cover, as on the server
  const [chosenCover, setChosenCover] = useState(deck?.coverCardId ?? null)
  const coverCardId = chosenCover !== null && quantities[chosenCover] ? chosenCover : null
  // Sort and filters of the collection, kept in the editor only (the URL keeps the deck)
  const [filters, setFilters] = useState<CardFilterValues>({ sort: 'catalog', rarityId: '', factionId: '', search: '' })
  const [checked, setChecked] = useState<{ cards: { cardId: number; quantity: number }[]; result?: Validation }>()
  const [showImages, setShowImages] = useState(readShowImages)

  function changeView(images: boolean) {
    setShowImages(images)
    try {
      localStorage.setItem(VIEW_KEY, String(images))
    } catch {
      // Storage blocked: the choice lasts until the page is left
    }
  }

  const { deckRules } = gameData
  const cards = useMemo(() => Object.entries(quantities).map(([id, quantity]) => ({ cardId: Number(id), quantity })), [quantities])
  const validation = checked?.result
  const validating = cards.length > 0 && checked?.cards !== cards
  const total = cards.reduce((sum, item) => sum + item.quantity, 0)
  const deckFull = total >= deckRules.deckSize

  // Unsaved changes: leaving the page asks first, closing the tab gets the browser warning.
  const sameCards = (a: Record<number, number>, b: Record<number, number>) => Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([id, copies]) => b[Number(id)] === copies)
  const dirty = name.trim() !== (deck?.name ?? '') || !sameCards(quantities, initial) || coverCardId !== (deck?.coverCardId ?? null)
  const leave = useUnsavedChanges(dirty)

  // Card details by id. Cards of a saved deck that can no longer be played (for example a Wanderer that left)
  // are not in the collection list, but they must still be shown so they can be removed.
  const cardsById = useMemo(() => {
    const map = new Map<number, Card>()
    for (const { card } of owned) map.set(card.id, card)
    for (const { card } of deck?.cards ?? []) map.set(card.id, card)
    return map
  }, [owned, deck])
  const ownedById = useMemo(() => new Map(owned.map((item) => [item.card.id, item])), [owned])

  // Live check with the server rules, a moment after the last change. If it fails the editor still works:
  // the server checks again when the deck is saved.
  useEffect(() => {
    if (cards.length === 0) return
    let cancelled = false
    const timer = setTimeout(() => {
      decksService.validate(cards).then(
        (result) => {
          if (!cancelled) setChecked({ cards, result })
        },
        () => {
          if (!cancelled) setChecked({ cards })
        },
      )
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [cards])

  // Cards in the deck per faction and per rarity, with the limits of the rules. Every rarity is listed, so its limit is known before adding.
  const counts = useMemo(() => {
    const factions = new Map<number, Counter>()
    const rarities = new Map<number, Counter>(gameData.rarities.map((rarity) => [rarity.id, { name: rarity.name, count: 0, limit: rarity.maxPerDeck ?? undefined }]))
    for (const [id, quantity] of Object.entries(quantities)) {
      const card = cardsById.get(Number(id))
      if (!card) continue
      const faction = factions.get(card.faction.id) ?? { name: card.faction.name, count: 0, limit: card.faction.inert ? undefined : deckRules.maxPerElementalFaction }
      faction.count += quantity
      factions.set(card.faction.id, faction)
      const rarity = rarities.get(card.rarity.id) ?? { name: card.rarity.name, count: 0, limit: card.rarity.maxPerDeck ?? undefined }
      rarity.count += quantity
      rarities.set(card.rarity.id, rarity)
    }
    return { factions, rarities }
  }, [quantities, cardsById, gameData.rarities, deckRules.maxPerElementalFaction])

  /** True when one more copy of this card respects every hard limit of the rules. */
  function canAdd(card: Card, copies: number, maxCopies: number) {
    if (copies >= maxCopies || deckFull) return false
    const faction = counts.factions.get(card.faction.id)
    if (faction?.limit !== undefined && faction.count >= faction.limit) return false
    const rarity = counts.rarities.get(card.rarity.id)
    return !(rarity?.limit !== undefined && rarity.count >= rarity.limit)
  }

  /** A deck cannot hold more copies than the Summoner owns, nor more than the rarity allows. */
  const rowFor = (card: Card): Row => {
    const item = ownedById.get(card.id)
    const copies = quantities[card.id] ?? 0
    if (!item) return { card, copies, canAdd: false, playable: false }
    const max = Math.min(item.quantity, card.rarity.maxCopiesPerDeck)
    return { card, copies, max, canAdd: canAdd(card, copies, max), playable: true }
  }

  // Deck order: rarest first, then faction (Lava, Electro, Radio…: the order of their ids), then name
  const deckRows = Object.keys(quantities)
    .flatMap((id) => {
      const card = cardsById.get(Number(id))
      return card ? [rowFor(card)] : []
    })
    .sort((a, b) => b.card.rarity.sortOrder - a.card.rarity.sortOrder || a.card.faction.id - b.card.faction.id || a.card.name.localeCompare(b.card.name))

  const query = filters.search.trim().toLowerCase()
  const visibleOwned = sortCards(
    owned.filter(
      (item) =>
        (query === '' || item.card.name.toLowerCase().includes(query)) &&
        (filters.factionId === '' || String(item.card.faction.id) === filters.factionId) &&
        (filters.rarityId === '' || String(item.card.rarity.id) === filters.rarityId),
    ),
    filters.sort,
  ).map((item) => rowFor(item.card))

  const cover = deckCover(deckRows, coverCardId)

  function setCopies(cardId: number, copies: number) {
    setQuantities((previous) => {
      const next = { ...previous }
      if (copies <= 0) delete next[cardId]
      else next[cardId] = copies
      return next
    })
  }

  const save = useApiAction(async () => {
    const draft = { name: name.trim(), cards, coverCardId }
    if (deck) await decksService.update(deck.id, draft)
    else await decksService.create(draft)
    leave.markSaved()
    await navigate(paths.decks)
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void save.run()
  }

  const status: DeckStatus = total === 0 ? 'INCOMPLETE' : (validation?.status ?? 'INCOMPLETE')
  const panelProps: ShipDeckPanelProps = {
    total,
    deckSize: deckRules.deckSize,
    validation,
    validating,
    limits: [
      { title: 'Rarities', items: [...counts.rarities.values()] },
      // Factions in the order of their ids (Lava, Electro, Radio…), as the cards of the deck
      { title: 'Factions', items: [...counts.factions].sort(([a], [b]) => a - b).map(([, faction]) => faction) },
    ],
    rows: deckRows,
    onChange: setCopies,
  }
  // Any deck can be saved, but only a valid one can be played. Shown above the deck panel (wide screens) and at the top of the drawer
  const saveButton = (
    <Button type="submit" variant="primary" tone="ship" disabled={save.pending} pending={save.pending}>
      {save.pending ? 'Saving…' : 'Save deck'}
    </Button>
  )

  return (
    <form className={`column gap-m ${styles.editor}`} onSubmit={submit}>
      {/* Cover beside the name and its choice, when the deck has cards. The API accepts at most 100 characters for the name */}
      <div className={styles.name}>
        {cover && <CardThumb card={cover} className={styles.cover} sizes="7.5rem" />}
        <div className="column gap-s">
          <Field label="Deck name" name="name" value={name} maxLength={100} onChange={(event) => setName(event.target.value)} required error={save.fieldErrors.name} />
          <CoverSelect rows={deckRows} value={coverCardId} onChange={setChosenCover} />
        </div>
      </div>
      {save.errorMessage && <ErrorBox message={save.errorMessage} />}

      <div className={styles.layout}>
        {/* The search runs on the cards already loaded */}
        <section className="column gap-s" aria-labelledby={collectionId}>
          <ShipDeckHelpHeading id={collectionId} />
          {/* Only playable cards are listed here, so no "Only cards I can play" switch */}
          <ShipCardFilters values={filters} onChange={(changes) => setFilters((previous) => ({ ...previous, ...changes }))} factions={gameData.factions} rarities={gameData.rarities} compact />
          <fieldset className={styles.view}>
            <legend className="visually-hidden">Show the collection as</legend>
            <Button tone="ship" variant={showImages ? 'primary' : 'secondary'} aria-pressed={showImages} onClick={() => changeView(true)} icon={<CardsIcon size={18} weight="bold" />}>
              Cards
            </Button>
            <Button tone="ship" variant={showImages ? 'secondary' : 'primary'} aria-pressed={!showImages} onClick={() => changeView(false)} icon={<ListIcon size={18} weight="bold" />}>
              List
            </Button>
          </fieldset>

          {deckFull && (
            <output className={styles.full}>
              <WarningIcon size={20} weight="bold" aria-hidden="true" />
              Deck full. Remove a card to add another.
            </output>
          )}
          {visibleOwned.length === 0 && <p className={styles.muted}>No cards match these filters.</p>}

          {showImages ? (
            <ul className={styles.grid}>
              {visibleOwned.map((row) => (
                <li key={row.card.id} className={styles.pick} data-maxed={(!row.canAdd && row.copies === 0) || undefined} data-in-deck={row.copies > 0 || undefined}>
                  {/* The card is the add button: a transparent button over it, whose name says how many copies are in the deck */}
                  <div className={styles.pickCard} data-can-add={row.canAdd || undefined}>
                    <CardFace card={row.card} headingLevel={3} sizes={CARD_SIZES} />
                    <button type="button" className={styles.add} disabled={!row.canAdd} onClick={() => setCopies(row.card.id, row.copies + 1)}>
                      <span className="visually-hidden">
                        Add one {row.card.name}, {row.copies}
                        {row.max !== undefined && ` of ${row.max}`} in the deck
                      </span>
                    </button>
                  </div>
                  {/* Small screens: − copies +, as the deck is in a drawer. Wide screens: the count only, the deck beside has − + */}
                  <div className={styles.pickControls}>
                    <div className={styles.pickStepper}>
                      <ShipCopyStepper name={row.card.name} copies={row.copies} max={row.max} canAdd={row.canAdd} onChange={(copies) => setCopies(row.card.id, copies)} />
                    </div>
                    <p className={styles.pickCount} aria-hidden="true">
                      {row.copies}
                      {row.max !== undefined && <span className={styles.pickMax}> / {row.max}</span>}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <CardRows rows={visibleOwned} collection onChange={setCopies} />
          )}
        </section>

        <aside className={styles.side} aria-label="Your deck">
          {saveButton}
          <Panel tone="ship" className={styles.panel}>
            <ShipDeckPanel {...panelProps} />
          </Panel>
        </aside>
      </div>

      {/* Small screens: the deck is in a drawer, count, status and save stay at the bottom of the screen */}
      <BottomBar tone="ship" className={styles.bar}>
        <p className={styles.barStatus}>
          {validating ? <VoidSpinner /> : <ShipDeckStatusIcon status={status} />}
          <span>
            <strong>{total}</strong> / {deckRules.deckSize}
            <span className="visually-hidden"> cards, {validating ? 'checking deck' : deckStatusLabel(status)}</span>
          </span>
        </p>
        <Button tone="ship" popoverTarget={drawerId}>
          View deck
        </Button>
        <Button type="submit" variant="primary" tone="ship" disabled={save.pending} pending={save.pending}>
          {save.pending ? 'Saving…' : 'Save'}
        </Button>
      </BottomBar>
      {/* Save at the top of the drawer, in place of its title */}
      <Drawer id={drawerId} title="Your deck" side="right" header={saveButton} className={styles.drawer}>
        <div className="column gap-s">
          {save.errorMessage && <ErrorBox message={save.errorMessage} />}
          <ShipDeckPanel {...panelProps} />
        </div>
      </Drawer>

      <UnsavedChangesModal blocker={leave.blocker} />
    </form>
  )
}
