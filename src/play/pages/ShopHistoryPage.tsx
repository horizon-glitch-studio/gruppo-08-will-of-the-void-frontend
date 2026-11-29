import { Link } from 'react-router'
import { formatDateTime } from '@/shared/dates'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { shopService } from '../api/shop'
import { guaranteeLabel, shardReasonLabel } from '../labels'
import { paths } from '../routes/paths'

const PAGE_SIZE = 20

/** Loads both lists at once. Declared outside the component so the function stays stable between renders. */
async function load(signal: AbortSignal) {
  const [openings, transactions] = await Promise.all([shopService.listOpenings({ size: PAGE_SIZE }, signal), shopService.listShardTransactions({ size: PAGE_SIZE }, signal)])
  return { openings, transactions }
}

/** Purchase history screen: past pack openings and Shard transactions, newest first. */
export function ShopHistoryPage() {
  const { status, data, errorMessage, reload } = useApiQuery(load)
  const { user } = useCurrentUser()
  const timeZone = user?.timezone

  return (
    <section>
      {/* NOTE: the Figma groups the history by pack type. Here there is one row per opening: grouping is possible
          on the frontend, to be decided with the PM. A purchase opens the pack at once, so every opening is also a purchase. */}
      {status === 'loading' && <output>Loading…</output>}
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}

      {status === 'success' && (
        <>
          {/* NOTE: only the first page (20 items) of each list is loaded. The response has `totalPages`:
              "Load more" can be added once the PM decides how it looks. */}
          <h2>Opened packs</h2>
          {data.openings.items.length === 0 ? (
            // STYLE: empty state. Wording is a placeholder, the Void's voice can be used here.
            <p>No packs opened yet.</p>
          ) : (
            // STYLE: list of openings. Each row links to the result of that opening.
            <ul>
              {data.openings.items.map((opening) => (
                <li key={opening.id}>
                  <Link to={paths.shopOpening(opening.id)}>{opening.pack.name}</Link>
                  <p>
                    {opening.totalCards} cards · {opening.shardsSpent} Shards spent
                  </p>
                  {opening.guarantee && <p>Guarantee used: {guaranteeLabel(opening.guarantee)}</p>}
                  <time dateTime={opening.createdAt}>{formatDateTime(opening.createdAt, timeZone)}</time>
                </li>
              ))}
            </ul>
          )}

          <h2>Shard transactions</h2>
          {data.transactions.items.length === 0 ? (
            <p>No transactions yet.</p>
          ) : (
            // STYLE: list of Shard movements. The sign is written in words too ("Earned" / "Spent"), so it does not rely on color.
            <ul>
              {data.transactions.items.map((transaction) => (
                <li key={transaction.id}>
                  <p>{shardReasonLabel(transaction.reason)}</p>
                  <p>{transaction.amount > 0 ? `Earned +${transaction.amount}` : `Spent ${Math.abs(transaction.amount)}`} Shards</p>
                  {transaction.packOpeningId !== null && <Link to={paths.shopOpening(transaction.packOpeningId)}>View the pack</Link>}
                  <time dateTime={transaction.createdAt}>{formatDateTime(transaction.createdAt, timeZone)}</time>
                </li>
              ))}
            </ul>
          )}

          {/* STYLE: note from the Figma, shown under the purchases. */}
          <p>Your 30-card starter deck was granted at registration. It is not a purchased starter pack.</p>
        </>
      )}
    </section>
  )
}
