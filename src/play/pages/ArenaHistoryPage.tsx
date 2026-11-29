import { ArrowRightIcon, ClockCounterClockwiseIcon } from '@phosphor-icons/react'
import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { Panel } from '@/shared/components/Panel'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { arenaService, type Battle, type BattleMode } from '../api/arena'
import { mockArenaEnabled, mockBattleHistory, mockPage } from '../api/mock/arena'
import { ArenaPagination } from '../components/arena/ArenaPagination'
import { battleModeLabel as modes, battleOutcome, battleOutcomeLabel as outcomes, formatTrophyDelta } from '../content/battles'
import { summonerDateFormat } from '../content/summonerDates'
import { paths } from '../routes/paths'
import styles from './ArenaHistoryPage.module.css'

const pageSize = 6

type Outcome = keyof typeof outcomes

function battleSummary(battle: Battle, playerId: number) {
  const challenged = battle.opponent.id === playerId
  const outcome = battle.outcome ? battleOutcome(battle.outcome, !challenged) : undefined
  return {
    outcome,
    rival: challenged ? battle.challenger : battle.opponent,
    energy: challenged ? battle.opponentEnergy : battle.challengerEnergy,
    rivalEnergy: challenged ? battle.challengerEnergy : battle.opponentEnergy,
    trophies: challenged ? battle.opponentTrophiesDelta : battle.challengerTrophiesDelta,
  } as const
}

/** Completed Arena battles with mode and outcome filters. */
export function ArenaHistoryPage() {
  const [params, setParams] = useSearchParams()
  const mode = Object.keys(modes).find((key) => key === params.get('mode')) as BattleMode | undefined
  const result = Object.keys(outcomes).find((key) => key === params.get('result')) as Outcome | undefined

  function changeFilter(key: 'mode' | 'result', value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }

  return (
    <div className="column gap-m">
      <div className={styles.filters}>
        <Field as="select" label="Mode" value={mode ?? ''} onChange={(event) => changeFilter('mode', event.target.value)}>
          <option value="">All modes</option>
          {Object.entries(modes).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </Field>
        <Field as="select" label="Outcome" value={result ?? ''} onChange={(event) => changeFilter('result', event.target.value)}>
          <option value="">All outcomes</option>
          {Object.entries(outcomes).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </Field>
      </div>
      <BattleList key={`${mode ?? ''}:${result ?? ''}`} mode={mode} result={result} />
    </div>
  )
}

function BattleList({ mode, result }: { mode?: BattleMode; result?: Outcome }) {
  const { user } = useCurrentUser()
  const [page, setPage] = useState(0)
  const load = useCallback(
    (signal: AbortSignal) => {
      if (!mockArenaEnabled) return arenaService.history({ mode, result, status: 'PLAYED', page, size: pageSize }, signal)
      const battles = mockBattleHistory(user).filter((entry) => (!mode || entry.mode === mode) && (!result || battleSummary(entry, user.id).outcome === result))
      return Promise.resolve(mockPage(battles, page, pageSize))
    },
    [mode, result, page, user],
  )
  const { status, data, errorMessage, reload } = useApiQuery(load)
  const dates = summonerDateFormat(user.timezone, { dateStyle: 'medium', timeStyle: 'short' })

  if (status === 'loading') return <output>Loading battles…</output>
  if (status === 'error') return <ErrorBox message={errorMessage} onRetry={reload} />

  if (data.items.length === 0 && page === 0) {
    return (
      <Panel tone="arena">
        <div className="row gap-xs">
          <ClockCounterClockwiseIcon size={24} aria-hidden="true" />
          <p>{mode || result ? 'No battles match these filters.' : 'Your completed battles will appear here.'}</p>
        </div>
      </Panel>
    )
  }

  return (
    <>
      <ul className={`list-plain ${styles.battles}`} aria-label="Completed battles">
        {data.items.map((battle) => (
          <BattleCard key={battle.id} battle={battle} playerId={user.id} dates={dates} />
        ))}
      </ul>
      <ArenaPagination page={page} totalPages={data.totalPages} onChange={setPage} />
    </>
  )
}

function BattleCard({ battle, playerId, dates }: { battle: Battle; playerId: number; dates: Intl.DateTimeFormat }) {
  const summary = battleSummary(battle, playerId)
  const { outcome, rival, energy, rivalEnergy, trophies } = summary
  const playedAt = battle.playedAt ?? battle.createdAt
  const title = outcome ? outcomes[outcome] : 'Result unavailable'
  const modeLabel = modes[battle.mode]
  const date = dates.format(new Date(playedAt))
  return (
    <li>
      <Panel as="article" tone="arena">
        <div className={styles.battle}>
          <div className={`column gap-3xs ${styles.identity}`}>
            <h2 className={`h4 ${styles.rival}`}>
              <Link to={paths.summoner(rival.username)}>{rival.username}</Link>
            </h2>
            <p className={styles.summary}>
              <span>{modeLabel}</span>
              <span className={styles.outcome} data-outcome={outcome}>
                {title}
              </span>
            </p>
            <time dateTime={playedAt}>{date}</time>
          </div>
          <dl className={styles.score}>
            <div>
              <dt>Final Energy</dt>
              <dd>
                {energy === null || rivalEnergy === null ? (
                  '–'
                ) : (
                  <>
                    <span aria-hidden="true">
                      {energy}–{rivalEnergy}
                    </span>
                    <span className="visually-hidden">
                      {energy} for you, {rivalEnergy} for {rival.username}
                    </span>
                  </>
                )}
              </dd>
            </div>
            <div>
              <dt>Trophies</dt>
              <dd data-change={trophies === null || trophies === 0 ? undefined : trophies > 0 ? 'gain' : 'loss'}>
                {trophies === null ? (
                  <>
                    <span aria-hidden="true">–</span>
                    <span className="visually-hidden">No Trophy change</span>
                  </>
                ) : (
                  formatTrophyDelta(trophies)
                )}
              </dd>
            </div>
          </dl>
          {outcome && (
            <ButtonLink
              className={styles.action}
              to={paths.battle(battle.id)}
              tone="arena"
              icon={<ArrowRightIcon size={18} />}
              aria-label={`View result: ${modeLabel} · ${title} against ${rival.username} on ${date}`}
            >
              View result
            </ButtonLink>
          )}
        </div>
      </Panel>
    </li>
  )
}
