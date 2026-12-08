import { ArrowsLeftRightIcon, CheckCircleIcon, ClockCountdownIcon, HourglassMediumIcon, ProhibitIcon, WarningCircleIcon, XCircleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { Button } from '@/shared/components/Button'
import { Modal } from '@/shared/components/Modal'
import { SkeletonBlock, SkeletonPanel, SkeletonText } from '@/shared/components/Loading'
import { Panel } from '@/shared/components/Panel'
import { CardFace } from '@/shared/components/card/CardFace'
import { formatDateTime } from '@/shared/dates'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import type { Trade, TradeStatus } from '../api/trades'
import { tradeStatusLabel } from '../labels'
import { paths } from '../routes/paths'
import { timeUntil } from '../timeLeft'
import { CardThumb } from './CardThumb'
import { SummonerName, SummonerNameSkeleton } from './SummonerName'
import styles from './ShipTradeItem.module.css'

export type TradeAction = 'accept' | 'reject' | 'cancel'

/** Icon of each status, always next to its label. */
const STATUS_ICONS: Record<TradeStatus, typeof HourglassMediumIcon> = {
  PENDING: HourglassMediumIcon,
  ACCEPTED: CheckCircleIcon,
  REJECTED: XCircleIcon,
  CANCELLED: ProhibitIcon,
  EXPIRED: ClockCountdownIcon,
  FAILED: WarningCircleIcon,
}

/** Width of a card on the trade screen: two per row on a phone; on wider screens a card grows up to 18rem before another fits beside it. */
const CARD_SIZES = '(min-width: 48rem) 18rem, calc(50vw - 1.5rem)'

interface ShipTradeItemProps {
  trade: Trade
  /** Runs an answer. Left out where the trade is shown without actions. */
  onRespond?: (action: TradeAction) => void
  pending?: boolean
  pendingAction?: TradeAction
  /** List: compact rows of cards and a link to the trade screen. Detail: whole cards. */
  variant?: 'list' | 'detail'
}

/** Cards of one side of a trade. A side can be empty (a gift). */
function TradeSide({ title, cards, variant }: { title: string; cards: Trade['offeredCards']; variant: 'list' | 'detail' }) {
  return (
    <div className={styles.side}>
      <h3 className={styles.sideTitle}>{title}</h3>
      {cards.length === 0 ? (
        <p className={styles.muted}>Nothing</p>
      ) : variant === 'detail' ? (
        <ul className={styles.cards}>
          {cards.map(({ card, quantity }) => (
            <li key={card.id}>
              <CardFace card={card} headingLevel={4} sizes={CARD_SIZES} />
              <p className={styles.quantity}>× {quantity}</p>
            </li>
          ))}
        </ul>
      ) : (
        <ul className={styles.rows}>
          {cards.map(({ card, quantity }) => (
            <li key={card.id} className={styles.row}>
              <CardThumb card={card} />
              <span className={styles.rowText}>
                <span className={styles.rowName}>{card.name}</span>
                <span className={styles.muted}>
                  {card.rarity.name} · {card.faction.name}
                </span>
              </span>
              <span className={styles.quantity}>× {quantity}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * One trade, from the point of view of the Summoner: the other player with the date, the status, the cards on each side,
 * and the answers while it is pending. Used by the trade list and by the trade screen.
 * In the API the offered cards always come from the proposer. Accepting and rejecting ask for confirmation: a trade cannot be undone.
 */
export function ShipTradeItem({ trade, onRespond, pending = false, pendingAction, variant = 'list' }: ShipTradeItemProps) {
  const { user } = useCurrentUser()
  // Answer to confirm in the dialog. Kept after closing, so the text does not change while the dialog fades out
  const [confirming, setConfirming] = useState(false)
  const [answer, setAnswer] = useState<'accept' | 'reject'>('accept')
  const [now] = useState(Date.now)
  const askConfirmation = (action: 'accept' | 'reject') => {
    setAnswer(action)
    setConfirming(true)
  }
  const sent = trade.proposer.id === user.id
  const other = sent ? trade.recipient : trade.proposer
  const label = `${sent ? 'To' : 'From'} ${other.username}`
  const closed = trade.status !== 'PENDING' && trade.closedAt
  const StatusIcon = STATUS_ICONS[trade.status] ?? WarningCircleIcon
  const headingId = `trade-${trade.id}`

  const sides = (look: 'list' | 'detail') => [
    <TradeSide key="offer" title={sent ? 'You offer' : 'They offer'} cards={trade.offeredCards} variant={look} />,
    <TradeSide key="ask" title={sent ? 'You ask' : 'They ask'} cards={trade.requestedCards} variant={look} />,
  ]
  const [offer, ask] = sides(variant)

  return (
    <Panel as="article" tone="ship" className={styles.trade} data-variant={variant} aria-labelledby={headingId}>
      <div className={styles.head}>
        {/* List: the name leads to the trade screen. Trade screen: to the profile of the other Summoner */}
        <SummonerName
          username={other.username}
          avatar={other.avatar}
          heading="h2"
          className={styles.summoner}
          to={variant === 'list' ? paths.trade(trade.id) : undefined}
          label={
            variant === 'list' ? (
              <span id={headingId}>{label}</span>
            ) : (
              <span id={headingId}>
                <span className="visually-hidden">{sent ? 'To' : 'From'} </span>
                {other.username}
              </span>
            )
          }
          detail={
            /* Pending: how long until it expires, the exact time on hover. Closed: when it closed */
            closed ? (
              <>
                {tradeStatusLabel(trade.status)} on <time dateTime={closed}>{formatDateTime(closed, user.timezone)}</time>
              </>
            ) : (
              <>
                Expires{' '}
                <time dateTime={trade.expiresAt} title={formatDateTime(trade.expiresAt, user.timezone)}>
                  {timeUntil(trade.expiresAt, now)}
                </time>
              </>
            )
          }
        />
        <p className={styles.status} data-status={trade.status}>
          <StatusIcon size={20} weight="bold" aria-hidden="true" />
          {tradeStatusLabel(trade.status)}
        </p>
      </div>

      <div className={styles.sides}>
        {offer}
        <ArrowsLeftRightIcon className={styles.arrows} size={24} weight="bold" aria-hidden="true" />
        {ask}
      </div>

      {onRespond && trade.status === 'PENDING' && (
        <div className={styles.actions}>
          {sent ? (
            <Button tone="danger" disabled={pending} pending={pendingAction === 'cancel'} onClick={() => onRespond('cancel')}>
              {pendingAction === 'cancel' ? 'Cancelling…' : 'Cancel trade'}
              <span className="visually-hidden"> {label}</span>
            </Button>
          ) : (
            <>
              <Button tone="ship" variant="primary" disabled={pending} pending={pendingAction === 'accept'} onClick={() => askConfirmation('accept')}>
                {pendingAction === 'accept' ? 'Accepting…' : 'Accept'}
                <span className="visually-hidden"> trade {label}</span>
              </Button>
              <Button tone="ship" disabled={pending} pending={pendingAction === 'reject'} onClick={() => askConfirmation('reject')}>
                {pendingAction === 'reject' ? 'Rejecting…' : 'Reject'}
                <span className="visually-hidden"> trade {label}</span>
              </Button>
            </>
          )}
        </div>
      )}

      {onRespond && !sent && (
        <Modal open={confirming} onClose={() => setConfirming(false)} title={answer === 'reject' ? 'Reject this trade?' : 'Accept this trade?'}>
          <div className="column gap-s">
            <p className="wrap-anywhere">
              {answer === 'reject'
                ? `The trade from ${other.username} closes and no cards move. A trade cannot be undone.`
                : `The cards move between your Ship and the Ship of ${other.username}. A trade cannot be undone.`}
            </p>
            {/* Compact rows in the dialog, also on the trade screen */}
            <div className={styles.confirmSides}>{sides('list')}</div>
            <div className="row gap-s">
              <Button onClick={() => setConfirming(false)}>Not now</Button>
              <Button
                tone={answer === 'reject' ? 'danger' : 'ship'}
                variant="primary"
                disabled={pending}
                onClick={() => {
                  setConfirming(false)
                  onRespond(answer)
                }}
              >
                {answer === 'reject' ? 'Reject trade' : 'Accept trade'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </Panel>
  )
}

/** Placeholder of a trade, in the real elements: the arrows are drawn, the Summoner and the texts that depend on the trade are placeholders. detail: the trade screen, with cards. */
export function TradeSkeleton({ detail = false }: { detail?: boolean }) {
  return (
    <SkeletonPanel className={styles.trade}>
      <div className={styles.head}>
        <SummonerNameSkeleton heading="h2" className={styles.summoner} />
        <SkeletonText className={styles.status} width="6rem" />
      </div>
      <div className={styles.sides}>
        <TradeSideSkeleton detail={detail} />
        <ArrowsLeftRightIcon className={styles.arrows} size={24} weight="bold" aria-hidden="true" />
        <TradeSideSkeleton detail={detail} />
      </div>
    </SkeletonPanel>
  )
}

function TradeSideSkeleton({ detail }: { detail: boolean }) {
  return (
    <div className={styles.side}>
      <SkeletonText as="h3" className={styles.sideTitle} width="5rem" />
      {detail ? (
        <ul className={styles.cards}>
          <li>
            <SkeletonBlock shape="card" />
          </li>
        </ul>
      ) : (
        <ul className={styles.rows}>
          <li className={styles.row}>
            <SkeletonBlock shape="image" />
            <span className={styles.rowText}>
              <SkeletonBlock width="70%" />
              <SkeletonBlock width="50%" />
            </span>
          </li>
        </ul>
      )}
    </div>
  )
}
