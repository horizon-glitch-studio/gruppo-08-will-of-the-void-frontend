import { HourglassMediumIcon, SwordIcon } from '@phosphor-icons/react'
import { useEffect, useId, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { arenaService } from '@/play/api/arena'
import { decksService } from '@/play/api/decks'
import { apiErrorMessage } from '@/shared/api/error-message'
import { usersService } from '@/shared/api/users'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Skeleton, SkeletonBlock, SkeletonEntry, SkeletonField, SkeletonList, SkeletonPanel } from '@/shared/components/Loading'
import { Panel } from '@/shared/components/Panel'
import { formatDateTime } from '@/shared/dates'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { applyPreferences } from '@/shared/preferences'
import type { Battle } from '../api/arena'
import { ArenaDeckSelect } from '../components/ArenaDeckSelect'
import { SummonerName, SummonerNameSkeleton } from '../components/SummonerName'
import { useAttackDeck } from '../hooks/useAttackDeck'
import { battleModeLabel } from '../labels'
import { paths } from '../routes/paths'
import { timeUntil } from '../timeLeft'
import styles from './ArenaChallengesPage.module.css'

const AUTOMATIC_DEFENSE_HINT = 'When off, Friend and Quick attacks always arrive here as challenges, even if you have a valid defense deck. Ranked is not affected.'

/**
 * Loads the pending challenges and the decks of the Summoner. Declared outside the component so the function stays stable.
 * now is the time of the answer: the expiry times count from it, and from the page clock after it.
 */
async function load(signal: AbortSignal) {
  const [battles, decks] = await Promise.all([arenaService.history({ status: 'PENDING', size: 50 }, signal), decksService.list(signal)])
  return { battles, decks, now: Date.now() }
}

/**
 * Automatic defense switch, saved to the account settings (GET/PATCH /users/me/settings) like the switches in Settings.
 * Every answer goes to applyPreferences, so the settings kept for the whole platform stay the ones the server has.
 * The switch moves at once; saves run one at a time, and if one fails the switch goes back and says so.
 */
function AutomaticDefenseSwitch() {
  const id = useId()
  const query = useApiQuery(usersService.getSettings)
  const [shown, setShown] = useState<boolean>()
  const [status, setStatus] = useState<{ saved: true } | { error: string }>()
  // Last value the server confirmed, and the first error since the last answer shown
  const confirmed = useRef<boolean>(undefined)
  const failure = useRef<string>(undefined)
  const queue = useRef(Promise.resolve())
  const latest = useRef(0)
  const checked = shown ?? query.data?.automaticDefense

  // The account may have changed on another device since the platform loaded the settings
  useEffect(() => {
    if (query.data) applyPreferences(query.data)
  }, [query.data])

  function toggle(value: boolean) {
    const request = ++latest.current
    const loaded = query.data?.automaticDefense ?? value
    setShown(value)
    setStatus(undefined)
    queue.current = queue.current.then(async () => {
      try {
        const settings = await usersService.updateSettings({ automaticDefense: value })
        applyPreferences(settings)
        confirmed.current = settings.automaticDefense
      } catch (error) {
        failure.current ??= apiErrorMessage(error)
      }
      if (request !== latest.current) return
      setShown(confirmed.current ?? loaded)
      setStatus(failure.current ? { error: failure.current } : { saved: true })
      failure.current = undefined
    })
  }

  // The label and the hint are known: only the switch state waits for the server
  if (query.status === 'loading')
    return (
      <SkeletonPanel>
        <div className={styles.setting}>
          <span className={styles.label}>Automatic defense</span>
          <SkeletonBlock shape="switch" />
          <p className={styles.hint}>{AUTOMATIC_DEFENSE_HINT}</p>
        </div>
      </SkeletonPanel>
    )
  if (query.status === 'error') return <ErrorBox message={query.errorMessage} onRetry={query.reload} />

  const saved = status !== undefined && 'saved' in status
  return (
    <Panel as="div" tone="arena">
      <div className={styles.setting}>
        <label htmlFor={id} className={styles.label}>
          Automatic defense
        </label>
        <input
          id={id}
          type="checkbox"
          // No aria-checked: the browser exposes the checked state of the native checkbox (ARIA in HTML)
          // oxlint-disable-next-line jsx-a11y/role-has-required-aria-props
          role="switch"
          checked={checked}
          aria-describedby={`${id}-hint`}
          onChange={(event) => toggle(event.currentTarget.checked)}
        />
        <p id={`${id}-hint`} className={styles.hint}>
          {AUTOMATIC_DEFENSE_HINT}
        </p>
        {/* Always in the page, so screen readers read it when it changes. Hidden while empty, so it takes no room */}
        <output className={saved ? styles.hint : 'visually-hidden'}>{saved ? 'Saved to your account.' : ''}</output>
        {status && 'error' in status && <ErrorBox message={status.error} />}
      </div>
    </Panel>
  )
}

/** Challenges screen: the automatic defense switch, then the challenges waiting for an answer, received and sent. */
export function ArenaChallengesPage() {
  const navigate = useNavigate()
  const { user, reload: reloadUser } = useCurrentUser()
  const { status, data, errorMessage, refreshing, reload } = useApiQuery(load)
  // Deck chosen for each received challenge (battle id -> deck id). The preferred attack deck is used until the Summoner chooses.
  const [chosen, setChosen] = useState<Record<number, number>>({})
  const attackDeck = useAttackDeck()
  // The challenge the last action was about, so its error appears next to it.
  const [actingOn, setActingOn] = useState<number>()
  // Clock for the expiry of the challenges on screen, every 30 seconds: a challenge that expires while the page is open turns Expired and its Accept goes off
  const [tick, setTick] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setTick(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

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

  // The switch has the same place in every state, so React keeps it mounted: it loads its setting once, not again when the challenges arrive
  if (status === 'loading')
    return (
      <div className="column gap-m">
        <AutomaticDefenseSwitch />
        <ChallengesSkeleton />
      </div>
    )
  if (status === 'error')
    return (
      <div className="column gap-m">
        <AutomaticDefenseSwitch />
        <ErrorBox message={errorMessage} onRetry={reload} />
      </div>
    )

  const busy = answer.pending || refreshing
  const validDecks = data.decks.filter((deck) => deck.status === 'VALID')
  const received = data.battles.items.filter((battle) => battle.opponent.id === user.id)
  const sent = data.battles.items.filter((battle) => battle.challenger.id === user.id)
  // The later of the last load and the clock (Date.now() is not allowed during render)
  const now = Math.max(data.now, tick)
  const expired = (battle: Battle) => battle.expiresAt !== null && new Date(battle.expiresAt).getTime() <= now

  /** Mode and expiry of a challenge on one muted line. The expiry is a relative time, or "Expired" once past, with the full date in the tooltip in the Summoner's time zone. */
  const meta = (battle: Battle) => (
    <p className={styles.meta}>
      <span className={styles.item}>
        <SwordIcon size={16} weight="bold" aria-hidden="true" />
        {battleModeLabel(battle.mode)}
      </span>
      {battle.expiresAt && (
        <span className={styles.item}>
          <HourglassMediumIcon size={16} weight="bold" aria-hidden="true" />
          <time dateTime={battle.expiresAt} title={formatDateTime(battle.expiresAt, user.timezone)}>
            {expired(battle) ? 'Expired' : `Expires ${timeUntil(battle.expiresAt, now)}`}
          </time>
        </span>
      )}
    </p>
  )

  return (
    <div className="column gap-m">
      <AutomaticDefenseSwitch />

      {/* A failed reload keeps the old data on screen: the error is shown here, above the lists. */}
      {errorMessage && <ErrorBox message={errorMessage} onRetry={reload} />}

      {/* Each list on frosted glass over the Challenges image, one row per challenge */}
      <section aria-labelledby="received-challenges" className="glass glass-box column gap-s">
        <h2 id="received-challenges" className="h3">
          Received
        </h2>
        {received.length === 0 ? (
          <p>No challenges waiting for you.</p>
        ) : (
          <ul className="list-rows" data-refreshing={refreshing || undefined} aria-busy={refreshing}>
            {received.map((battle) => {
              const deckId = attackDeck.pick(validDecks, chosen[battle.id])?.id
              return (
                <li key={battle.id} className="column gap-s">
                  {/* The Summoner, the deck to answer with and the actions on one row on wide screens */}
                  <div className={`entry-row ${styles.answer}`}>
                    <SummonerName username={battle.challenger.username} avatar={battle.challenger.avatar} heading="h3" detail={meta(battle)} />

                    {/* Not having a valid deck is not an alarm: a normal text with a link, like in Ranked and Quick. */}
                    <div className={styles.deck}>
                      {deckId === undefined ? (
                        <p>
                          You have no valid deck. <Link to={paths.decks}>Fix or create deck</Link> to accept.
                        </p>
                      ) : (
                        <ArenaDeckSelect
                          label="Your deck"
                          decks={validDecks}
                          value={deckId}
                          onChange={(id) => {
                            // Saving the preferred deck would move the challenges without a choice to it: they keep the deck they show
                            const shown = received.flatMap((item) => {
                              const deck = attackDeck.pick(validDecks, chosen[item.id])
                              return deck ? [[item.id, deck.id] as const] : []
                            })
                            setChosen({ ...Object.fromEntries(shown), [battle.id]: id })
                            attackDeck.save(id)
                          }}
                        />
                      )}
                    </div>

                    <div className="row gap-s">
                      <Button tone="arena" disabled={busy || deckId === undefined || expired(battle)} onClick={() => deckId !== undefined && void answer.run('accept', battle.id, deckId)}>
                        Accept<span className="visually-hidden"> challenge from {battle.challenger.username}</span>
                      </Button>
                      <Button tone="arena" disabled={busy} onClick={() => void answer.run('reject', battle.id)}>
                        Reject<span className="visually-hidden"> challenge from {battle.challenger.username}</span>
                      </Button>
                    </div>
                  </div>

                  {actingOn === battle.id && answer.errorMessage && <ErrorBox message={answer.errorMessage} />}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="sent-challenges" className="glass glass-box column gap-s">
        <h2 id="sent-challenges" className="h3">
          Sent
        </h2>
        {sent.length === 0 ? (
          <p>You have no challenges waiting for an answer.</p>
        ) : (
          <ul className="list-rows" data-refreshing={refreshing || undefined} aria-busy={refreshing}>
            {sent.map((battle) => (
              <li key={battle.id} className="column gap-s">
                <div className="entry-row">
                  <SummonerName username={battle.opponent.username} avatar={battle.opponent.avatar} heading="h3" detail={meta(battle)} />
                  <Button tone="arena" disabled={busy} onClick={() => void answer.run('cancel', battle.id)}>
                    Cancel<span className="visually-hidden"> challenge to {battle.opponent.username}</span>
                  </Button>
                </div>
                {actingOn === battle.id && answer.errorMessage && <ErrorBox message={answer.errorMessage} />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/** While the challenges load: the two headings are known, each list gets rows with the real deck label and actions. The switch stays outside, in the page. */
function ChallengesSkeleton() {
  return (
    <>
      <section className="glass glass-box column gap-s">
        <h2 className="h3">Received</h2>
        <Skeleton
          loading
          label="Loading challenges…"
          fallback={
            <SkeletonList count={1} className="list-rows">
              {/* The same row as a received challenge, so the deck field keeps its width */}
              <div className={`entry-row ${styles.answer}`}>
                <SummonerNameSkeleton heading="h3" />
                <div className={styles.deck}>
                  <SkeletonField label="Your deck" />
                </div>
                <div className="row gap-s">
                  <SkeletonBlock shape="button" label="Accept" />
                  <SkeletonBlock shape="button" label="Reject" />
                </div>
              </div>
            </SkeletonList>
          }
        />
      </section>
      <section className="glass glass-box column gap-s">
        <h2 className="h3">Sent</h2>
        <Skeleton
          loading
          fallback={
            <SkeletonList count={1} className="list-rows">
              <SkeletonEntry summoner={<SummonerNameSkeleton heading="h3" />} actions={['Cancel']} panel={false} />
            </SkeletonList>
          }
        />
      </section>
    </>
  )
}
