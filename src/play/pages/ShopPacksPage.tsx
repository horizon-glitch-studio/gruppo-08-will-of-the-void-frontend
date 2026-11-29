import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { formatDate } from '@/shared/dates'
import { shopService } from '../api/shop'
import { paths } from '../routes/paths'

/** Readable names of the pack guarantees. Unknown values from the API are shown as they are. */
const GUARANTEE_NAMES: Record<string, string> = {
  CHAMPION: 'Champion or higher',
  ELECT: 'Elect',
  WANDERER: 'Wanderer',
}

/** Probability as a percentage. The API sends a percentage: 70 = 70%. */
function formatOdds(probability: number) {
  return `${Number(probability.toFixed(1))}%`
}

/** Packs on sale. Buying a pack opens it at once and shows the result. */
export function ShopPacksPage() {
  const navigate = useNavigate()
  const { status, data, errorMessage, reload } = useApiQuery(shopService.listPacks)
  const { user, reload: reloadUser } = useCurrentUser()
  const balance = user?.shardBalance

  // The pack the Summoner is about to buy (waiting for the second click) and the pack of the last purchase attempt.
  const [confirmingId, setConfirmingId] = useState<number>()
  const [buyingId, setBuyingId] = useState<number>()

  // Buy and open in one step: the API has no "owned packs" yet, so after the purchase
  // we refresh the Shards balance in the top bar and go straight to the opening screen (/shop/openings/:id).
  const buy = useApiAction(async (packId: number) => {
    const opening = await shopService.openPack(packId)
    await reloadUser()
    await navigate(paths.shopOpening(opening.id))
  })

  return (
    <section>
      {/* STYLE: loading state. */}
      {status === 'loading' && <output>Loading…</output>}

      {/* STYLE: error state with a "Try again" button (shared ErrorBox component). */}
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}

      {/* STYLE: layout of the pack list. For now each pack is a plain <article>.
          The PM decides if it becomes a reusable card component. */}
      {status === 'success' &&
        data.map((pack) => {
          const ended = pack.availableUntil !== null && new Date(pack.availableUntil) < new Date()
          // Shards missing to buy this pack. Only known when the balance has loaded.
          const missing = balance !== undefined ? pack.shardCost - balance : 0

          return (
            <article key={pack.id}>
              <h2>{pack.name}</h2>

              {/* STYLE: price line. In the Figma it reads "5 cards · 300 Shards". */}
              <p>
                {pack.slots.length} cards · {pack.shardCost} Shards
              </p>

              {/* Event pack only: end date and Wanderer cards. Not in the Figma, remove if not wanted. */}
              {pack.availableUntil && (
                <p>
                  {ended ? 'Ended on' : 'Available until'} {formatDate(pack.availableUntil, user.timezone)}
                </p>
              )}
              {pack.eventCards.length > 0 && <p>Wanderers: {pack.eventCards.map((card) => card.name).join(', ')}</p>}

              {/* STYLE: buy area. Three states: not available, not enough Shards, or ready to buy.
                  Buying asks for a second click, because one tap spends Shards and cannot be undone.
                  NOTE: the confirmation is inline. The shared Modal component can replace it if the PM prefers a dialog:
                  only this block changes. */}
              {!pack.available ? (
                <p>{ended ? 'This event has ended.' : 'Not available.'}</p>
              ) : missing > 0 ? (
                <p>You need {missing} more Shards to buy this pack.</p>
              ) : confirmingId === pack.id ? (
                <>
                  <p>
                    Spend {pack.shardCost} Shards on this pack?
                    {balance !== undefined && ` You will have ${balance - pack.shardCost} Shards left.`}
                  </p>
                  <button
                    type="button"
                    disabled={buy.pending}
                    onClick={() => {
                      setBuyingId(pack.id)
                      void buy.run(pack.id)
                    }}
                  >
                    {buy.pending && buyingId === pack.id ? 'Opening…' : `Confirm · ${pack.shardCost} Shards`}
                  </button>{' '}
                  <button type="button" disabled={buy.pending} onClick={() => setConfirmingId(undefined)}>
                    Cancel
                  </button>
                </>
              ) : (
                <button type="button" disabled={buy.pending} onClick={() => setConfirmingId(pack.id)}>
                  Buy · {pack.shardCost} Shards
                </button>
              )}

              {/* STYLE: error of the purchase, next to the pack it belongs to.
                  TODO: the "The Void asks for 300 Shards" screen from the Figma needs the INSUFFICIENT_SHARDS error code.
                  The balance check above already stops most cases before the request. */}
              {buy.errorMessage && buyingId === pack.id && <ErrorBox message={buy.errorMessage} />}

              {/* STYLE: drop rates are a collapsible block for now. In the Figma they are a separate screen
                  ("Standard drop rates" / "Event drop rates"): if the PM prefers a panel or a page, only this block moves. */}
              <details>
                <summary>Drop rates</summary>
                <dl>
                  {pack.slots.map((slot) => (
                    <div key={slot.position}>
                      <dt>Slot {slot.position}</dt>
                      <dd>{slot.odds.map((odds) => `${odds.rarityName} ${formatOdds(odds.probability)}`).join(' · ')}</dd>
                    </div>
                  ))}
                </dl>
              </details>

              {/* Same as above: the Figma has a separate "Pack guarantees" screen. */}
              {pack.guarantees.length > 0 && (
                <details>
                  <summary>Guarantees</summary>
                  <ul>
                    {pack.guarantees.map((guarantee) => (
                      <li key={guarantee.type}>
                        {GUARANTEE_NAMES[guarantee.type] ?? guarantee.type} at least every {guarantee.everyPacks} packs
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </article>
          )
        })}

      {/* NOTE: from the Figma, not here yet: "Owned packs" (needs a backend endpoint) and the guarantee counters
          ("Champion 4/10", no endpoint yet). The Shards balance in the top bar belongs to the platform layout. */}
    </section>
  )
}
