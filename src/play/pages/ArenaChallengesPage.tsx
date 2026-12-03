import { HourglassMediumIcon, SwordIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { arenaService } from '@/play/api/arena'
import { decksService } from '@/play/api/decks'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Panel } from '@/shared/components/Panel'
import { formatDateTime } from '@/shared/dates'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import type { Battle } from '../api/arena'
import { DeckSelect } from '../components/DeckSelect'
import { battleModeLabel } from '../labels'
import { paths } from '../routes/paths'
import styles from './ArenaChallengesPage.module.css'

/** "in 2 days", "in 5 hours", "in 12 minutes". An expired time reads "now". */
function timeLeft(value: string) {
  const minutes = Math.max(0, Math.round((new Date(value).getTime() - Date.now()) / 60000))
  if (minutes >= 2880) return `in ${Math.round(minutes / 1440)} days`
  if (minutes >= 120) return `in ${Math.round(minutes / 60)} hours`
  return minutes > 1 ? `in ${minutes} minutes` : 'now'
}

/** Loads the pending challenges and the decks of the Summoner. Declared outside the component so the function stays stable. */
async function load(signal: AbortSignal) {
  const [battles, decks] = await Promise.all([arenaService.history({ status: 'PENDING', size: 50 }, signal), decksService.list(signal)])
  return { battles, decks }
}

/** Challenges screen: challenges waiting for an answer, received and sent. */
export function ArenaChallengesPage() {
  const navigate = useNavigate()
  const { user, reload: reloadUser } = useCurrentUser()
  const { status, data, errorMessage, refreshing, reload } = useApiQuery(load)
  // Deck chosen for each received challenge (battle id -> deck id). The first valid deck is used until the Summoner chooses.
  const [chosen, setChosen] = useState<Record<number, number>>({})
  // The challenge the last action was about, so its error appears next to it.
  const [actingOn, setActingOn] = useState<number>()

  const answer = useApiAction(async (action: 'accept' | 'reject' | 'cancel', battleId: number, deckId?: number) => {
    setActingOn(battleId)
    if (action === 'accept') {
      if (deckId === undefined) return
      // The match is played as soon as the challenge is accepted, so we go straight to its result.
      const battle = await arenaService.accept(battleId, deckId)
      await reloadUser()
      await navigate(paths.battle(battle.id))
      return
    }
    await arenaService.decline(battleId, action)
    // The number of pending challenges in the Hub, Arena and Fight comes from /users/me: it must be read again too.
    reload()
    await reloadUser()
  })

  if (status === 'loading') return <output>Loading…</output>
  if (status === 'error') return <ErrorBox message={errorMessage} onRetry={reload} />

  const busy = answer.pending || refreshing
  const validDecks = data.decks.filter((deck) => deck.status === 'VALID')
  const received = data.battles.items.filter((battle) => battle.opponent.id === user.id)
  const sent = data.battles.items.filter((battle) => battle.challenger.id === user.id)

  /** Mode and expiry of a challenge on one muted line. The expiry is a relative time, with the full date in the tooltip in the Summoner's time zone. */
  const meta = (battle: Battle) => (
    <p className={styles.meta}>
      <span className={styles.item}>
        <SwordIcon size={16} weight="bold" aria-hidden="true" />
        {battleModeLabel(battle.mode)}
      </span>
      {battle.expiresAt && (
        <span className={styles.item}>
          <HourglassMediumIcon size={16} weight="bold" aria-hidden="true" />
          <span>
            Expires{' '}
            <time dateTime={battle.expiresAt} title={formatDateTime(battle.expiresAt, user.timezone)}>
              {timeLeft(battle.expiresAt)}
            </time>
          </span>
        </span>
      )}
    </p>
  )

  return (
    <div className="column gap-m">
      {/* A failed reload keeps the old data on screen: the error is shown here, above the lists. */}
      {errorMessage && <ErrorBox message={errorMessage} onRetry={reload} />}

      <section aria-labelledby="received-challenges" className="column gap-s">
        <h2 id="received-challenges" className="h3">
          Received
        </h2>
        {received.length === 0 && <p>No challenges waiting for you.</p>}
        <ul className="list-plain column gap-s" data-refreshing={refreshing || undefined} aria-busy={refreshing}>
          {received.map((battle) => {
            const deckId = chosen[battle.id] ?? validDecks[0]?.id
            return (
              <li key={battle.id}>
                <Panel as="div" tone="arena">
                  <div className="column gap-s">
                    <h3 className="h4">{battle.challenger.username}</h3>
                    {meta(battle)}

                    {/* Not having a valid deck is not an alarm: a normal text with a link, like in Ranked and Quick. */}
                    {deckId === undefined ? (
                      <p>
                        You have no valid deck. <Link to={paths.decks}>Fix or create a deck</Link> to accept.
                      </p>
                    ) : (
                      <DeckSelect label="Your deck" decks={validDecks} value={deckId} onChange={(id) => setChosen((previous) => ({ ...previous, [battle.id]: id }))} />
                    )}

                    <div className="row gap-s">
                      <Button tone="arena" disabled={busy || deckId === undefined} onClick={() => deckId !== undefined && void answer.run('accept', battle.id, deckId)}>
                        Accept<span className="visually-hidden"> challenge from {battle.challenger.username}</span>
                      </Button>
                      <Button tone="arena" disabled={busy} onClick={() => void answer.run('reject', battle.id)}>
                        Reject<span className="visually-hidden"> challenge from {battle.challenger.username}</span>
                      </Button>
                    </div>

                    {actingOn === battle.id && answer.errorMessage && <ErrorBox message={answer.errorMessage} />}
                  </div>
                </Panel>
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="sent-challenges" className="column gap-s">
        <h2 id="sent-challenges" className="h3">
          Sent
        </h2>
        {sent.length === 0 && <p>You have no challenges waiting for an answer.</p>}
        <ul className="list-plain column gap-s" data-refreshing={refreshing || undefined} aria-busy={refreshing}>
          {sent.map((battle) => (
            <li key={battle.id}>
              <Panel as="div" tone="arena">
                <div className="column gap-s">
                  <h3 className="h4">{battle.opponent.username}</h3>
                  {meta(battle)}
                  <Button tone="arena" disabled={busy} onClick={() => void answer.run('cancel', battle.id)}>
                    Cancel<span className="visually-hidden"> challenge to {battle.opponent.username}</span>
                  </Button>
                  {actingOn === battle.id && answer.errorMessage && <ErrorBox message={answer.errorMessage} />}
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
