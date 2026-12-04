import { CurrencyEthIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { PageResponse } from '@/shared/api/queries'
import { Skeleton, SkeletonBlock, VoidSpinner } from '@/shared/components/Loading'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { formatDateTime } from '@/shared/dates'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { shopService } from '../api/shop'
import { LinkTabs } from '../components/LinkTabs'
import { useUrlParams } from '../hooks/useUrlParams'
import { guaranteeLabel, shardReasonLabel } from '../labels'
import { paths } from '../routes/paths'
import styles from './ShopHistoryPage.module.css'

const PAGE_SIZE = 20

/**
 * "Load more" for a list: the next pages are appended to the first one (loaded with the page).
 * A row already shown is skipped: new rows at the top shift the pages, so a page can repeat the last rows of the one before.
 */
function useMorePages<T extends { id: number }>(first: PageResponse<T> | undefined, loadPage: (page: number) => Promise<PageResponse<T>>) {
  const [pages, setPages] = useState<PageResponse<T>[]>([])
  const more = useApiAction(async (page: number) => {
    const next = await loadPage(page)
    setPages((previous) => [...previous, next])
  })
  const items: T[] = []
  const seen = new Set<number>()
  for (const item of [first, ...pages].flatMap((page) => page?.items ?? [])) {
    if (seen.has(item.id)) continue
    seen.add(item.id)
    items.push(item)
  }
  const last = pages.at(-1) ?? first
  const hasMore = last !== undefined && last.page + 1 < last.totalPages
  return { items, hasMore, loading: more.pending, errorMessage: more.errorMessage, loadMore: () => last && void more.run(last.page + 1) }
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

/** The "Load more" button of a list, while it has more pages, and the error of the last attempt. */
function MoreButton({ list }: { list: { hasMore: boolean; loading: boolean; errorMessage?: string; loadMore: () => void } }) {
  if (!list.hasMore && !list.errorMessage) return null
  return (
    <div className="column gap-2xs">
      {list.errorMessage && <ErrorBox message={list.errorMessage} />}
      {list.hasMore && (
        <button type="button" className={styles.more} disabled={list.loading} onClick={list.loadMore}>
          {list.loading ? (
            <>
              <VoidSpinner /> Loading…
            </>
          ) : (
            'Load more'
          )}
        </button>
      )}
    </div>
  )
}

/** First page of each list. Declared outside the components so the functions stay stable between renders. */
const loadOpenings = (signal: AbortSignal) => shopService.listOpenings({ size: PAGE_SIZE }, signal)
const loadTransactions = (signal: AbortSignal) => shopService.listShardTransactions({ size: PAGE_SIZE }, signal)

/**
 * Purchase history screen: past pack openings and Shard transactions, newest first, one list per tab (?tab=shards for the transactions).
 * A purchase opens the pack at once, so every opening is also a purchase.
 */
export function ShopHistoryPage() {
  const [params] = useUrlParams()
  const shards = params.get('tab') === 'shards'

  return (
    <div className={`column gap-m ${styles.page}`}>
      <LinkTabs
        label="History sections"
        tone="shop"
        tabs={[
          { label: 'Opened packs', to: { search: '' }, current: !shards },
          { label: 'Shard transactions', to: { search: '?tab=shards' }, current: shards },
        ]}
      />

      {shards ? <TransactionList /> : <OpeningList />}

      <p className={styles.note}>Your 30-card starter deck was granted at registration. It is not a purchased starter pack.</p>
    </div>
  )
}

/** Opened packs tab: each opening with its pack, cards, guarantee and Shards spent. */
function OpeningList() {
  const { status, data, errorMessage, reload } = useApiQuery(loadOpenings)
  const { user } = useCurrentUser()
  const openings = useMorePages(data, (page) => shopService.listOpenings({ page, size: PAGE_SIZE }))

  return (
    <Skeleton className="column gap-s" loading={status === 'loading'} label="Loading pack openings…" fallback={<HistoryRowsSkeleton opening={true} />}>
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
      {data && (
        <>
          {openings.items.length === 0 ? (
            <p className={styles.empty}>No packs opened yet.</p>
          ) : (
            <ul className={styles.rows}>
              {openings.items.map((opening) => (
                <li key={opening.id} className={styles.row}>
                  <div className={styles.text}>
                    <Link to={paths.shopOpening(opening.id)} className={styles.name}>
                      {opening.pack.name}
                    </Link>
                    <span className={styles.muted}>
                      {opening.totalCards} cards{opening.guarantee && ` · Guaranteed ${guaranteeLabel(opening.guarantee)}`}
                    </span>
                    <time className={styles.date} dateTime={opening.createdAt}>
                      {formatDateTime(opening.createdAt, user?.timezone)}
                    </time>
                  </div>
                  <Amount value={-opening.shardsSpent} />
                </li>
              ))}
            </ul>
          )}
          <MoreButton list={openings} />
        </>
      )}
    </Skeleton>
  )
}

/** Shard transactions tab: each change of the balance with its reason, and the pack it paid for. */
function TransactionList() {
  const { status, data, errorMessage, reload } = useApiQuery(loadTransactions)
  const { user } = useCurrentUser()
  const transactions = useMorePages(data, (page) => shopService.listShardTransactions({ page, size: PAGE_SIZE }))

  return (
    <Skeleton className="column gap-s" loading={status === 'loading'} label="Loading Shard transactions…" fallback={<HistoryRowsSkeleton opening={false} />}>
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
      {data && (
        <>
          {transactions.items.length === 0 ? (
            <p className={styles.empty}>No transactions yet.</p>
          ) : (
            <ul className={styles.rows}>
              {transactions.items.map((transaction) => (
                <li key={transaction.id} className={styles.row}>
                  <div className={styles.text}>
                    <span className={styles.name}>{shardReasonLabel(transaction.reason)}</span>
                    <time className={styles.date} dateTime={transaction.createdAt}>
                      {formatDateTime(transaction.createdAt, user?.timezone)}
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
          <MoreButton list={transactions} />
        </>
      )}
    </Skeleton>
  )
}

function HistoryRowsSkeleton({ opening }: { opening: boolean }) {
  return (
    <ul className={styles.rows}>
      {Array.from({ length: 3 }, (_, index) => (
        <li className={styles.row} key={index}>
          <div className={styles.text}>
            <SkeletonBlock shape="heading" width="55%" />
            {opening && <SkeletonBlock width="35%" />}
            <SkeletonBlock width="45%" />
          </div>
          <SkeletonBlock width="3.5rem" />
        </li>
      ))}
    </ul>
  )
}
