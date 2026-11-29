import { TrophyIcon } from '@phosphor-icons/react'
import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { Panel } from '@/shared/components/Panel'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { orbitName, type Orbit } from '@/shared/orbits'
import { arenaService, type Season } from '../api/arena'
import { mockArenaEnabled, mockLeaderboard, mockPage, mockSeason } from '../api/mock/arena'
import { ArenaPagination } from '../components/arena/ArenaPagination'
import { paths } from '../routes/paths'
import styles from './ArenaLeaderboardPage.module.css'

const orbits = [
  { code: 'ORBIT_1', range: '0–199', reward: 1 },
  { code: 'ORBIT_2', range: '200–499', reward: 3 },
  { code: 'ORBIT_3', range: '500–999', reward: 6 },
  { code: 'ORBIT_4', range: '1,000+', reward: 10 },
] satisfies { code: Orbit; range: string; reward: number }[]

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
  return (
    <Panel as="section" tone="arena" className={styles.seasonPanel} aria-labelledby="current-season">
      <div className={styles.season}>
        <TrophyIcon className={styles.seasonIcon} size={42} weight="duotone" aria-hidden="true" />
        <div className="column gap-2xs">
          <h2 id="current-season" className="h3">
            Current season
          </h2>
          {status === 'loading' && <output>Loading season…</output>}
          {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
          {data && <p className={styles.muted}>{seasonDates(data)}</p>}
          <p>Only Summoners who played a Ranked battle this season appear in the standings.</p>
          <details className={styles.rewards}>
            <summary>Season and rewards</summary>
            <p>At the end of the season, Trophies above 1,000 are halved toward 1,000. Rewards are based on your Orbit before the reset.</p>
            <dl>
              {orbits.map(({ code, reward }) => (
                <div key={code}>
                  <dt>{orbitName(code)}</dt>
                  <dd>{reward} × daily bonus</dd>
                </div>
              ))}
            </dl>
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
      {status === 'loading' && <output>Loading standings…</output>}
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
      {data && (
        <>
          {data.items.length === 0 ? (
            <p>No Summoners are ranked {orbit ? 'in this Orbit' : 'this season'} yet.</p>
          ) : (
            <Panel tone="arena" className={styles.standings}>
              <table aria-labelledby="standings-title">
                <thead>
                  <tr>
                    <th scope="col">Rank</th>
                    <th scope="col">Summoner</th>
                    <th scope="col">Trophies</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map(({ id, position, username, trophies, orbit: entryOrbit }) => (
                    <tr key={id} data-current={id === user.id || undefined}>
                      <td className={styles.rank} data-leading={position === 1 || undefined}>
                        {numbers.format(position)}
                      </td>
                      <th scope="row">
                        <Link to={id === user.id ? paths.profile : paths.summoner(username)}>{username}</Link>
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
          <ArenaPagination page={page} totalPages={data.totalPages} onChange={setPage} />
          {data.items.length > 0 && <p className={styles.muted}>Summoners with equal Trophies share the same rank.</p>}
        </>
      )}
    </section>
  )
}
