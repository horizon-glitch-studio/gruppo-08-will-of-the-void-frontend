import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { SkeletonBlock } from '@/shared/components/Loading'

interface ArenaRefreshOpponentsProps {
  /** The list is not loaded yet: a placeholder with the real label. */
  loading?: boolean
  /** The refresh, or the reload after it, is running. */
  pending?: boolean
  disabled?: boolean
  /** Seconds until the next refresh is allowed; 0 when it is. */
  secondsLeft?: number
  errorMessage?: string
  onRefresh?: () => void
}

/** Refresh opponents button of Quick and Ranked, beside the "Choose an opponent" heading, with the countdown under it. */
export function ArenaRefreshOpponents({ loading = false, pending = false, disabled = false, secondsLeft = 0, errorMessage, onRefresh }: ArenaRefreshOpponentsProps) {
  if (loading) return <SkeletonBlock shape="button" label="Refresh opponents" />
  return (
    <div className="column gap-2xs">
      <Button tone="arena" pending={pending} disabled={disabled || secondsLeft > 0} onClick={onRefresh}>
        {pending ? 'The Void is searching…' : 'Refresh opponents'}
      </Button>
      {/* A paragraph, not an output: a live region would be read aloud every second */}
      {secondsLeft > 0 && <p>Refresh available in {secondsLeft} seconds</p>}
      {errorMessage && <ErrorBox message={errorMessage} />}
    </div>
  )
}
