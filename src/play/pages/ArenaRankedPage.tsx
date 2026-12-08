import { ShieldCheckIcon } from '@phosphor-icons/react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { arenaService, opponentClosed } from '@/play/api/arena'
import { decksService } from '@/play/api/decks'
import { Button, ButtonLink } from '@/shared/components/Button'
import { Skeleton, SkeletonField } from '@/shared/components/Loading'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Modal } from '@/shared/components/Modal'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { orbitName } from '@/shared/orbits'
import { ArenaDeckSelect, NoValidDeck } from '../components/ArenaDeckSelect'
import { ArenaOpponentsSkeleton } from '../components/ArenaOpponentsSkeleton'
import { ArenaRefreshOpponents } from '../components/ArenaRefreshOpponents'
import { SummonerName } from '../components/SummonerName'
import { BattleRecord } from '../components/SummonerProfile'
import { TrophyCount } from '../components/TrophyCount'
import { useAttackDeck } from '../hooks/useAttackDeck'
import { useDeckParam, withDeck } from '../hooks/useDeckParam'
import { paths } from '../routes/paths'
import styles from './ArenaRankedPage.module.css'

/** Time left until a date, in hours and minutes: "3h 12m". */
function hoursAndMinutes(until: Date, now: number) {
  const minutes = Math.max(0, Math.ceil((until.getTime() - now) / 60000))
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

/**
 * Ranked match screen: defense check, then your record, the active shield (with a warning on arrival),
 * attacking and defense decks, and the opponents with similar Trophies.
 */
export function ArenaRankedPage() {
  const navigate = useNavigate()
  const { user, reload: reloadUser } = useCurrentUser()
  const [chosenId, setChosenId] = useDeckParam()
  const attackDeck = useAttackDeck()
  // The shield warning opens once per visit, while the shield is active
  const [shieldSeen, setShieldSeen] = useState(false)
  // Opponents refused by the server (already attacked, 24 hour limit): their button stays off until the list changes
  const [closed, setClosed] = useState<ReadonlySet<number>>(new Set())
  // The defense just chosen, shown while it is saved and the decks reload
  const [defenseChoice, setDefenseChoice] = useState<number>()
  const [now, setNow] = useState(Date.now)

  // Clock for the refresh and shield countdowns (Date.now() is not allowed during render)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const shieldUntil = user.protectedUntil ? new Date(user.protectedUntil) : null
  const shielded = shieldUntil !== null && shieldUntil.getTime() > now

  // Without a valid defense the list is not loaded: the server would refuse it (MODE-15)
  const load = useCallback(async (signal: AbortSignal) => {
    const decks = await decksService.list(signal)
    const defense = decks.find((item) => item.isDefenseDeck)
    const list = defense?.status === 'VALID' ? await arenaService.listOpponents('RANKED', signal) : undefined
    return { decks, defense, list }
  }, [])
  const { status, data, refreshing, errorMessage, reload } = useApiQuery(load)

  // After a refresh, load the list the server saved (MODE-09) instead of using the POST response
  const refresh = useApiAction(async () => {
    await arenaService.refreshOpponents('RANKED')
    setClosed(new Set())
    reload()
  })

  const setDefense = useApiAction(async (deckId: number) => {
    await decksService.setDefense(deckId)
    reload()
  })

  const attack = useApiAction(
    async (opponentId: number, deckId: number) => {
      const battle = await arenaService.attack(opponentId, 'RANKED', deckId).catch((error: unknown) => {
        if (opponentClosed(error)) setClosed((previous) => new Set(previous).add(opponentId))
        throw error
      })
      // A Ranked battle changes the Trophies and ends the shield (MODE-21): refresh the top bar
      await reloadUser()
      await navigate(paths.battle(battle.id))
    },
    { trackPendingArgs: true },
  )

  if (status === 'loading') return renderLoading()
  if (status === 'error') return <ErrorBox message={errorMessage} onRetry={reload} />
  return renderMatch()

  /** Battle record and shield: known from the current user, shown at once, on frosted glass over the Ranked match image. */
  function renderStanding() {
    return (
      <div className="glass glass-box column gap-s">
        <BattleRecord stats={user.stats} standing={{ trophies: user.trophies, league: user.league }} title="Your battle record" />

        {/* The shield stays until the next Ranked attack: shown here with the time left, after the warning */}
        {shielded && shieldUntil && (
          <p className={`row gap-2xs ${styles.shield}`}>
            <ShieldCheckIcon size={20} weight="bold" aria-hidden="true" />
            <span>Your shield is active for {hoursAndMinutes(shieldUntil, now)}. Attacking in Ranked ends it.</span>
          </p>
        )}
      </div>
    )
  }

  /** While the decks and the opponents load: what is already known, placeholders for the rest. */
  function renderLoading() {
    return (
      <div className="column gap-l">
        {renderStanding()}
        <section aria-labelledby="ranked-decks" className="glass glass-box column gap-s">
          <h2 id="ranked-decks" className="h3">
            Choose your decks
          </h2>
          <Skeleton
            loading
            fallback={
              <div className={styles.decks}>
                <SkeletonField label="Attacking deck" />
                <SkeletonField label="Defense deck" />
              </div>
            }
          />
        </section>
        <section aria-labelledby="ranked-opponents" className="glass glass-box column gap-m">
          <div className="entry-row">
            <h2 id="ranked-opponents" className="h3">
              Choose an opponent
            </h2>
            <ArenaRefreshOpponents loading />
          </div>
          <Skeleton loading label="Loading opponents…" className="column gap-m" fallback={<ArenaOpponentsSkeleton action="Attack in Ranked" />} />
        </section>
      </div>
    )
  }

  function renderMatch() {
    if (!data) return null

    const validDecks = data.decks.filter((item) => item.status === 'VALID')
    const deck = attackDeck.pick(validDecks, chosenId)
    const busy = attack.pending || refresh.pending || setDefense.pending || refreshing

    if (!data.list) {
      return (
        <section aria-labelledby="ranked-unavailable" className="glass glass-box column gap-m" aria-busy={refreshing || undefined} data-refreshing={refreshing || undefined}>
          <h2 id="ranked-unavailable" className="h3">
            Ranked unavailable
          </h2>
          <div className="column gap-s">
            <h3 className="h4">Your Ship needs a defense</h3>
            <p>Set a valid defense deck before attacking or being attacked in Ranked. A departed Wanderer or traded copy can invalidate your defense.</p>
          </div>
          <div className="column gap-s">
            <ButtonLink to={paths.decks} tone="arena">
              Fix or replace defense deck
            </ButtonLink>
            <Button tone="arena" pending={setDefense.pending || refreshing} disabled={!validDecks[0] || busy} onClick={() => validDecks[0] && void setDefense.run(validDecks[0].id)}>
              {setDefense.pending || refreshing ? 'Setting defense…' : validDecks[0] ? `Use ${validDecks[0].name} as defense` : 'No valid deck to defend with'}
            </Button>
          </div>
          {setDefense.errorMessage && <ErrorBox message={setDefense.errorMessage} />}
          {errorMessage && <ErrorBox message={errorMessage} onRetry={reload} />}
        </section>
      )
    }

    const updatingDefense = setDefense.pending || (refreshing && defenseChoice !== undefined && defenseChoice !== data.defense?.id)
    const updatingOpponents = refresh.pending || (refreshing && !updatingDefense)
    const secondsLeft = Math.max(0, Math.ceil((new Date(data.list.refreshAvailableAt).getTime() - now) / 1000))

    return (
      <div className="column gap-l">
        {renderStanding()}

        {/* Attacking and defense deck side by side when they fit. Changing either saves it at once: the attacking deck as preferred attack deck */}
        <section aria-labelledby="ranked-decks" className="glass glass-box column gap-s">
          <h2 id="ranked-decks" className="h3">
            Choose your decks
          </h2>
          {deck && data.defense ? (
            <div className={styles.decks}>
              <ArenaDeckSelect
                label="Attacking deck"
                decks={validDecks}
                value={deck.id}
                onChange={(id) => {
                  setChosenId(id)
                  attackDeck.save(id)
                }}
              />
              <ArenaDeckSelect
                label="Defense deck"
                decks={validDecks}
                value={(setDefense.pending || refreshing) && defenseChoice !== undefined ? defenseChoice : data.defense.id}
                onChange={(deckId) => {
                  if (busy) return
                  setDefenseChoice(deckId)
                  void setDefense.run(deckId)
                }}
              />
            </div>
          ) : (
            <NoValidDeck />
          )}
          {setDefense.errorMessage && <ErrorBox message={setDefense.errorMessage} />}
        </section>

        {shieldUntil && (
          <Modal open={shielded && !shieldSeen} onClose={() => setShieldSeen(true)} title="Your shield is active">
            <div className="column gap-s">
              <p>You received 5 Ranked attacks within 24 hours: for {hoursAndMinutes(shieldUntil, now)} you cannot be attacked in Ranked or appear in new Ranked lists.</p>
              <p>Attacking in Ranked ends your shield at once. Quick and Friend battles keep it.</p>
              <div className="row gap-s">
                <ButtonLink to={withDeck(paths.arenaQuick, deck?.id)} tone="arena">
                  Play Quick instead
                </ButtonLink>
                <Button tone="arena" variant="primary" onClick={() => setShieldSeen(true)}>
                  Stay in Ranked
                </Button>
              </div>
            </div>
          </Modal>
        )}

        <section aria-labelledby="ranked-opponents" className="glass glass-box column gap-m">
          <div className="entry-row">
            <h2 id="ranked-opponents" className="h3">
              Choose an opponent
            </h2>
            <ArenaRefreshOpponents pending={updatingOpponents} disabled={busy} secondsLeft={secondsLeft} errorMessage={refresh.errorMessage} onRefresh={() => void refresh.run()} />
          </div>

          {errorMessage && <ErrorBox message={errorMessage} onRetry={reload} />}

          <ul className="list-rows" aria-busy={refreshing || undefined} data-refreshing={refreshing || undefined}>
            {data.list.opponents.map((entry) => (
              <li key={entry.opponent.id} className="entry-row">
                <SummonerName
                  username={entry.opponent.username}
                  avatar={entry.avatar}
                  heading="h3"
                  detail={
                    <>
                      <TrophyCount trophies={entry.trophies} /> · {orbitName(entry.orbit)}
                    </>
                  }
                />
                <div className="row gap-s">
                  {entry.battleId !== null && (
                    <ButtonLink to={paths.battle(entry.battleId)} tone="arena">
                      View last match
                    </ButtonLink>
                  )}
                  <Button
                    tone="arena"
                    pending={attack.pendingArgs?.[0] === entry.opponent.id}
                    disabled={!deck || busy || entry.attacked || closed.has(entry.opponent.id)}
                    onClick={() => deck && void attack.run(entry.opponent.id, deck.id)}
                  >
                    {attack.pendingArgs?.[0] === entry.opponent.id ? 'Attacking…' : entry.attacked ? 'Already attacked' : 'Attack in Ranked'}
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          {attack.errorMessage && <ErrorBox message={attack.errorMessage} />}
        </section>
      </div>
    )
  }
}
