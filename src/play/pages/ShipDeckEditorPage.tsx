import { useCallback, useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { cardsService, type Card } from '@/shared/api/cards'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { collectionService } from '../api/collection'
import { decksService } from '../api/decks'
import { deckErrorText, deckStatusLabel } from '../labels'
import { paths } from '../routes/paths'

type OwnedItem = Awaited<ReturnType<typeof collectionService.list>>['items'][number]
type Counter = { name: string; count: number; limit?: number }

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

      {/* STYLE: error state with a "Try again" button. A deck that does not exist gives a "could not be found" message. */}
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}

      {/* `key` makes the editor start again when the route changes (new deck <-> saved deck). */}
      {status === 'success' && <DeckEditor key={deckId ?? 'new'} {...data} />}
    </section>
  )
}

/** The editor itself: name, cards in the deck, collection to add from, live checks and save. */
function DeckEditor({ owned, deck, gameData }: EditorData) {
  const navigate = useNavigate()
  const summaryId = useId()
  const collectionId = useId()
  const [name, setName] = useState(deck?.name ?? '')
  // Cards in the deck: card id -> copies.
  const [quantities, setQuantities] = useState<Record<number, number>>(() => Object.fromEntries((deck?.cards ?? []).map(({ card, quantity }) => [card.id, quantity])))
  const [search, setSearch] = useState('')
  const [factionFilter, setFactionFilter] = useState('')
  const [rarityFilter, setRarityFilter] = useState('')
  const [validation, setValidation] = useState<Awaited<ReturnType<typeof decksService.validate>>>()

  const { deckRules } = gameData
  const cards = useMemo(() => Object.entries(quantities).map(([id, quantity]) => ({ cardId: Number(id), quantity })), [quantities])
  const total = cards.reduce((sum, item) => sum + item.quantity, 0)
  const deckFull = total >= deckRules.deckSize

  // Card details by id. Cards of a saved deck that can no longer be played (for example a Wanderer that left)
  // are not in the collection list, but they must still be shown so they can be removed.
  const cardsById = useMemo(() => {
    const map = new Map<number, Card>()
    for (const { card } of owned) map.set(card.id, card)
    for (const { card } of deck?.cards ?? []) map.set(card.id, card)
    return map
  }, [owned, deck])
  const playableIds = useMemo(() => new Set(owned.map(({ card }) => card.id)), [owned])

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

  // Cards in the deck per faction and per rarity, with the limits of the rules.
  const counts = useMemo(() => {
    const factions = new Map<number, Counter>()
    const rarities = new Map<number, Counter>()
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
  }, [quantities, cardsById, deckRules.maxPerElementalFaction])

  /** True when one more copy of this card respects every hard limit of the rules. */
  function canAdd(card: Card, copies: number, maxCopies: number) {
    if (copies >= maxCopies || deckFull) return false
    const faction = counts.factions.get(card.faction.id)
    if (faction?.limit !== undefined && faction.count >= faction.limit) return false
    const rarity = counts.rarities.get(card.rarity.id)
    return !(rarity?.limit !== undefined && rarity.count >= rarity.limit)
  }

  const inDeck = Object.entries(quantities)
    .flatMap(([id, quantity]) => {
      const card = cardsById.get(Number(id))
      return card ? [{ card, quantity }] : []
    })
    .sort((a, b) => a.card.name.localeCompare(b.card.name))

  const query = search.trim().toLowerCase()
  const visibleOwned = owned.filter(
    (item) =>
      (query === '' || item.card.name.toLowerCase().includes(query)) &&
      (factionFilter === '' || String(item.card.faction.id) === factionFilter) &&
      (rarityFilter === '' || String(item.card.rarity.id) === rarityFilter),
  )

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
    await navigate(paths.decks)
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void save.run()
  }

  /** One line of a counter, with the limit written in words when it is passed (not only by color). */
  const counterLine = (item: Counter) => (
    <li key={item.name}>
      {item.name}: {item.count}
      {item.limit !== undefined ? ` / ${item.limit}` : ''}
      {item.limit !== undefined && item.count > item.limit ? ' · over the limit' : ''}
    </li>
  )

  return (
    <form onSubmit={submit}>
      {/* STYLE: deck name field. The header shows "New deck" from the route meta: for a saved deck,
          the PM can decide to show its name there. The API accepts at most 100 characters. */}
      <p>
        <label>
          Deck name{' '}
          <input name="name" value={name} maxLength={100} onChange={(event) => setName(event.target.value)} required aria-invalid={!!save.fieldErrors.name} />
        </label>
      </p>
      {save.fieldErrors.name && <p role="alert">{save.fieldErrors.name}</p>}

      {/* STYLE: live counters. The rules: exactly {deckSize} cards, a limit of copies per faction and per rarity.
          They are also checked by the server, here they only help while building. */}
      <section aria-labelledby={summaryId}>
        <h2 id={summaryId}>
          Your deck: {total} / {deckRules.deckSize} cards
        </h2>
        <ul>{[...counts.factions.values()].map(counterLine)}</ul>
        <ul>{[...counts.rarities.values()].map(counterLine)}</ul>

        {/* STYLE: result of the live check. Any deck can be saved, but only a VALID one can be played.
            Not shown for an empty deck. */}
        {total > 0 && validation && (
          <>
            <output>{validation.status === 'VALID' ? 'This deck is valid.' : `Status: ${deckStatusLabel(validation.status)}.`}</output>
            {validation.validationErrors.length > 0 && (
              <ul>
                {validation.validationErrors.map((error, index) => (
                  <li key={`${error.code}-${index}`}>{deckErrorText(error)}</li>
                ))}
              </ul>
            )}
          </>
        )}

        {/* STYLE: list of the cards in the deck. In the Figma each row has − and + buttons with the number of copies. */}
        {inDeck.length === 0 ? (
          <p>Add cards from your collection.</p>
        ) : (
          <ul>
            {inDeck.map(({ card, quantity }) => (
              <li key={card.id}>
                {/* CARD: the PM's card component goes here (small version). Until then, a plain text summary. */}
                {card.name} · {card.faction.name} · {card.rarity.name} · ATK {card.attack} / DEF {card.defense} · ×{quantity}
                {!playableIds.has(card.id) && ' · No longer playable'}{' '}
                <button type="button" onClick={() => setCopies(card.id, quantity - 1)}>
                  Remove one<span className="visually-hidden"> {card.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* STYLE: collection to add cards from. In the Figma: search, faction and rarity filters, a "Deck full" banner.
          Adding by drag and drop (in the old design doc) is not done: buttons work with keyboard and screen readers.
          The search runs in the browser, on the cards already loaded. */}
      <section aria-labelledby={collectionId}>
        <h2 id={collectionId}>Add from collection</h2>
        <label>
          Search cards{' '}
          <input type="search" value={search} placeholder="Search by name…" onChange={(event) => setSearch(event.target.value)} />
        </label>{' '}
        <label>
          Faction{' '}
          <select value={factionFilter} onChange={(event) => setFactionFilter(event.target.value)}>
            <option value="">All factions</option>
            {gameData.factions.map((faction) => (
              <option key={faction.id} value={faction.id}>
                {faction.name}
              </option>
            ))}
          </select>
        </label>{' '}
        <label>
          Rarity{' '}
          <select value={rarityFilter} onChange={(event) => setRarityFilter(event.target.value)}>
            <option value="">All rarities</option>
            {gameData.rarities.map((rarity) => (
              <option key={rarity.id} value={rarity.id}>
                {rarity.name}
              </option>
            ))}
          </select>
        </label>

        {/* STYLE: "Deck full" banner from the Figma. */}
        {deckFull && <p>Deck full. Remove a card to add another.</p>}

        {visibleOwned.length === 0 && <p>No cards match these filters.</p>}
        <ul>
          {visibleOwned.map((item) => {
            const copies = quantities[item.card.id] ?? 0
            // A deck cannot hold more copies than the Summoner owns, nor more than the rarity allows.
            const maxCopies = Math.min(item.quantity, item.card.rarity.maxCopiesPerDeck)
            return (
              <li key={item.card.id}>
                {/* CARD: the PM's card component goes here. Until then, a plain text summary. */}
                {item.card.name} · {item.card.faction.name} · {item.card.rarity.name} · ATK {item.card.attack} / DEF {item.card.defense} · owned ×{item.quantity} · in deck {copies} / {maxCopies}{' '}
                <button type="button" disabled={!canAdd(item.card, copies, maxCopies)} onClick={() => setCopies(item.card.id, copies + 1)}>
                  Add<span className="visually-hidden"> {item.card.name}</span>
                </button>
              </li>
            )
          })}
        </ul>
        {/* NOTE: all playable cards are loaded at once (up to 100 per request, several requests if needed).
            For very large collections the PM may want a paginated list. */}
      </section>

      {/* STYLE: save button. A deck that is not valid can be saved, but it cannot be played.
          NOTE: unsaved changes are lost when leaving the page. A warning (React Router useBlocker) is still to do.
          On mobile the page is long: a fixed bar with "30 / 30 · Save" is the plan, up to the PM. */}
      <button type="submit" disabled={save.pending}>
        {save.pending ? 'Saving…' : 'Save deck'}
      </button>
      {save.errorMessage && <ErrorBox message={save.errorMessage} />}
    </form>
  )
}
