import { ArrowCounterClockwiseIcon, CaretLeftIcon, CaretRightIcon, ListBulletsIcon, PauseIcon, PlayIcon, SkipForwardIcon } from '@phosphor-icons/react'
import { useEffect, useEffectEvent, useId, type CSSProperties, type ReactNode } from 'react'
import { Drawer } from '@/shared/components/Drawer'
import { IconButton } from '@/shared/components/IconButton'
import { RoundButton } from '@/shared/components/RoundButton'
import { BottomBar } from '../BottomBar'
import type { ReplayPlayback } from './useReplayPlayback'
import styles from './ReplayControls.module.css'

const icon = { size: 24, weight: 'bold' } as const

/** True when an arrow key belongs to what has focus: a field or slider (it moves with arrows), or an open drawer. */
function arrowsTaken(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || target.closest('input, select, textarea, [popover]') !== null)
}

/**
 * Bar at the bottom of the replay: playback controls (play and speed as round buttons, the others as icons),
 * the progress as a range input, and the button of the event log, which opens in a drawer.
 * The left and right arrow keys go to the previous and next step anywhere on the page, except where the arrows already do something.
 */
export function ReplayControls({ playback, log }: { playback: ReplayPlayback; log: ReactNode }) {
  const { step, total, running, speed, goTo, togglePlay, restart, cycleSpeed } = playback
  const rangeId = useId()
  const logId = useId()
  const atEnd = step >= total
  const playLabel = running ? 'Pause' : atEnd ? 'Replay' : 'Play'

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || arrowsTaken(event.target)) return
    if (event.key === 'ArrowLeft' && step > 0) goTo(step - 1)
    else if (event.key === 'ArrowRight' && !atEnd) goTo(step + 1)
    else return
    event.preventDefault()
  })

  useEffect(() => {
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <>
      <BottomBar tone="arena">
        <fieldset className={styles.controls}>
          <legend className="visually-hidden">Replay controls</legend>
          <IconButton className={styles.control} label="Restart" title="Restart" onClick={restart}>
            <ArrowCounterClockwiseIcon {...icon} />
          </IconButton>
          <IconButton className={styles.control} label="Previous step" title="Previous step (←)" aria-keyshortcuts="ArrowLeft" disabled={step === 0} onClick={() => goTo(step - 1)}>
            <CaretLeftIcon {...icon} />
          </IconButton>
          <RoundButton label={playLabel} title={playLabel} onClick={togglePlay}>
            {running ? <PauseIcon size={24} weight="fill" /> : <PlayIcon size={24} weight="fill" />}
          </RoundButton>
          <IconButton className={styles.control} label="Next step" title="Next step (→)" aria-keyshortcuts="ArrowRight" disabled={atEnd} onClick={() => goTo(step + 1)}>
            <CaretRightIcon {...icon} />
          </IconButton>
          <IconButton className={styles.control} label="Skip to result" title="Skip to result" disabled={atEnd} onClick={() => goTo(total)}>
            <SkipForwardIcon {...icon} />
          </IconButton>
          <RoundButton className={styles.speed} label={`Speed ${speed}×`} title="Change speed" onClick={cycleSpeed}>
            {speed}×
          </RoundButton>
        </fieldset>

        <div className={styles.track}>
          {/* A range input, so the progress works with keyboard and screen readers. --range-value paints the fill (forms.css) */}
          <label className="visually-hidden" htmlFor={rangeId}>
            Progress
          </label>
          <input
            id={rangeId}
            className={styles.range}
            type="range"
            min={0}
            max={total}
            value={step}
            style={{ '--range-value': `${total > 0 ? (step / total) * 100 : 0}%` } as CSSProperties}
            aria-valuetext={`Step ${step} of ${total}`}
            onChange={(event) => goTo(Number(event.target.value))}
          />
          <IconButton className={styles.control} popoverTarget={logId} label="Event log" title="Event log">
            <ListBulletsIcon {...icon} />
          </IconButton>
        </div>
      </BottomBar>

      <Drawer id={logId} title="Event log" side="right">
        {log}
      </Drawer>
    </>
  )
}
