import { ChecksIcon, TrashIcon } from '@phosphor-icons/react'
import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { IconButton } from '@/shared/components/IconButton'
import { LoadingStatus } from '@/shared/components/Loading'
import { formatDateTime } from '@/shared/dates'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { notificationsService, type Notification } from '../api/notifications'
import { useMorePages } from '../hooks/useMorePages'
import { notificationLabel } from '../labels'
import { paths } from '../routes/paths'
import styles from './Notifications.module.css'

const PAGE_SIZE = 20

/** The screen a notification is about. The ids say which battle or trade; without one, the list of that area. A departed Wanderer leads to the memory archive. */
function target(notification: Notification): string {
  const { type, battle, trade } = notification
  if (type === 'ATTACK_RECEIVED' || type === 'CHALLENGE_ACCEPTED') return battle ? paths.battle(battle) : paths.battleHistory
  if (type.startsWith('CHALLENGE_')) return paths.challenges
  if (type.startsWith('TRADE_')) return trade ? paths.trade(trade) : paths.trades
  if (type.startsWith('FRIEND_')) return paths.friends
  if (type === 'WANDERER_DEPARTED') return `${paths.cards}?tab=archive`
  if (type === 'DECK_INVALID') return paths.decks
  if (type === 'INVITE_BONUS') return paths.profile
  if (type === 'COMEBACK_BONUS' || type === 'SEASON_REWARD' || type === 'ORBIT_REWARD') return paths.shopHistory
  return paths.hub
}

const loadFirstPage = (signal: AbortSignal) => notificationsService.list({ size: PAGE_SIZE }, signal)

/**
 * Notifications of the account drawer, 20 at a time with "Load more", newest first. Mounted again at each opening of the drawer, so the list is fresh.
 * Opening one marks it as read and leads to its screen; each can be deleted; all can be marked as read.
 * unread: the count of the top bar, as a badge by the heading. onChange: after every change, so that count follows.
 */
export function Notifications({ unread = 0, onChange }: { unread?: number; onChange: () => void }) {
  const { user } = useCurrentUser()
  const { status, data, errorMessage, reload } = useApiQuery(loadFirstPage)
  const loadPage = useCallback((page: number) => notificationsService.list({ page, size: PAGE_SIZE }), [])
  const list = useMorePages(data, loadPage)
  // Changes made here, applied over the pages already loaded
  const [read, setRead] = useState<ReadonlySet<number>>(new Set())
  const [removed, setRemoved] = useState<ReadonlySet<number>>(new Set())
  const [allRead, setAllRead] = useState(false)

  const markRead = useApiAction(async (id: number) => {
    setRead((previous) => new Set(previous).add(id))
    await notificationsService.markRead(id)
    onChange()
  })
  const remove = useApiAction(
    async (id: number) => {
      await notificationsService.remove(id)
      setRemoved((previous) => new Set(previous).add(id))
      onChange()
    },
    { trackPendingArgs: true },
  )
  const readAll = useApiAction(async () => {
    await notificationsService.markAllRead()
    setAllRead(true)
    onChange()
  })

  const items = list.items.filter((item) => !removed.has(item.id)).map((item) => ({ ...item, isRead: item.isRead || allRead || read.has(item.id) }))
  const anyUnread = items.some((item) => !item.isRead)
  const actionError = remove.errorMessage ?? readAll.errorMessage ?? markRead.errorMessage

  return (
    <section aria-labelledby="notifications-title" className="column gap-xs">
      <div className={styles.header}>
        <h3 id="notifications-title" className={styles.title}>
          Notifications
          <Badge count={unread} label="unread" />
        </h3>
        {anyUnread && (
          <button type="button" className={styles.textButton} disabled={readAll.pending} aria-busy={readAll.pending || undefined} onClick={() => void readAll.run()}>
            <ChecksIcon size={18} weight="bold" aria-hidden="true" />
            {readAll.pending ? 'Marking…' : 'Mark all as read'}
          </button>
        )}
      </div>

      {status === 'loading' && <LoadingStatus size="inline" label="Loading notifications…" />}
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
      {data &&
        (items.length === 0 ? (
          <p className={styles.empty}>No notifications yet.</p>
        ) : (
          <ul className={styles.list}>
            {items.map((item) => (
              <li key={item.id} className={styles.item} data-unread={!item.isRead || undefined}>
                <span className={styles.dot} aria-hidden="true" />
                <div className={styles.text}>
                  <Link to={target(item)} className={styles.link} onClick={() => !item.isRead && void markRead.run(item.id)}>
                    {notificationLabel(item.type)}
                    {!item.isRead && <span className="visually-hidden"> (unread)</span>}
                  </Link>
                  <time className={styles.date} dateTime={item.createdAt}>
                    {formatDateTime(item.createdAt, user.timezone)}
                  </time>
                </div>
                <IconButton label="Delete notification" className={styles.delete} disabled={remove.pending && remove.pendingArgs?.[0] === item.id} onClick={() => void remove.run(item.id)}>
                  <TrashIcon size={20} weight="bold" />
                </IconButton>
              </li>
            ))}
          </ul>
        ))}

      {actionError && <ErrorBox message={actionError} />}
      {list.errorMessage && <ErrorBox message={list.errorMessage} />}
      {list.hasMore && (
        <Button className={styles.more} disabled={list.loading} pending={list.loading} onClick={list.loadMore}>
          {list.loading ? 'Loading…' : 'Load more'}
        </Button>
      )}
    </section>
  )
}
