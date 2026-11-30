import { useCallback } from 'react'
import { PlusIcon } from '@phosphor-icons/react'
import { useSearchParams } from 'react-router'
import { ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { tradesService } from '../api/trades'
import { LinkTabs } from '../components/LinkTabs'
import { Pagination } from '../components/Pagination'
import { TradeItem, type TradeAction } from '../components/TradeItem'
import { tradeStatusLabel } from '../labels'
import { paths } from '../routes/paths'
import styles from './ShipTradesPage.module.css'

const PAGE_SIZE = 20
const STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'EXPIRED', 'FAILED'] as const

/** Reads a whole number from the URL. Returns undefined when it is missing or not valid. */
function toInt(value: string | null) {
  if (value === null || value === '') return undefined
  const number = Number(value)
  return Number.isInteger(number) && number >= 0 ? number : undefined
}

/** Trades screen: trades received and sent, with accept, reject and cancel for the pending ones. */
export function ShipTradesPage() {
  const [params, setParams] = useSearchParams()

  // The tab and the filters live in the URL (?direction=outgoing&status=PENDING&page=1), so a view can be linked and reloaded.
  const direction = params.get('direction') === 'outgoing' ? 'outgoing' : 'incoming'
  const status = STATUSES.find((item) => item === params.get('status'))
  const page = toInt(params.get('page'))

  /** Changes some URL parameters. A value of undefined removes the parameter. */
  function update(changes: Record<string, string | undefined>) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        for (const [key, value] of Object.entries(changes)) {
          if (value === undefined) next.delete(key)
          else next.set(key, value)
        }
        return next
      },
      { replace: true },
    )
  }

  const load = useCallback((signal: AbortSignal) => tradesService.list({ direction, status, page, size: PAGE_SIZE }, signal), [direction, status, page])
  const query = useApiQuery(load)

  // The list is reloaded after an error too: a failed trade is closed by the backend (TRADE_FAILED).
  const respond = useApiAction(async (tradeId: number, action: TradeAction) => {
    try {
      await tradesService.respond(tradeId, action)
    } finally {
      query.reload()
    }
  })

  return (
    <div className={`column gap-m ${styles.page}`}>
      <LinkTabs
        label="Trade direction"
        tone="ship"
        tabs={[
          { label: 'Received', to: { search: '' }, current: direction === 'incoming' },
          { label: 'Sent', to: { search: '?direction=outgoing' }, current: direction === 'outgoing' },
        ]}
      />

      <div className={styles.toolbar}>
        <Field as="select" label="Status" value={status ?? ''} onChange={(event) => update({ status: event.target.value || undefined, page: undefined })}>
          <option value="">All</option>
          {STATUSES.map((item) => (
            <option key={item} value={item}>
              {tradeStatusLabel(item)}
            </option>
          ))}
        </Field>
        <ButtonLink to={paths.tradeNew()} variant="primary" tone="ship" icon={<PlusIcon size={20} weight="bold" />}>
          New trade
        </ButtonLink>
      </div>

      {query.status === 'loading' && <output>Loading…</output>}
      {query.status === 'error' && <ErrorBox message={query.errorMessage} onRetry={query.reload} />}
      {query.status === 'success' && (
        <>
          {query.data.items.length === 0 && <p className={styles.empty}>{status ? 'No trades with this status.' : direction === 'incoming' ? 'No trades received.' : 'No trades sent.'}</p>}

          {respond.errorMessage && <ErrorBox message={respond.errorMessage} />}

          <ul className={styles.list}>
            {query.data.items.map((trade) => (
              <li key={trade.id}>
                <TradeItem trade={trade} onRespond={(action) => void respond.run(trade.id, action)} pending={respond.pending} />
              </li>
            ))}
          </ul>

          <Pagination page={query.data.page} totalPages={query.data.totalPages} tone="ship" onChange={(next) => update({ page: next === 0 ? undefined : String(next) })} />
        </>
      )}
    </div>
  )
}
