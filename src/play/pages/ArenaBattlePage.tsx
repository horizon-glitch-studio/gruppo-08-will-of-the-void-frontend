import { useCallback, useEffect } from 'react'
import { useParams } from 'react-router'
import { arenaService, type BattleResult } from '@/play/api/arena'
import { mockArenaEnabled, mockBattleResult } from '@/play/api/mock/arena'
import { ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Skeleton, SkeletonBlock, SkeletonPanel } from '@/shared/components/Loading'
import { Panel } from '@/shared/components/Panel'
import { Stat } from '@/shared/components/Stat'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { battleOutcome, formatTrophyDelta } from '../content/battles'
import { battleEndReasonLabel, battleModeLabel } from '../labels'
import { paths } from '../routes/paths'

import styles from './ArenaBattlePage.module.css'
const verdict = { WIN: 'The Void remembers your victory', LOSS: 'The Void remembers your defeat', DRAW: 'The Void remembers a draw' } as const

/** Battle result screen. */
export function ArenaBattlePage() {
  const { battleId = '' } = useParams()
  const { user, reload: reloadUser } = useCurrentUser()

  const mockUser = mockArenaEnabled && battleId.startsWith('-') ? user : undefined
  const sample = mockUser !== undefined
  const load = useCallback(
    (signal: AbortSignal) => {
      const fixture = mockUser ? mockBattleResult(mockUser, battleId) : undefined
      return fixture ? Promise.resolve(fixture) : arenaService.result(battleId, signal)
    },
    [battleId, mockUser],
  )
  const { status, data: result, errorMessage, reload } = useApiQuery(load)

  const ranked = status === 'success' && result.mode === 'RANKED'

  useEffect(() => {
    if (ranked && !sample) void reloadUser().catch(() => undefined)
  }, [ranked, reloadUser, sample])

  return (
    <Skeleton loading={status === 'loading'} label="Loading the battle result…" fallback={<BattleResultSkeleton />}>
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
      {status === 'success' && renderResult(result)}
    </Skeleton>
  )

  function renderResult(battle: BattleResult) {
    const isChallenger = battle.challenger.player.id === user.id
    const mine = isChallenger ? battle.challenger : battle.opponent
    const theirs = isChallenger ? battle.opponent : battle.challenger
    const outcome = battleOutcome(battle.outcome, isChallenger)
    const delta = mine.trophiesDelta

    return (
      <section aria-labelledby="battle-verdict" className={`column gap-m ${styles.result}`}>
        <Panel tone="arena" className={styles.panel}>
          <div className="column gap-s">
            <header className={styles.hero} data-outcome={outcome}>
              <p className={styles.mode}>{battleModeLabel(battle.mode)}</p>
              <h2 id="battle-verdict">{verdict[outcome]}</h2>
              <p className={styles.opponent}>vs. {theirs.player.username}</p>
              <div className={styles.scores}>
                <Stat label="Your Energy" value={mine.energy} />
                <span className={styles.versus} aria-hidden="true">
                  VS
                </span>
                <Stat label="Opponent Energy" value={theirs.energy} />
              </div>
            </header>
            <dl className={styles.facts}>
              <div>
                <dt>End reason</dt>
                <dd>{battle.endReason ? battleEndReasonLabel(battle.endReason) : '–'}</dd>
              </div>
              <div>
                <dt>Trophies</dt>
                <dd>{ranked && delta !== null ? formatTrophyDelta(delta) : 'No change'}</dd>
              </div>
              <div>
                <dt>Match rewards</dt>
                <dd>{ranked ? 'Season participation recorded' : 'No Shards or Trophies'}</dd>
              </div>
            </dl>
            <p className={styles.note}>{sample ? 'Sample battle result.' : 'Both Summoners started at 0 Energy. The server shuffled and simulated the match without player decisions.'}</p>
          </div>
        </Panel>
        <div className={`row gap-s ${styles.actions}`}>
          {!sample && (
            <ButtonLink to={paths.replay(battleId)} variant="primary" tone="arena">
              Watch replay
            </ButtonLink>
          )}
          {ranked && (
            <ButtonLink to={paths.leaderboard} tone="arena">
              View leaderboard
            </ButtonLink>
          )}
          <ButtonLink to={paths.battleHistory} tone="arena">
            Battle history
          </ButtonLink>
        </div>
      </section>
    )
  }
}

function BattleResultSkeleton() {
  return (
    <div className={`column gap-m ${styles.result}`}>
      <SkeletonPanel className={styles.panel}>
        <div className="column gap-s">
          <div className={styles.hero}>
            <SkeletonBlock width="7rem" />
            <SkeletonBlock shape="heading" width="min(100%, 22rem)" />
            <SkeletonBlock width="7rem" />
            <div className={styles.scores}>
              <SkeletonBlock shape="control" width="6rem" />
              <SkeletonBlock width="1.5rem" />
              <SkeletonBlock shape="control" width="6rem" />
            </div>
          </div>
          <div className={styles.facts}>
            {['reason', 'trophies', 'rewards'].map((fact) => (
              <div className="column gap-xs" key={fact}>
                <SkeletonBlock width="5rem" />
                <SkeletonBlock width="7rem" />
              </div>
            ))}
          </div>
          <SkeletonBlock width="65%" />
        </div>
      </SkeletonPanel>
      <div className={`row gap-s ${styles.actions}`}>
        <SkeletonBlock shape="button" width="8rem" />
        <SkeletonBlock shape="button" width="8rem" />
      </div>
    </div>
  )
}
