import { useId, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { cardsService, type Card } from '@/shared/api/cards'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Drawer } from '@/shared/components/Drawer'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { LoadingStatus } from '@/shared/components/Loading'
import { Panel } from '@/shared/components/Panel'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { collectionService } from '../api/collection'
import { tradesService } from '../api/trades'
import { catalogOrder } from '../cardSort'
import { ApiErrorBox } from '../components/ApiErrorBox'
import { BottomBar } from '../components/BottomBar'
import { TradeCardRows, TradeFilters, type TradeFilterValues, type TradeRow } from '../components/ShipTradeCards'
import { SummonerName } from '../components/SummonerName'
import { UnsavedChangesModal } from '../components/UnsavedChangesModal'
import { useUnsavedChanges } from '../hooks/useUnsavedChanges'
import { paths } from '../routes/paths'
import styles from './ShipTradeNewPage.module.css'

/**
 * Everything the trade needs, loaded once the Summoner is found: the cards they can trade (an unknown name gives PLAYER_NOT_FOUND),
 * the game rules (rarities and factions for the filters) and every owned card (the tradable ones can be offered, all of them tell which cards the player does not own).
 */
async function loadTradeData(username: string) {
  const [cards, gameData, owned] = await Promise.all([tradesService.listRecipientCards(username), cardsService.getGameData(), collectionService.listAll()])
  return { username, cards, gameData, owned }
}

/** Cards chosen on one side: card id -> the card, the copies its owner has and the copies chosen. */
type Picked = Record<number, TradeRow>

/** Propose a trade to another Summoner: the Summoner name, the cards on both sides, the summary and Send. Route /ship/trades/new, ?to= fills in the name. */
export function ShipTradeNewPage() {
  const navigate = useNavigate()
  const { user } = useCurrentUser()
  const [searchParams] = useSearchParams()
  const drawerId = useId()
  const [name, setName] = useState(searchParams.get('to') ?? '')
  const [selfError, setSelfError] = useState<string>()
  const [recipient, setRecipient] = useState<Awaited<ReturnType<typeof loadTradeData>>>()
  const [filters, setFilters] = useState<TradeFilterValues>({ rarityId: '', factionId: '' })
  const [notOwnedOnly, setNotOwnedOnly] = useState(false)
  const [theyLackOnly, setTheyLackOnly] = useState(false)
  const [offered, setOffered] = useState<Picked>({})
  const [requested, setRequested] = useState<Picked>({})

  const offeredRows = Object.values(offered)
  const requestedRows = Object.values(requested)
  const offeredCount = offeredRows.reduce((sum, row) => sum + row.copies, 0)
  const requestedCount = requestedRows.reduce((sum, row) => sum + row.copies, 0)
  const leave = useUnsavedChanges(offeredCount + requestedCount > 0)

  // Nothing is loaded before the Summoner is chosen. An unknown name gives PLAYER_NOT_FOUND, shown under the field
  const find = useApiAction(async (username: string) => setRecipient(await loadTradeData(username)))

  function submitName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const username = name.trim()
    // The backend refuses a trade with oneself (TRADE_WITH_SELF): say it before asking
    setSelfError(username.toLowerCase() === user.username.toLowerCase() ? 'You cannot trade with yourself.' : undefined)
    if (username.toLowerCase() !== user.username.toLowerCase()) void find.run(username)
  }

  // Another Summoner owns other cards: what was asked of the previous one is dropped
  function changeRecipient() {
    setRecipient(undefined)
    setRequested({})
  }

  const send = useApiAction(async () => {
    if (!recipient) return
    const toQuantities = (rows: TradeRow[]) => rows.map((row) => ({ cardId: row.card.id, quantity: row.copies }))
    const trade = await tradesService.propose({ recipientUsername: recipient.username, offeredCards: toQuantities(offeredRows), requestedCards: toQuantities(requestedRows) })
    leave.markSaved()
    await navigate(paths.trade(trade.id))
  })

  const setCopies = (setSide: typeof setOffered) => (row: TradeRow, copies: number) =>
    setSide((previous) => {
      const next = { ...previous }
      if (copies <= 0) delete next[row.card.id]
      else next[row.card.id] = { card: row.card, owned: row.owned, copies }
      return next
    })
  const setOffer = setCopies(setOffered)
  const setRequest = setCopies(setRequested)

  // Both lists in the catalog order, filtered by the same rarity and faction. Only tradable cards can be offered (the Summoner's list has no others)
  // Each switch hides the cards the other side already owns: the Summoner's list holds all their tradable cards
  const owned = recipient?.owned ?? []
  const ownedIds = new Set(owned.map((item) => item.card.id))
  const theirIds = new Set((recipient?.cards ?? []).map((item) => item.card.id))
  const matches = ({ card }: { card: Card }) => (filters.rarityId === '' || String(card.rarity.id) === filters.rarityId) && (filters.factionId === '' || String(card.faction.id) === filters.factionId)
  const offerRows: TradeRow[] = owned
    .filter((item) => item.card.rarity.tradeable && matches(item) && !(theyLackOnly && theirIds.has(item.card.id)))
    .sort(catalogOrder)
    .map(({ card, quantity }) => ({ card, owned: quantity, copies: offered[card.id]?.copies ?? 0, otherSide: card.id in requested }))
  const requestRows: TradeRow[] = (recipient?.cards ?? [])
    .filter((item) => matches(item) && !(notOwnedOnly && ownedIds.has(item.card.id)))
    .sort(catalogOrder)
    .map(({ card, quantity }) => ({ card, owned: quantity, copies: requested[card.id]?.copies ?? 0, otherSide: card.id in offered }))

  const nothing = offeredCount + requestedCount === 0
  // "Send trade" by the summary; "Send" in the bar, where the screen is narrow ("trade" stays for screen readers)
  const sendButton = (short = false) => (
    <Button variant="primary" tone="ship" disabled={nothing || send.pending} pending={send.pending} onClick={() => void send.run()}>
      {send.pending ? (
        'Sending…'
      ) : short ? (
        <>
          Send<span className="visually-hidden"> trade</span>
        </>
      ) : (
        'Send trade'
      )}
    </Button>
  )
  const summary = (
    <div className="column gap-m">
      {send.errorMessage && <ApiErrorBox code={send.errorCode} message={send.errorMessage} />}
      <SummarySide title="You offer" rows={offeredRows} onChange={setOffer} />
      <SummarySide title="You ask for" rows={requestedRows} onChange={setRequest} />
    </div>
  )

  return (
    <div className={`column gap-m ${styles.page}`}>
      {recipient ? (
        <div className={styles.recipient}>
          <div className={styles.with}>
            <span>Trade with</span>
            <SummonerName username={recipient.username} />
          </div>
          <Button tone="ship" onClick={changeRecipient}>
            Change Summoner
          </Button>
        </div>
      ) : (
        <form className={styles.find} onSubmit={submitName} noValidate>
          <Field
            label="Summoner name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            autoCapitalize="none"
            error={selfError ?? (find.errorCode === 'PLAYER_NOT_FOUND' ? find.errorMessage : undefined)}
          />
          <Button type="submit" tone="ship" disabled={name.trim() === '' || find.pending} pending={find.pending}>
            {find.pending ? 'Finding…' : 'Find'}
          </Button>
        </form>
      )}
      {find.pending && <LoadingStatus label="Loading the cards…" />}
      {find.errorMessage && find.errorCode !== 'PLAYER_NOT_FOUND' && <ErrorBox message={find.errorMessage} />}

      {recipient && (
        <>
          <div className={styles.layout}>
            <div className="column gap-s">
              <TradeFilters values={filters} onChange={setFilters} factions={recipient.gameData.factions} rarities={recipient.gameData.rarities} />
              <details className={styles.section} open>
                <summary>
                  <span className={styles.summaryLabel}>
                    You offer
                    <Badge count={offeredCount} label="cards chosen" />
                  </span>
                </summary>
                <div className={styles.sectionBody}>
                  <label className={styles.switch}>
                    <input
                      type="checkbox"
                      // No aria-checked: the browser exposes the checked state of the native checkbox (ARIA in HTML)
                      // oxlint-disable-next-line jsx-a11y/role-has-required-aria-props
                      role="switch"
                      checked={theyLackOnly}
                      onChange={(event) => setTheyLackOnly(event.target.checked)}
                    />
                    Only cards they don't own
                  </label>
                  {offerRows.length === 0 ? <p className={styles.muted}>No cards of yours match these filters.</p> : <TradeCardRows rows={offerRows} onChange={setOffer} />}
                </div>
              </details>
              <details className={styles.section} open>
                <summary>
                  <span className={styles.summaryLabel}>
                    You ask for
                    <Badge count={requestedCount} label="cards chosen" />
                  </span>
                </summary>
                <div className={styles.sectionBody}>
                  <label className={styles.switch}>
                    <input
                      type="checkbox"
                      // No aria-checked: the browser exposes the checked state of the native checkbox (ARIA in HTML)
                      // oxlint-disable-next-line jsx-a11y/role-has-required-aria-props
                      role="switch"
                      checked={notOwnedOnly}
                      onChange={(event) => setNotOwnedOnly(event.target.checked)}
                    />
                    Only cards I don't own
                  </label>
                  {requestRows.length === 0 ? (
                    <p className={`wrap-anywhere ${styles.muted}`}>No cards of {recipient.username} match these filters.</p>
                  ) : (
                    <TradeCardRows rows={requestRows} onChange={setRequest} />
                  )}
                </div>
              </details>
            </div>
            <aside className={styles.side} aria-label="Your trade">
              {sendButton()}
              <Panel tone="ship" className={styles.panel}>
                {summary}
              </Panel>
            </aside>
          </div>

          <BottomBar tone="ship" className={styles.bar}>
            <p className={styles.barStatus}>
              Offer {offeredCount} · Ask for {requestedCount}
            </p>
            {/* The two buttons wrap together, so one does not go alone to the next line */}
            <div className={`row gap-xs ${styles.barActions}`}>
              <Button tone="ship" popoverTarget={drawerId}>
                View<span className="visually-hidden"> trade</span>
              </Button>
              {sendButton(true)}
            </div>
          </BottomBar>
          {/* Send at the top of the drawer, in place of its title */}
          <Drawer id={drawerId} title="Your trade" side="right" header={sendButton()} className={styles.drawer}>
            {summary}
          </Drawer>
        </>
      )}

      <UnsavedChangesModal blocker={leave.blocker} />
    </div>
  )
}

/** The chosen cards of one side, with − + to change them. A side can stay empty: the trade is then a gift. */
function SummarySide({ title, rows, onChange }: { title: string; rows: TradeRow[]; onChange: (row: TradeRow, copies: number) => void }) {
  const titleId = useId()
  return (
    <section className="column gap-2xs" aria-labelledby={titleId}>
      <h3 id={titleId} className={styles.summaryTitle}>
        {title}
      </h3>
      {rows.length === 0 ? <p className={styles.muted}>Nothing</p> : <TradeCardRows rows={rows} labelledBy={titleId} onChange={onChange} highlight={false} />}
    </section>
  )
}
