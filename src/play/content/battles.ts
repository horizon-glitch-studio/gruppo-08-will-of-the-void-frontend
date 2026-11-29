import type { Battle, BattleMode } from '../api/arena'

/** Mode labels shared by the Arena history and result screens. */
export const battleModeLabel = { RANKED: 'Ranked', QUICK: 'Quick', FRIEND: 'Friend' } satisfies Record<BattleMode, string>

/** Outcome labels from the current Summoner's perspective. */
export const battleOutcomeLabel = { WIN: 'Victory', LOSS: 'Defeat', DRAW: 'Draw' }

const trophyDelta = new Intl.NumberFormat('en-US', { signDisplay: 'exceptZero' })

/** Formats a Trophy change with a leading sign when it is nonzero. */
export function formatTrophyDelta(delta: number) {
  return trophyDelta.format(delta)
}

/** Converts the server's side-based outcome to the current Summoner's result. */
export function battleOutcome(outcome: NonNullable<Battle['outcome']>, isChallenger: boolean): keyof typeof battleOutcomeLabel {
  if (outcome === 'DRAW') return 'DRAW'
  return (outcome === 'CHALLENGER_WIN') === isChallenger ? 'WIN' : 'LOSS'
}
