import { Link } from 'react-router'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { formatDateTime } from '@/shared/dates'
import type { Trade } from '../api/trades'
import { tradeStatusLabel } from '../labels'
import { paths } from '../routes/paths'

export type TradeAction = 'accept' | 'reject' | 'cancel'

interface TradeItemProps {
  trade: Trade
  /** Runs an answer. Left out where the trade is shown without actions. */
  onRespond?: (action: TradeAction) => void
  pending?: boolean
  /** Link to the trade screen, in the list. */
  linkToDetail?: boolean
}

/** Cards of one side of a trade, as text. A side can be empty (a gift). */
function describe(side: Trade['offeredCards']) {
  return side.length === 0 ? 'nothing' : side.map(({ card, quantity }) => `${quantity}× ${card.name}`).join(', ')
}

/**
 * One trade, from the point of view of the Summoner: the other player, the cards on each side, the status and its date,
 * and the answers while it is pending. Used by the trade list and by the trade screen.
 * In the API the offered cards always come from the proposer.
 */
export function TradeItem({ trade, onRespond, pending = false, linkToDetail = false }: TradeItemProps) {
  const { user } = useCurrentUser()
  const sent = trade.proposer.id === user.id
  const other = sent ? trade.recipient : trade.proposer
  const label = `${sent ? 'To' : 'From'} ${other.username}`
  const closed = trade.status !== 'PENDING' && trade.closedAt

  return (
    <>
      <p>
        {linkToDetail ? <Link to={paths.trade(trade.id)}>{label}</Link> : label}{' '}
        <Link to={paths.summoner(other.username)}>
          Profile<span className="visually-hidden"> of {other.username}</span>
        </Link>
      </p>
      <p>{tradeStatusLabel(trade.status)}</p>
      <p>
        {sent ? 'You offer' : 'They offer'}: {describe(trade.offeredCards)}
      </p>
      <p>
        {sent ? 'You ask' : 'They ask'}: {describe(trade.requestedCards)}
      </p>
      {/* Pending: when it expires. Closed: when it closed. */}
      <p>
        {closed ? `${tradeStatusLabel(trade.status)} on ` : 'Expires '}
        <time dateTime={closed || trade.expiresAt}>{formatDateTime(closed || trade.expiresAt, user.timezone)}</time>
      </p>
      {onRespond &&
        trade.status === 'PENDING' &&
        (sent ? (
          <button type="button" disabled={pending} onClick={() => onRespond('cancel')}>
            Cancel trade<span className="visually-hidden"> {label}</span>
          </button>
        ) : (
          <>
            <button type="button" disabled={pending} onClick={() => onRespond('accept')}>
              Accept<span className="visually-hidden"> trade {label}</span>
            </button>{' '}
            <button type="button" disabled={pending} onClick={() => onRespond('reject')}>
              Reject<span className="visually-hidden"> trade {label}</span>
            </button>
          </>
        ))}
    </>
  )
}
