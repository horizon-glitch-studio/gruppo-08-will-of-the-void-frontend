import { TrophyIcon } from '@phosphor-icons/react'
import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { cardsService, type Economy } from '@/shared/api/cards'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Skeleton, SkeletonBlock, SkeletonPanel, SkeletonText } from '@/shared/components/Loading'
import { Field } from '@/shared/components/Field'
import { Panel } from '@/shared/components/Panel'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { orbitName, type Orbit } from '@/shared/orbits'
import { arenaService, type Season } from '../api/arena'
import { mockArenaEnabled, mockLeaderboard, mockPage, mockSeason } from '../api/mock/arena'
import { Pagination } from '../components/Pagination'
import { useBackToHere } from '../hooks/usePageMeta'
import { paths } from '../routes/paths'
import styles from './ArenaLeaderboardPage.module.css'

/** Trophy range of each Orbit (backend season/Orbit.java) and its season reward in the economy block of /game-data. */
const orbits = [
  { code: 'ORBIT_1', range: '0–199', reward: 'seasonOrbit1' },
  { code: 'ORBIT_2', range: '200–499', reward: 'seasonOrbit2' },
  { code: 'ORBIT_3', range: '500–999', reward: 'seasonOrbit3' },
  { code: 'ORBIT_4', range: '1,000+', reward: 'seasonOrbit4' },
] satisfies { code: Orbit; range: string; reward: keyof Economy }[]

const pageSize = 8
const numbers = new Intl.NumberFormat('en-US')

/** Current-season Ranked standings, globally and within each Orbit. */
export function ArenaLeaderboardPage() {
  const { user } = useCurrentUser()
  const [params, setParams] = useSearchParams()
  const orbit = orbits.find(({ code }) => code === params.get('orbit'))?.code

  return (
    <div className="column gap-m">
      <SeasonPanel />
      <div className={styles.filter}>
        <Field as="select" label="Ranking" value={orbit ?? ''} onChange={(event) => setParams(event.target.value ? { orbit: event.target.value } : {})}>
          <option value="">Global</option>
          {orbits.map(({ code, range }) => (
            <option key={code} value={code}>
              {orbitName(code)} · {range} Trophies
            </option>
          ))}
        </Field>
      </div>
      <Standings key={orbit ?? 'global'} orbit={orbit} user={user} />
    </div>
  )
}

function SeasonPanel() {
  const load = useCallback((signal: AbortSignal) => (mockArenaEnabled ? Promise.resolve(mockSeason) : arenaService.currentSeason(signal)), [])
  const { status, data, errorMessage, reload } = useApiQuery(load)
  // Rewards come with the game rules. If this call fails, the season is still shown, without the amounts.
  const gameData = useApiQuery(cardsService.getGameData)
  const economy = gameData.status === 'success' ? gameData.data.economy : undefined
  return (
    <Panel as="section" tone="arena" aria-labelledby="current-season">
      <div className={styles.season}>
        <TrophyIcon className={styles.seasonIcon} size={42} weight="duotone" aria-hidden="true" />
        <div className="column gap-2xs">
          <h2 id="current-season" className="h3">
            Current season
          </h2>
          <Skeleton loading={status === 'loading'} label="Loading season dates…" fallback={<SkeletonText className={styles.muted} width="13rem" />}>
            {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
            {data && <p className={styles.muted}>{seasonDates(data)}</p>}
          </Skeleton>
          <p>Only Summoners who played a Ranked battle this season appear in the standings.</p>
          <details className={styles.rewards}>
            <summary>Season and rewards</summary>
            <p>At the end of the season, Trophies above 1,000 are halved toward 1,000. Rewards are based on your Orbit before the reset.</p>
            {economy && (
              <dl>
                {orbits.map(({ code, reward }) => (
                  <div key={code}>
                    <dt>{orbitName(code)}</dt>
                    <dd>{numbers.format(economy[reward])} Shards</dd>
                  </div>
                ))}
              </dl>
            )}
          </details>
        </div>
      </div>
    </Panel>
  )
}

function seasonDates({ startsAt, endsAt }: Season) {
  const dates = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
  return dates.formatRange(new Date(startsAt), new Date(endsAt))
}

function Standings({ orbit, user }: { orbit?: Orbit; user: ReturnType<typeof useCurrentUser>['user'] }) {
  const backHere = useBackToHere()
  const [page, setPage] = useState(0)
  const mockEntries = mockArenaEnabled ? mockLeaderboard(user, orbit) : undefined
  const load = useCallback(
    (signal: AbortSignal) => (mockArenaEnabled ? Promise.resolve(mockPage(mockLeaderboard(user, orbit), page, pageSize)) : arenaService.leaderboard({ orbit, page, size: pageSize }, signal)),
    [orbit, page, user],
  )
  const { status, data, errorMessage, reload } = useApiQuery(load)
  const current = mockEntries?.find(({ id }) => id === user.id)

  return (
    <section className="column gap-xs" aria-labelledby="standings-title">
      <h2 id="standings-title" className="h3">
        {orbit ? orbitName(orbit) : 'Global standings'}
      </h2>
      <Skeleton loading={status === 'loading'} label="Loading standings…" className="column gap-xs" fallback={<StandingsSkeleton />}>
        {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
        {data && (
          <>
            {data.items.length === 0 ? (
              <p>No Summoners are ranked {orbit ? 'in this Orbit' : 'this season'} yet.</p>
            ) : (
              <Panel tone="arena" className={styles.standings}>
                <table aria-labelledby="standings-title">
                  <StandingsHeader />
                  <tbody>
                    {data.items.map(({ id, position, username, trophies, orbit: entryOrbit }) => (
                      <tr key={id} data-current={id === user.id || undefined}>
                        <td className={styles.rank}>{numbers.format(position)}</td>
                        <th scope="row">
                          <Link to={id === user.id ? paths.profile : paths.summoner(username)} state={id === user.id ? undefined : backHere}>
                            {username}
                          </Link>
                          <small>
                            {orbitName(entryOrbit)}
                            {id === user.id && ' · You'}
                          </small>
                        </th>
                        <td>{numbers.format(trophies)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Panel>
            )}
            {current && !data.items.some(({ id }) => id === current.id) && <p>Your rank is {numbers.format(current.position)}.</p>}
            <Pagination page={page} totalPages={data.totalPages} tone="arena" onChange={setPage} />
            {data.items.length > 0 && <p className={styles.muted}>Summoners with equal Trophies share the same rank.</p>}
          </>
        )}
      </Skeleton>
    </section>
  )
}

function StandingsHeader() {
  return (
    <thead>
      <tr>
        <th scope="col">Rank</th>
        <th scope="col">Summoner</th>
        <th scope="col">Trophies</th>
      </tr>
    </thead>
  )
}

function StandingsSkeleton() {
  return (
    <SkeletonPanel className={styles.standings}>
      <table>
        <StandingsHeader />
        <tbody>
          {Array.from({ length: 5 }, (_, index) => (
            <tr key={index}>
              <td>
                <SkeletonBlock width="2ch" />
              </td>
              <td>
                <div className="column gap-3xs">
                  <SkeletonBlock width="12ch" />
                  <SkeletonBlock width="7ch" />
                </div>
              </td>
              <td>
                <SkeletonBlock width="4ch" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </SkeletonPanel>
  )
}
