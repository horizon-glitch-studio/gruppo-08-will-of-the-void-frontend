import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { arenaService, opponentClosed, type OpponentList } from '@/play/api/arena'
import { decksService } from '@/play/api/decks'
import { Button, ButtonLink } from '@/shared/components/Button'
import { Skeleton, SkeletonField } from '@/shared/components/Loading'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Panel } from '@/shared/components/Panel'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { orbitName } from '@/shared/orbits'
import { ArenaOpponentsSkeleton } from '../components/ArenaOpponentsSkeleton'
import { SummonerName } from '../components/SummonerName'
import { TrophyCount } from '../components/TrophyCount'
import { DeckSelect, NoValidDeck } from '../components/DeckSelect'
import { BattleRecord } from '../components/SummonerProfile'
import { useDeckParam } from '../hooks/useDeckParam'
import { paths } from '../routes/paths'

/** Quick match screen: your record, then five random recently active opponents, attacked with the chosen deck. */
export function ArenaQuickPage() {
  const navigate = useNavigate()
  const { user } = useCurrentUser()
  const [chosenId, setChosenId] = useDeckParam()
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
  const deck = validDecks.find((item) => item.id === chosenId) ?? validDecks[0]
  const loading = status === 'loading'

  // The record, the headings and the texts are known at once: only the decks and the opponents wait for the server
  return (
    <div className="column gap-l">
      <BattleRecord stats={user.stats} standing={{ trophies: user.trophies, league: user.league }} title="Your battle record" />

      <Skeleton loading={loading} fallback={<SkeletonField label="Your deck" />}>
        {data && (deck ? <DeckSelect label="Your deck" decks={validDecks} value={deck.id} onChange={setChosenId} /> : <NoValidDeck />)}
      </Skeleton>

      <section aria-labelledby="quick-opponents" className="column gap-m">
        <h2 id="quick-opponents" className="h3">
          Choose an opponent
        </h2>
        <p>Five random Summoners active within the last 7 days. This list stays the same on page reload.</p>

        <Skeleton loading={loading} label="Loading opponents…" className="column gap-m" fallback={<ArenaOpponentsSkeleton action="Play Quick" refresh />}>
          {errorMessage && <ErrorBox message={errorMessage} onRetry={reload} />}
          {data && renderOpponents(data.list)}
        </Skeleton>
      </section>
    </div>
  )

  function renderOpponents(list: OpponentList) {
    const secondsLeft = Math.max(0, Math.ceil((new Date(list.refreshAvailableAt).getTime() - now) / 1000))
    const busy = attack.pending || refresh.pending || refreshing

    return (
      <>
        <ul className="list-plain column gap-s" aria-busy={refreshing || undefined} data-refreshing={refreshing || undefined}>
          {list.opponents.map((entry) => (
            <li key={entry.opponent.id}>
              <Panel as="div" tone="arena">
                <div className="column gap-s">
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
                  <Button
                    tone="arena"
                    pending={attack.pendingArgs?.[0] === entry.opponent.id}
                    disabled={!deck || busy || entry.attacked || closed.has(entry.opponent.id)}
                    onClick={() => deck && void attack.run(entry.opponent.id, entry.opponent.username, deck.id)}
                  >
                    {attack.pendingArgs?.[0] === entry.opponent.id ? 'Attacking…' : entry.attacked ? 'Already attacked' : 'Play Quick'}
                  </Button>
                  {sentTo === entry.opponent.username && <output>Challenge sent. Waiting for {entry.opponent.username} to accept.</output>}
                  {entry.battleId !== null && (
                    <ButtonLink to={paths.battle(entry.battleId)} tone="arena">
                      View last match
                    </ButtonLink>
                  )}
                </div>
              </Panel>
            </li>
          ))}
        </ul>

        {attack.errorMessage && <ErrorBox message={attack.errorMessage} />}

        <div className="column gap-s">
          <Button tone="arena" pending={refresh.pending || refreshing} disabled={busy || secondsLeft > 0} onClick={() => void refresh.run()}>
            {refresh.pending || refreshing ? 'The Void is searching…' : 'Refresh opponents'}
          </Button>
          {/* A paragraph, not an output: a live region would be read aloud every second */}
          {secondsLeft > 0 && <p>Refresh available in {secondsLeft} seconds</p>}
          {refresh.errorMessage && <ErrorBox message={refresh.errorMessage} />}
        </div>
      </>
    )
  }
}
