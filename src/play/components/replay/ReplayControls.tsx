import { Button } from '@/shared/components/Button'
import { BottomBar } from '../BottomBar'
import type { ReplayPlayback } from './useReplayPlayback'

/** Playback controls and progress, in the bar at the bottom of the screen. */
export function ReplayControls({ playback }: { playback: ReplayPlayback }) {
  const { step, total, running, speed, goTo, togglePlay, restart, cycleSpeed } = playback

  return (
    <BottomBar tone="arena">
      <fieldset className="row gap-xs">
        <legend className="visually-hidden">Replay controls</legend>
        <Button tone="arena" onClick={restart}>
          Restart
        </Button>
        <Button tone="arena" disabled={step === 0} onClick={() => goTo(step - 1)}>
          Previous step
        </Button>
        <Button tone="arena" onClick={togglePlay}>
          {running ? 'Pause' : step >= total ? 'Replay' : 'Play'}
        </Button>
        <Button tone="arena" disabled={step >= total} onClick={() => goTo(step + 1)}>
          Next step
        </Button>
        <Button tone="arena" onClick={cycleSpeed}>
          Speed {speed}×
        </Button>
        <Button tone="arena" disabled={step >= total} onClick={() => goTo(total)}>
          Skip to result
        </Button>
      </fieldset>
      {/* A range input, so the progress works with keyboard and screen readers */}
      <label>
        Progress <input type="range" min={0} max={total} value={step} aria-valuetext={`Step ${step} of ${total}`} onChange={(event) => goTo(Number(event.target.value))} />
      </label>
    </BottomBar>
  )
}
