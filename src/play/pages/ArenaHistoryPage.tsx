import { ArrowRightIcon, ClockCounterClockwiseIcon } from '@phosphor-icons/react'
import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { Button, ButtonLink } from '@/shared/components/Button'
import { Skeleton, SkeletonBlock, SkeletonPanel, SkeletonText, SkeletonList } from '@/shared/components/Loading'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { Panel } from '@/shared/components/Panel'
import { formatDateTime } from '@/shared/dates'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { arenaService, type Battle, type BattleMode } from '../api/arena'
import { mockArenaEnabled, mockBattleHistory, mockPage } from '../api/mock/arena'
import { Pagination } from '../components/Pagination'
import { battleOutcome, formatTrophyDelta } from '../content/battles'
import { useBackToHere } from '../hooks/usePageMeta'
import { useUrlParams } from '../hooks/useUrlParams'
import { battleModeLabel, battleOutcomeLabel } from '../labels'
import { paths } from '../routes/paths'
import styles from './ArenaHistoryPage.module.css'

const pageSize = 6

type Outcome = ReturnType<typeof battleOutcome>

const MODES = ['RANKED', 'QUICK', 'FRIEND'] as const satisfies readonly BattleMode[]
const OUTCOMES = ['WIN', 'LOSS', 'DRAW'] as const satisfies readonly Outcome[]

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
  const [params, update] = useUrlParams()
  const mode = MODES.find((key) => key === params.get('mode'))
  const result = OUTCOMES.find((key) => key === params.get('result'))

  function changeFilter(key: 'mode' | 'result', value: string) {
    update({ [key]: value || undefined })
  }

  return (
    <div className="column gap-m">
      <div className={styles.filters}>
        <Field as="select" label="Mode" value={mode ?? ''} onChange={(event) => changeFilter('mode', event.target.value)}>
          <option value="">All modes</option>
          {MODES.map((key) => (
            <option key={key} value={key}>
              {battleModeLabel(key)}
            </option>
          ))}
        </Field>
        <Field as="select" label="Outcome" value={result ?? ''} onChange={(event) => changeFilter('result', event.target.value)}>
          <option value="">All outcomes</option>
          {OUTCOMES.map((key) => (
            <option key={key} value={key}>
              {battleOutcomeLabel(key)}
            </option>
          ))}
        </Field>
        {(mode || result) && (
          <Button tone="arena" className={styles.clear} onClick={() => update({ mode: undefined, result: undefined })}>
            Clear filters
          </Button>
        )}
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
  const backHere = useBackToHere()

  return (
    <Skeleton loading={status === 'loading'} label="Loading battles…" className="column gap-m" fallback={<BattleListSkeleton />}>
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
      {renderBattles()}
    </Skeleton>
  )

  function renderBattles() {
    if (!data) return null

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
            <BattleCard key={battle.id} battle={battle} playerId={user.id} timeZone={user.timezone} backHere={backHere} />
          ))}
        </ul>
        <Pagination page={page} totalPages={data.totalPages} tone="arena" onChange={setPage} />
      </>
    )
  }
}

function BattleCard({ battle, playerId, timeZone, backHere }: { battle: Battle; playerId: number; timeZone: string; backHere: ReturnType<typeof useBackToHere> }) {
  const summary = battleSummary(battle, playerId)
  const { outcome, rival, energy, rivalEnergy, trophies } = summary
  const playedAt = battle.playedAt ?? battle.createdAt
  const title = outcome ? battleOutcomeLabel(outcome) : 'Result unavailable'
  const modeLabel = battleModeLabel(battle.mode)
  const date = formatDateTime(playedAt, timeZone)
  return (
    <li>
      <Panel as="article" tone="arena">
        <div className={styles.battle}>
          <div className={`column gap-3xs ${styles.identity}`}>
            <h2 className={`h4 ${styles.rival}`}>
              <Link to={paths.summoner(rival.username)} state={backHere}>
                {rival.username}
              </Link>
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
              <dd>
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

/** Placeholder of the battle list, in the real elements: the score labels and the action are known, the rest are pills. */
function BattleListSkeleton() {
  return (
    <SkeletonList count={4} className={`list-plain ${styles.battles}`}>
      <SkeletonPanel>
        <div className={styles.battle}>
          <div className={`column gap-3xs ${styles.identity}`}>
            <h2 className={`h4 ${styles.rival}`}>
              <SkeletonBlock width="10rem" />
            </h2>
            <SkeletonText className={styles.summary} width="9rem" />
            <SkeletonBlock width="8rem" />
          </div>
          <dl className={styles.score}>
            <div>
              <dt>Final Energy</dt>
              <SkeletonText as="dd" width="3rem" />
            </div>
            <div>
              <dt>Trophies</dt>
              <SkeletonText as="dd" width="2rem" />
            </div>
          </dl>
          <SkeletonBlock shape="button" label="View result" className={styles.action} />
        </div>
      </SkeletonPanel>
    </SkeletonList>
  )
}
