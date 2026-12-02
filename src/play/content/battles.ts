import type { Battle } from '../api/arena'

const trophyDelta = new Intl.NumberFormat('en-US', { signDisplay: 'exceptZero' })

/** Formats a Trophy change with a leading sign when it is nonzero. */
export function formatTrophyDelta(delta: number) {
  return trophyDelta.format(delta)
}

/** Converts the server's side-based outcome to the current Summoner's result. */
export function battleOutcome(outcome: NonNullable<Battle['outcome']>, isChallenger: boolean): 'WIN' | 'LOSS' | 'DRAW' {
  if (outcome === 'DRAW') return 'DRAW'
  return (outcome === 'CHALLENGER_WIN') === isChallenger ? 'WIN' : 'LOSS'
}
