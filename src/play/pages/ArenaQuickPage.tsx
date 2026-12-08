import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { arenaService, opponentClosed, type OpponentList } from '@/play/api/arena'
import { decksService } from '@/play/api/decks'
import { Button, ButtonLink } from '@/shared/components/Button'
import { Skeleton, SkeletonField } from '@/shared/components/Loading'
import { ErrorBox } from '@/shared/components/ErrorBox'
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
import { useDeckParam } from '../hooks/useDeckParam'
import { paths } from '../routes/paths'

/** Quick match screen: your record, then five random recently active opponents, attacked with the chosen deck. */
export function ArenaQuickPage() {
  const navigate = useNavigate()
  const { user } = useCurrentUser()
  const [chosenId, setChosenId] = useDeckParam()
  const attackDeck = useAttackDeck()
  const [sentTo, setSentTo] = useState<string>()
  // Opponents already challenged, or refused by the server (already attacked, 24 hour limit, challenge pending): their button stays off until the list changes
  const [closed, setClosed] = useState<ReadonlySet<number>>(new Set())
  const [now, setNow] = useState(Date.now)

  // Clock for the refresh countdown (Date.now() is not allowed during render)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const load = useCallback(async (signal: AbortSignal) => {
    const [list, decks] = await Promise.all([arenaService.listOpponents('QUICK', signal), decksService.list(signal)])
    return { list, decks }
  }, [])
  const { status, data, refreshing, errorMessage, reload } = useApiQuery(load)

  // After a refresh, load the list the server saved (MODE-09) instead of using the POST response
  const refresh = useApiAction(async () => {
    await arenaService.refreshOpponents('QUICK')
    setClosed(new Set())
    reload()
  })

  // PLAYED: the match ran at once, show the result. PENDING: a challenge waits for the opponent (no valid defense deck, or automatic defense off)
  const attack = useApiAction(
    async (opponentId: number, username: string, deckId: number) => {
      setSentTo(undefined)
      const battle = await arenaService.attack(opponentId, 'QUICK', deckId).catch((error: unknown) => {
        if (opponentClosed(error)) setClosed((previous) => new Set(previous).add(opponentId))
        throw error
      })
      if (battle.status === 'PLAYED') await navigate(paths.battle(battle.id))
      else {
        setSentTo(username)
        setClosed((previous) => new Set(previous).add(opponentId))
      }
    },
    { trackPendingArgs: true },
  )

  const validDecks = data?.decks.filter((item) => item.status === 'VALID') ?? []
  const deck = attackDeck.pick(validDecks, chosenId)
  const loading = status === 'loading'

  const secondsLeft = data ? Math.max(0, Math.ceil((new Date(data.list.refreshAvailableAt).getTime() - now) / 1000)) : 0
  const busy = attack.pending || refresh.pending || refreshing

  // The record, the headings and the texts are known at once: only the decks and the opponents wait for the server. Each block on frosted glass over the Quick match image
  return (
    <div className="column gap-l">
      <div className="glass glass-box">
        <BattleRecord stats={user.stats} standing={{ trophies: user.trophies, league: user.league }} title="Your battle record" />
      </div>

      <section aria-labelledby="quick-deck" className="glass glass-box column gap-s">
        <h2 id="quick-deck" className="h3">
          Choose your deck
        </h2>
        <Skeleton loading={loading} fallback={<SkeletonField label="Your deck" />}>
          {data &&
            (deck ? (
              <ArenaDeckSelect
                label="Your deck"
                decks={validDecks}
                value={deck.id}
                onChange={(id) => {
                  setChosenId(id)
                  attackDeck.save(id)
                }}
              />
            ) : (
              <NoValidDeck />
            ))}
        </Skeleton>
      </section>

      <section aria-labelledby="quick-opponents" className="glass glass-box column gap-m">
        <div className="entry-row">
          <h2 id="quick-opponents" className="h3">
            Choose an opponent
          </h2>
          {/* Not after a failed load: a refresh would replace a list the Summoner has not seen and start the wait */}
          {(loading || data) && (
            <ArenaRefreshOpponents
              loading={loading}
              pending={refresh.pending || refreshing}
              disabled={busy}
              secondsLeft={secondsLeft}
              errorMessage={refresh.errorMessage}
              onRefresh={() => void refresh.run()}
            />
          )}
        </div>
        <p>Five random Summoners active within the last 7 days.</p>

        <Skeleton loading={loading} label="Loading opponents…" className="column gap-m" fallback={<ArenaOpponentsSkeleton action="Play Quick" />}>
          {errorMessage && <ErrorBox message={errorMessage} onRetry={reload} />}
          {data && renderOpponents(data.list)}
        </Skeleton>
      </section>
    </div>
  )

  function renderOpponents(list: OpponentList) {
    return (
      <>
        <ul className="list-rows" aria-busy={refreshing || undefined} data-refreshing={refreshing || undefined}>
          {list.opponents.map((entry) => (
            <li key={entry.opponent.id} className="column gap-s">
              <div className="entry-row">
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
                    onClick={() => deck && void attack.run(entry.opponent.id, entry.opponent.username, deck.id)}
                  >
                    {attack.pendingArgs?.[0] === entry.opponent.id ? 'Attacking…' : entry.attacked ? 'Already attacked' : 'Play Quick'}
                  </Button>
                </div>
              </div>
              {sentTo === entry.opponent.username && <output className="wrap-anywhere">Challenge sent. Waiting for {entry.opponent.username} to accept.</output>}
            </li>
          ))}
        </ul>

        {attack.errorMessage && <ErrorBox message={attack.errorMessage} />}
      </>
    )
  }
}
