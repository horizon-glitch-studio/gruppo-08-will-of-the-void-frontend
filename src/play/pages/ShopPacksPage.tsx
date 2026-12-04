import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/shared/components/Button'
import { Skeleton, SkeletonBlock, SkeletonPanel } from '@/shared/components/Loading'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Modal } from '@/shared/components/Modal'
import { Panel } from '@/shared/components/Panel'
import { RoundButton } from '@/shared/components/RoundButton'
import { formatDate } from '@/shared/dates'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { shopService, type OpeningState, type Pack } from '../api/shop'
import { areaImages } from '../content/areaImages'
import { paths } from '../routes/paths'
import styles from './ShopPacksPage.module.css'

/** Readable names of the pack guarantees. Unknown values from the API are shown as they are. */
const GUARANTEE_NAMES: Record<string, string> = {
  CHAMPION: 'Champion or higher',
  ELECT: 'Elect',
  WANDERER: 'Wanderer',
}

const shards = (amount: number) => `${amount.toLocaleString('en-US')} Shards`

/** Probability as a percentage. The API sends a percentage: 70 = 70%. */
function formatOdds(probability: number) {
  return `${Number(probability.toFixed(1))}%`
}

/** Drop rates per slot and guarantees of one pack. */
function PackOdds({ pack }: { pack: Pack }) {
  return (
    <div className="column gap-m">
      <table className={styles.odds}>
        <caption className="visually-hidden">Drop rates of {pack.name}</caption>
        <thead>
          <tr>
            <th scope="col">Slot</th>
            <th scope="col">Rarity</th>
            <th scope="col">Chance</th>
          </tr>
        </thead>
        <tbody>
          {pack.slots.flatMap((slot) =>
            slot.odds.map((odds, index) => (
              <tr key={`${slot.position}-${odds.rarityId}`} data-first={index === 0 || undefined}>
                {index === 0 && (
                  <th scope="row" rowSpan={slot.odds.length}>
                    {slot.position}
                  </th>
                )}
                <td>{odds.rarityName}</td>
                <td>{formatOdds(odds.probability)}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
      {pack.guarantees.length > 0 && (
        <div className="column gap-2xs">
          <h3 className={styles.oddsTitle}>Guarantees</h3>
          <ul className={styles.guarantees}>
            {pack.guarantees.map((guarantee) => (
              <li key={guarantee.type}>
                {GUARANTEE_NAMES[guarantee.type] ?? guarantee.type} at least every {guarantee.everyPacks} packs
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

/** Packs on sale. Buying a pack opens it at once and shows the result. */
export function ShopPacksPage() {
  const navigate = useNavigate()
  const { status, data, errorMessage, reload } = useApiQuery(shopService.listPacks)
  const { user, reload: reloadUser } = useCurrentUser()
  const balance = user?.shardBalance
  const [now] = useState(Date.now)

  // The pack waiting for confirmation, and the pack whose drop rates are open
  const [buying, setBuying] = useState<Pack>()
  const [info, setInfo] = useState<Pack>()
  // Pack of the last purchase attempt: its error shows only in its own dialog, not when another pack is opened next
  const [attempted, setAttempted] = useState<number>()

  // Buy and open in one step: the API has no "owned packs" yet, so after the purchase
  // we refresh the Shards balance in the top bar and go straight to the opening screen.
  const buy = useApiAction(async (pack: Pack) => {
    const opening = await shopService.openPack(pack.id)
    await reloadUser()
    const state: OpeningState = { openingId: opening.id, cards: opening.cards.map(({ card, isNew, expiresAt }) => ({ cardId: card.id, isNew, expiresAt })) }
    await navigate(paths.shopOpening(opening.id), { state })
  })

  return (
    <div className={`column gap-m ${styles.page}`}>
      <Skeleton loading={status === 'loading'} label="Loading packs…" fallback={<PackListSkeleton />}>
        {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}

        {status === 'success' && (
          <ul className={styles.list}>
            {data.map((pack) => {
              const ended = pack.availableUntil !== null && new Date(pack.availableUntil).getTime() < now
              // Shards missing to buy this pack. Only known when the balance has loaded.
              const missing = balance !== undefined ? pack.shardCost - balance : 0
              const image = areaImages['shop-packs']
              return (
                <li key={pack.id}>
                  <Panel as="article" tone="shop" className={styles.pack} aria-labelledby={`pack-${pack.id}`}>
                    <span className={styles.media}>
                      <img src={image.src} srcSet={image.srcSet} sizes="(min-width: 48rem) 24rem, 100vw" width={1024} height={1024} alt="" className={styles.image} />
                    </span>
                    <div className={styles.body}>
                      <div className={styles.head}>
                        <h2 id={`pack-${pack.id}`} className={styles.name}>
                          {pack.name}
                        </h2>
                        {pack.slots.length > 0 && (
                          <RoundButton className={styles.info} label={`Drop rates and guarantees of ${pack.name}`} onClick={() => setInfo(pack)}>
                            ?
                          </RoundButton>
                        )}
                      </div>
                      <p className={styles.price}>
                        {pack.slots.length} cards · <strong>{shards(pack.shardCost)}</strong>
                      </p>

                      {/* Event pack only: end date and its Wanderers */}
                      {pack.availableUntil && (
                        <p className={styles.muted}>
                          {ended ? 'Ended on' : 'Available until'} {formatDate(pack.availableUntil, user.timezone)}
                        </p>
                      )}
                      {pack.eventCards.length > 0 && <p className={styles.muted}>Wanderers: {pack.eventCards.map((card) => card.name).join(', ')}</p>}

                      {/* Three states: not available, not enough Shards, or ready to buy. Buying asks for confirmation: it spends Shards and cannot be undone */}
                      <div className={styles.buy}>
                        {!pack.available ? (
                          <p className={styles.muted}>{ended ? 'This event has ended.' : 'Not available.'}</p>
                        ) : missing > 0 ? (
                          <p className={styles.muted}>You need {shards(missing)} more to buy this pack.</p>
                        ) : (
                          <Button
                            tone="shop"
                            variant="primary"
                            disabled={buy.pending}
                            onClick={() => {
                              setAttempted(undefined)
                              setBuying(pack)
                            }}
                          >
                            Buy<span className="visually-hidden"> {pack.name}</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  </Panel>
                </li>
              )
            })}
          </ul>
        )}
      </Skeleton>

      <Modal open={buying !== undefined} onClose={() => !buy.pending && setBuying(undefined)} title={`Open ${buying?.name ?? 'pack'}?`}>
        {buying && (
          <div className="column gap-s">
            <p>
              Spend <strong>{shards(buying.shardCost)}</strong> on this pack.
              {balance !== undefined && ` You will have ${shards(balance - buying.shardCost)} left.`}
            </p>
            {buy.errorMessage && attempted === buying.id && <ErrorBox message={buy.errorMessage} />}
            <div className="row gap-s">
              <Button disabled={buy.pending} onClick={() => setBuying(undefined)}>
                Not now
              </Button>
              <Button
                tone="shop"
                variant="primary"
                disabled={buy.pending}
                pending={buy.pending}
                onClick={() => {
                  setAttempted(buying.id)
                  void buy.run(buying)
                }}
              >
                {buy.pending ? 'Opening…' : 'Buy and open'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={info !== undefined} onClose={() => setInfo(undefined)} title={info?.name ?? 'Drop rates'}>
        {info && <PackOdds pack={info} />}
      </Modal>
    </div>
  )
}

function PackListSkeleton() {
  return (
    <ul className={styles.list}>
      {Array.from({ length: 3 }, (_, index) => (
        <li key={index}>
          <SkeletonPanel className={styles.pack}>
            <span className={styles.media}>
              <SkeletonBlock className={styles.image} />
            </span>
            <div className={styles.body}>
              <SkeletonBlock shape="heading" width="65%" />
              <SkeletonBlock width="45%" />
              <div className={styles.buy}>
                <SkeletonBlock shape="button" width="9rem" />
              </div>
            </div>
          </SkeletonPanel>
        </li>
      ))}
    </ul>
  )
}
