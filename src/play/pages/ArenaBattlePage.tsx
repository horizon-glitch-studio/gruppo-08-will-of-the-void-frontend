import { LightningIcon, TrophyIcon, UsersThreeIcon } from '@phosphor-icons/react'
import { useCallback, useEffect } from 'react'
import { useParams } from 'react-router'
import { arenaService, type BattleResult } from '@/play/api/arena'
import { mockArenaEnabled, mockBattleResult } from '@/play/api/mock/arena'
import { ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Skeleton, SkeletonBlock, SkeletonPanel, SkeletonText } from '@/shared/components/Loading'
import { Panel } from '@/shared/components/Panel'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { BattleSummoners, BattleSummonersSkeleton } from '../components/BattleSummoners'
import { RematchPanel } from '../components/RematchPanel'
import { battleOutcome, formatTrophyDelta } from '../content/battles'
import { battleEndReasonLabel, battleModeLabel } from '../labels'
import { paths } from '../routes/paths'

import styles from './ArenaBattlePage.module.css'

const verdict = { WIN: 'The Void remembers your victory', LOSS: 'The Void remembers your defeat', DRAW: 'The Void remembers a draw' } as const
// The same icons as the modes in Fight
const MODE_ICONS = { RANKED: TrophyIcon, QUICK: LightningIcon, FRIEND: UsersThreeIcon } as const

/** Battle result screen: the outcome with end reason, reward, replay link and, in Ranked, the leaderboard link, then the rematch in Quick and Friend. Over the Arena image, as the replay. */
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
    // A rematch only exists after Quick and Friend matches: the backend refuses it in Ranked (REMATCH_NOT_ALLOWED).
    const canRematch = !sample && (battle.mode === 'QUICK' || battle.mode === 'FRIEND')

    const ModeIcon = MODE_ICONS[battle.mode]
    const trophies = ranked && delta !== null
    const reward = !ranked ? 'No reward' : delta === null ? 'No change' : `${formatTrophyDelta(delta)} Trophies`

    return (
      <section aria-labelledby="battle-verdict" className={`column gap-m ${styles.result}`}>
        <Panel tone="arena">
          <div className={styles.outcome} data-outcome={outcome}>
            <p className={styles.mode}>
              <ModeIcon size={16} weight="bold" aria-hidden="true" />
              {battleModeLabel(battle.mode)} · win at {battle.winThreshold}
            </p>
            <h2 id="battle-verdict">{verdict[outcome]}</h2>
            <BattleSummoners
              you={{ name: mine.player.username, avatar: mine.player.avatar, energy: mine.energy }}
              opponent={{ name: theirs.player.username, avatar: theirs.player.avatar, energy: theirs.energy }}
              threshold={battle.winThreshold}
            />
            <dl className={styles.facts}>
              {battle.endReason && (
                <div>
                  <dt>End reason</dt>
                  <dd>{battleEndReasonLabel(battle.endReason)}</dd>
                </div>
              )}
              <div>
                <dt>Reward</dt>
                <dd className={styles.reward}>
                  {trophies && <TrophyIcon size={18} weight="bold" aria-hidden="true" />}
                  {reward}
                </dd>
              </div>
            </dl>
            {sample && <p className={styles.note}>Sample battle result.</p>}
            {(!sample || ranked) && (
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
              </div>
            )}
          </div>
        </Panel>

        {canRematch && (
          <section aria-labelledby="battle-rematch" className={`glass ${styles.box}`}>
            <RematchPanel headingId="battle-rematch" battleId={battleId} opponentName={theirs.player.username} />
          </section>
        )}
      </section>
    )
  }
}

/** Placeholder of the result in its real layout: the VS, the fact labels and the replay action are known, the rest are pills. */
function BattleResultSkeleton() {
  return (
    <div className={`column gap-m ${styles.result}`}>
      <SkeletonPanel>
        <div className={styles.outcome}>
          <SkeletonText className={styles.mode} width="10rem" />
          {/* Two lines: the verdict wraps on phones */}
          <h2 className={styles.verdictSkeleton}>
            <SkeletonBlock width="12rem" />
            <SkeletonBlock width="8rem" />
          </h2>
          <BattleSummonersSkeleton />
          <dl className={styles.facts}>
            <div>
              <dt>End reason</dt>
              <SkeletonText as="dd" width="8rem" />
            </div>
            <div>
              <dt>Reward</dt>
              <SkeletonText as="dd" width="6rem" />
            </div>
          </dl>
          <div className={`row gap-s ${styles.actions}`}>
            <SkeletonBlock shape="button" label="Watch replay" />
          </div>
        </div>
      </SkeletonPanel>
    </div>
  )
}
