import { CardsIcon, ListIcon, WarningIcon } from '@phosphor-icons/react'
import { useCallback, useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { cardsService, type Card } from '@/shared/api/cards'
import { Button } from '@/shared/components/Button'
import { Drawer } from '@/shared/components/Drawer'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { Panel } from '@/shared/components/Panel'
import { CardFace } from '@/shared/components/card/CardFace'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { collectionService } from '../api/collection'
import { decksService, type DeckStatus, type Validation } from '../api/decks'
import { CopyStepper } from '../components/CopyStepper'
import { CardRows, DeckPanel, type Counter, type DeckPanelProps, type Row } from '../components/DeckPanel'
import { DeckStatusIcon } from '../components/DeckStatusIcon'
import { UnsavedChangesModal } from '../components/UnsavedChangesModal'
import { useUnsavedChanges } from '../hooks/useUnsavedChanges'
import { deckStatusLabel } from '../labels'
import { paths } from '../routes/paths'
import styles from './ShipDeckEditorPage.module.css'

type OwnedItem = Awaited<ReturnType<typeof collectionService.list>>['items'][number]

/** Loads every playable card of the collection, page by page (the API allows at most 100 per page). */
async function loadAllOwned(signal: AbortSignal) {
  const items: OwnedItem[] = []
  let page = 0
  let totalPages = 1
  while (page < totalPages) {
    const result = await collectionService.list({ availableInDeck: true, page, size: 100 }, signal)
    items.push(...result.items)
    totalPages = result.totalPages
    page++
  }
  return items
}

/** Everything the editor needs: playable cards, the deck being edited (none for a new deck) and the game rules. */
async function loadEditorData(deckId: string | undefined, signal: AbortSignal) {
  const [owned, deck, gameData] = await Promise.all([loadAllOwned(signal), deckId ? decksService.get(deckId, signal) : Promise.resolve(undefined), cardsService.getGameData(signal)])
  return { owned, deck, gameData }
}

type EditorData = Awaited<ReturnType<typeof loadEditorData>>

/** Deck editor screen: create a new deck or edit a saved one. Route /ship/decks/new or /ship/decks/:deckId. */
export function ShipDeckEditorPage() {
  const { deckId } = useParams()
  const load = useCallback((signal: AbortSignal) => loadEditorData(deckId, signal), [deckId])
  const { status, data, errorMessage, reload } = useApiQuery(load)

  return (
    <section>
      {status === 'loading' && <output>Loading…</output>}

      {/* A deck that does not exist gives a "could not be found" message */}
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}

      {/* `key` makes the editor start again when the route changes (new deck <-> saved deck). */}
      {status === 'success' && <DeckEditor key={deckId ?? 'new'} {...data} />}
    </section>
  )
}

/** Width of a card in the collection grid: two columns on a phone, columns of at least 10rem on wider screens. */
const CARD_SIZES = '(min-width: 64rem) 13rem, (min-width: 40rem) 12rem, calc(50vw - 1.5rem)'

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
  const [search, setSearch] = useState('')
  const [factionFilter, setFactionFilter] = useState('')
  const [rarityFilter, setRarityFilter] = useState('')
  const [validation, setValidation] = useState<Validation>()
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
  const total = cards.reduce((sum, item) => sum + item.quantity, 0)
  const deckFull = total >= deckRules.deckSize

  // Unsaved changes: leaving the page asks first, closing the tab gets the browser warning.
  const sameCards = (a: Record<number, number>, b: Record<number, number>) => Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([id, copies]) => b[Number(id)] === copies)
  const dirty = name.trim() !== (deck?.name ?? '') || !sameCards(quantities, initial)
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
          if (!cancelled) setValidation(result)
        },
        () => {
          if (!cancelled) setValidation(undefined)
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

  const query = search.trim().toLowerCase()
  const visibleOwned = owned
    .filter(
      (item) =>
        (query === '' || item.card.name.toLowerCase().includes(query)) &&
        (factionFilter === '' || String(item.card.faction.id) === factionFilter) &&
        (rarityFilter === '' || String(item.card.rarity.id) === rarityFilter),
    )
    .map((item) => rowFor(item.card))

  function setCopies(cardId: number, copies: number) {
    setQuantities((previous) => {
      const next = { ...previous }
      if (copies <= 0) delete next[cardId]
      else next[cardId] = copies
      return next
    })
  }

  const save = useApiAction(async () => {
    const draft = { name: name.trim(), cards }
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
  const panelProps: DeckPanelProps = {
    total,
    deckSize: deckRules.deckSize,
    validation,
    limits: [
      { title: 'Rarities', items: [...counts.rarities.values()] },
      // Factions in the order of their ids (Lava, Electro, Radio…), as the cards of the deck
      { title: 'Factions', items: [...counts.factions].sort(([a], [b]) => a - b).map(([, faction]) => faction) },
    ],
    rows: deckRows,
    onChange: setCopies,
  }
  // Any deck can be saved, but only a valid one can be played. Shown by the name (wide screens) and at the top of the drawer
  const saveButton = (
    <Button type="submit" variant="primary" tone="ship" disabled={save.pending}>
      {save.pending ? 'Saving…' : 'Save deck'}
    </Button>
  )

  return (
    <form className={`column gap-m ${styles.editor}`} onSubmit={submit}>
      {/* Name and, on wide screens, Save at the far right. The API accepts at most 100 characters */}
      <div className={styles.top}>
        <div className={styles.name}>
          <Field label="Deck name" name="name" value={name} maxLength={100} onChange={(event) => setName(event.target.value)} required error={save.fieldErrors.name} />
        </div>
        <div className={styles.topSave}>{saveButton}</div>
      </div>
      {save.errorMessage && <ErrorBox message={save.errorMessage} />}

      <div className={styles.layout}>
        {/* Adding by drag and drop (in the old design doc) is not done: buttons work with keyboard and screen readers. The search runs on the cards already loaded */}
        <section className="column gap-s" aria-labelledby={collectionId}>
          <h2 id={collectionId} className={styles.sectionTitle}>
            Add from collection
          </h2>
          <div className={styles.filters}>
            <Field label="Search cards" type="search" value={search} placeholder="Search by name…" onChange={(event) => setSearch(event.target.value)} />
            <Field as="select" label="Faction" value={factionFilter} onChange={(event) => setFactionFilter(event.target.value)}>
              <option value="">All factions</option>
              {gameData.factions.map((faction) => (
                <option key={faction.id} value={faction.id}>
                  {faction.name}
                </option>
              ))}
            </Field>
            <Field as="select" label="Rarity" value={rarityFilter} onChange={(event) => setRarityFilter(event.target.value)}>
              <option value="">All rarities</option>
              {gameData.rarities.map((rarity) => (
                <option key={rarity.id} value={rarity.id}>
                  {rarity.name}
                </option>
              ))}
            </Field>
            <fieldset className={styles.view}>
              <legend className="visually-hidden">Show the collection as</legend>
              <Button tone="ship" variant={showImages ? 'primary' : 'secondary'} aria-pressed={showImages} onClick={() => changeView(true)} icon={<CardsIcon size={18} weight="bold" />}>
                Cards
              </Button>
              <Button tone="ship" variant={showImages ? 'secondary' : 'primary'} aria-pressed={!showImages} onClick={() => changeView(false)} icon={<ListIcon size={18} weight="bold" />}>
                List
              </Button>
            </fieldset>
          </div>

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
                <li key={row.card.id} className={styles.pick} data-maxed={(!row.canAdd && row.copies === 0) || undefined}>
                  {/* A click on the card adds a copy, for the mouse. Keyboard and screen readers use the + button below, so the card itself is not a button */}
                  {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
                  <div className={styles.pickCard} data-can-add={row.canAdd || undefined} onClick={() => row.canAdd && setCopies(row.card.id, row.copies + 1)}>
                    <CardFace card={row.card} headingLevel={3} sizes={CARD_SIZES} />
                  </div>
                  <div className={styles.pickControls}>
                    <CopyStepper name={row.card.name} copies={row.copies} max={row.max} canAdd={row.canAdd} onChange={(copies) => setCopies(row.card.id, copies)} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <CardRows rows={visibleOwned} onChange={setCopies} />
          )}
          {/* NOTE: all playable cards are loaded at once (up to 100 per request, several requests if needed). For very large collections a paginated list may be needed */}
        </section>

        <aside className={styles.side} aria-label="Your deck">
          <Panel tone="ship" className={styles.panel}>
            <DeckPanel {...panelProps} />
          </Panel>
        </aside>
      </div>

      {/* Small screens: the deck is in a drawer, count, status and save stay at the bottom of the screen */}
      <div className={styles.bar}>
        <p className={styles.barStatus}>
          <DeckStatusIcon status={status} />
          <span>
            <strong>{total}</strong> / {deckRules.deckSize}
            <span className="visually-hidden"> cards, {deckStatusLabel(status)}</span>
          </span>
        </p>
        <Button tone="ship" popoverTarget={drawerId}>
          View deck
        </Button>
        <Button type="submit" variant="primary" tone="ship" disabled={save.pending}>
          {save.pending ? 'Saving…' : 'Save'}
        </Button>
      </div>
      {/* Save at the top of the drawer, in place of its title */}
      <Drawer id={drawerId} title="Your deck" side="right" header={saveButton}>
        <div className="column gap-s">
          {save.errorMessage && <ErrorBox message={save.errorMessage} />}
          <DeckPanel {...panelProps} />
        </div>
      </Drawer>

      <UnsavedChangesModal blocker={leave.blocker} />
    </form>
  )
}
