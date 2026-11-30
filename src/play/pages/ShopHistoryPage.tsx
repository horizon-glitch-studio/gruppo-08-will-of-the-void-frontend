import { CurrencyEthIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { formatDateTime } from '@/shared/dates'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { shopService } from '../api/shop'
import { guaranteeLabel, shardReasonLabel } from '../labels'
import { paths } from '../routes/paths'
import styles from './ShopHistoryPage.module.css'

const PAGE_SIZE = 20

/** Loads both lists at once. Declared outside the component so the function stays stable between renders. */
async function load(signal: AbortSignal) {
  const [openings, transactions] = await Promise.all([shopService.listOpenings({ size: PAGE_SIZE }, signal), shopService.listShardTransactions({ size: PAGE_SIZE }, signal)])
  return { openings, transactions }
}

/** Shards moved, with the sign and the word: it never relies on color or on the sign alone. Zero (a free pack) has neither. */
function Amount({ value }: { value: number }) {
  return (
    <span className={styles.amount}>
      {value !== 0 && <span className="visually-hidden">{value > 0 ? 'Earned' : 'Spent'} </span>}
      {value > 0 ? '+' : value < 0 ? '−' : ''}
      {Math.abs(value).toLocaleString('en-US')}
      <CurrencyEthIcon size={18} weight="bold" aria-hidden="true" />
      <span className="visually-hidden"> Shards</span>
    </span>
  )
}

/** Purchase history screen: past pack openings and Shard transactions, newest first. A purchase opens the pack at once, so every opening is also a purchase. */
export function ShopHistoryPage() {
  const { status, data, errorMessage, reload } = useApiQuery(load)
  const { user } = useCurrentUser()
  const timeZone = user?.timezone

  return (
    <div className={`column gap-m ${styles.page}`}>
      {status === 'loading' && <output>Loading…</output>}
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}

      {status === 'success' && (
        <>
          {/* NOTE: only the first page (20 items) of each list is loaded. The response has totalPages: a "Load more" can be added */}
          <div className={styles.sections}>
            <section className="column gap-s" aria-labelledby="history-openings">
              <h2 id="history-openings" className={styles.title}>
                Opened packs
              </h2>
              {data.openings.items.length === 0 ? (
                <p className={styles.empty}>No packs opened yet.</p>
              ) : (
                <ul className={styles.rows}>
                  {data.openings.items.map((opening) => (
                    <li key={opening.id} className={styles.row}>
                      <div className={styles.text}>
                        <Link to={paths.shopOpening(opening.id)} className={styles.name}>
                          {opening.pack.name}
                        </Link>
                        <span className={styles.muted}>
                          {opening.totalCards} cards{opening.guarantee && ` · Guaranteed ${guaranteeLabel(opening.guarantee)}`}
                        </span>
                        <time className={styles.date} dateTime={opening.createdAt}>
                          {formatDateTime(opening.createdAt, timeZone)}
                        </time>
                      </div>
                      <Amount value={-opening.shardsSpent} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="column gap-s" aria-labelledby="history-shards">
              <h2 id="history-shards" className={styles.title}>
                Shard transactions
              </h2>
              {data.transactions.items.length === 0 ? (
                <p className={styles.empty}>No transactions yet.</p>
              ) : (
                <ul className={styles.rows}>
                  {data.transactions.items.map((transaction) => (
                    <li key={transaction.id} className={styles.row}>
                      <div className={styles.text}>
                        <span className={styles.name}>{shardReasonLabel(transaction.reason)}</span>
                        <time className={styles.date} dateTime={transaction.createdAt}>
                          {formatDateTime(transaction.createdAt, timeZone)}
                        </time>
                        {transaction.packOpeningId !== null && (
                          <Link to={paths.shopOpening(transaction.packOpeningId)} className={styles.link}>
                            View the pack
                          </Link>
                        )}
                      </div>
                      <Amount value={transaction.amount} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <p className={styles.note}>Your 30-card starter deck was granted at registration. It is not a purchased starter pack.</p>
        </>
      )}
    </div>
  )
}
