import { LightningIcon, TrophyIcon, UsersThreeIcon } from '@phosphor-icons/react'
import { useCallback, useEffect } from 'react'
import { useParams } from 'react-router'
import { arenaService } from '@/play/api/arena'
import { mockArenaEnabled, mockBattleResult } from '@/play/api/mock/arena'
import { ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Panel } from '@/shared/components/Panel'
import { MeterBar } from '@/shared/components/MeterBar'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { RematchPanel } from '../components/RematchPanel'
import { battleOutcome, formatTrophyDelta } from '../content/battles'
import { battleEndReasonLabel, battleModeLabel } from '../labels'
import { paths } from '../routes/paths'

import styles from './ArenaBattlePage.module.css'

const verdict = { WIN: 'The Void remembers your victory', LOSS: 'The Void remembers your defeat', DRAW: 'The Void remembers a draw' } as const
// The same icons as the modes in Fight
const MODE_ICONS = { RANKED: TrophyIcon, QUICK: LightningIcon, FRIEND: UsersThreeIcon } as const

/**
 * One Summoner of the result: name, final Energy in large type, the Energy bar up to the win threshold (written next to the mode).
 * You on the left; the opponent on the right, mirrored (the bar fills from the outer edge).
 */
function Summoner({ side, name, energy, threshold }: { side: 'you' | 'opponent'; name: string; energy: number; threshold: number }) {
  return (
    <div className={styles.player} data-side={side}>
      <p className={styles.name}>
        {side === 'you' ? (
          'You'
        ) : (
          <>
            <span className="visually-hidden">Opponent: </span>
            {name}
          </>
        )}
      </p>
      <p className={styles.energy}>
        {energy}
        <span className="visually-hidden"> Energy</span>
      </p>
      <MeterBar className={styles.meter} value={energy} max={threshold} />
    </div>
  )
}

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

  if (status === 'loading') return <output>Loading…</output>
  if (status === 'error') return <ErrorBox message={errorMessage} onRetry={reload} />

  const isChallenger = result.challenger.player.id === user.id
  const mine = isChallenger ? result.challenger : result.opponent
  const theirs = isChallenger ? result.opponent : result.challenger
  const outcome = battleOutcome(result.outcome, isChallenger)
  const delta = mine.trophiesDelta
  // A rematch only exists after Quick and Friend matches: the backend refuses it in Ranked (REMATCH_NOT_ALLOWED).
  const canRematch = !sample && (result.mode === 'QUICK' || result.mode === 'FRIEND')

  const ModeIcon = MODE_ICONS[result.mode]
  const trophies = ranked && delta !== null
  const reward = !ranked ? 'No reward' : delta === null ? 'No change' : `${formatTrophyDelta(delta)} Trophies`

  return (
    <section aria-labelledby="battle-verdict" className={`column gap-m ${styles.result}`}>
      <Panel tone="arena">
        <div className={styles.outcome} data-outcome={outcome}>
          <p className={styles.mode}>
            <ModeIcon size={16} weight="bold" aria-hidden="true" />
            {battleModeLabel(result.mode)} · win at {result.winThreshold}
          </p>
          <h2 id="battle-verdict">{verdict[outcome]}</h2>
          <div className={styles.players}>
            <Summoner side="you" name={mine.player.username} energy={mine.energy} threshold={result.winThreshold} />
            <span className={styles.versus} aria-hidden="true">
              VS
            </span>
            <Summoner side="opponent" name={theirs.player.username} energy={theirs.energy} threshold={result.winThreshold} />
          </div>
          <dl className={styles.facts}>
            {result.endReason && (
              <div>
                <dt>End reason</dt>
                <dd>{battleEndReasonLabel(result.endReason)}</dd>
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
