import { useCallback, useEffect } from 'react'
import { useParams } from 'react-router'
import { arenaService } from '@/play/api/arena'
import { mockArenaEnabled, mockBattleResult } from '@/play/api/mock/arena'
import { ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Panel } from '@/shared/components/Panel'
import { Stat } from '@/shared/components/Stat'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { battleOutcome, formatTrophyDelta } from '../content/battles'
import { battleModeLabel } from '../labels'
import { RematchPanel } from '../components/RematchPanel'
import { paths } from '../routes/paths'

import styles from './ArenaBattlePage.module.css'
const verdict = { WIN: 'The Void remembers your victory', LOSS: 'The Void remembers your defeat', DRAW: 'The Void remembers a draw' } as const

function formatEndReason(reason: string | null) {
  if (!reason) return '–'
  const words = reason.toLowerCase().replaceAll('_', ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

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

  if (status === 'loading') return <output>Loading…</output>
  if (status === 'error') return <ErrorBox message={errorMessage} onRetry={reload} />

  const isChallenger = result.challenger.player.id === user.id
  const mine = isChallenger ? result.challenger : result.opponent
  const theirs = isChallenger ? result.opponent : result.challenger
  const outcome = battleOutcome(result.outcome, isChallenger)
  const delta = mine.trophiesDelta
  // A rematch only exists after Quick and Friend matches: the backend refuses it in Ranked (REMATCH_NOT_ALLOWED).
  const canRematch = !sample && (result.mode === 'QUICK' || result.mode === 'FRIEND')

  return (
    <section aria-labelledby="battle-verdict" className={`column gap-m ${styles.result}`}>
      <Panel tone="arena" className={styles.panel}>
        <div className="column gap-s">
          <header className={styles.hero} data-outcome={outcome}>
            <p className={styles.mode}>{battleModeLabel(result.mode)}</p>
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
              <dd>{formatEndReason(result.endReason)}</dd>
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
      {/* STYLE: rematch, only in Quick and Friend. It plays at once when the opponent has a defense deck,
        otherwise it becomes a challenge that the opponent has to accept (shown in Pending challenges). */}
      {canRematch && <RematchPanel battleId={battleId} opponentName={theirs.player.username} />}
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
