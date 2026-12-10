import { ArrowCounterClockwiseIcon, CaretLeftIcon, CaretRightIcon, ListBulletsIcon, PauseIcon, PlayIcon, SkipForwardIcon, SpeakerHighIcon, SpeakerSlashIcon } from '@phosphor-icons/react'
import { useEffect, useEffectEvent, useId, type CSSProperties, type ReactNode } from 'react'
import { Drawer } from '@/shared/components/Drawer'
import { IconButton } from '@/shared/components/IconButton'
import { RoundButton } from '@/shared/components/RoundButton'
import { BottomBar } from '../BottomBar'
import { soundSaved } from './replayAudio'
import type { ReplayPlayback } from './useReplayPlayback'
import type { ReplaySound } from './useReplaySound'
import styles from './ReplayControls.module.css'

const icon = { size: 24, weight: 'bold' } as const

/**
 * True when the key belongs to what has focus: a field or slider (it moves with arrows), an open drawer,
 * and for Space also a button, link or summary (Space presses it).
 */
function keyTaken(target: EventTarget | null, key: string) {
  if (!(target instanceof HTMLElement)) return false
  const owners = key === ' ' ? 'input, select, textarea, [popover], button, a[href], summary' : 'input, select, textarea, [popover]'
  return target.isContentEditable || target.closest(owners) !== null
}

/** Props of {@link ReplayControls}. */
interface ReplayControlsProps {
  /** Undefined while the replay loads: the bar is shown with every control disabled. */
  playback?: ReplayPlayback
  /** Sound on or off. Undefined while the replay loads: the button shows the saved choice, disabled. */
  sound?: ReplaySound
  /** The event log, for the drawer. */
  log: ReactNode
  /** Id of the side panel of the log, and whether it is open. */
  logPanel: { id: string; open: boolean; onToggle: () => void }
}

/**
 * Bar at the bottom of the replay: playback controls (play and speed as round buttons, the others as icons),
 * the progress as a range input, the Sound button (on or off, kept in this browser) and the event log button: on small screens it opens the log in a drawer,
 * from 76rem it opens and closes the side panel of ReplayViewer (two buttons, each shown at its own width).
 * Keyboard anywhere on the page, except where the key already does something: Space plays and pauses, the left and right arrows go to the previous and next step.
 */
export function ReplayControls({ playback, sound, log, logPanel }: ReplayControlsProps) {
  const { step = 0, total = 0, running = false, speed = 1 } = playback ?? {}
  const disabled = playback === undefined
  const soundOn = sound ? sound.on : soundSaved()
  const goTo = (target: number) => playback?.goTo(target)
  const togglePlay = () => playback?.togglePlay()
  const rangeId = useId()
  const logId = useId()
  const atEnd = step >= total
  const playLabel = running ? 'Pause' : atEnd ? 'Replay' : 'Play'

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (disabled || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || keyTaken(event.target, event.key)) return
    if (event.key === ' ') togglePlay()
    else if (event.key === 'ArrowLeft' && step > 0) goTo(step - 1)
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
        <fieldset className={styles.controls} disabled={disabled}>
          <legend className="visually-hidden">Replay controls</legend>
          <IconButton className={styles.control} label="Restart" title="Restart" onClick={() => playback?.restart()}>
            <ArrowCounterClockwiseIcon {...icon} />
          </IconButton>
          <IconButton className={styles.control} label="Previous step" title="Previous step (←)" aria-keyshortcuts="ArrowLeft" disabled={step === 0} onClick={() => goTo(step - 1)}>
            <CaretLeftIcon {...icon} />
          </IconButton>
          <RoundButton label={playLabel} title={`${playLabel} (Space)`} aria-keyshortcuts="Space" onClick={togglePlay}>
            {running ? <PauseIcon size={24} weight="fill" /> : <PlayIcon size={24} weight="fill" />}
          </RoundButton>
          <IconButton className={styles.control} label="Next step" title="Next step (→)" aria-keyshortcuts="ArrowRight" disabled={atEnd} onClick={() => goTo(step + 1)}>
            <CaretRightIcon {...icon} />
          </IconButton>
          <IconButton className={styles.control} label="Skip to result" title="Skip to result" disabled={atEnd} onClick={() => goTo(total)}>
            <SkipForwardIcon {...icon} />
          </IconButton>
          <RoundButton className={styles.speed} label={`Speed ${speed}×`} title="Change speed" onClick={() => playback?.cycleSpeed()}>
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
            disabled={disabled}
            onChange={(event) => goTo(Number(event.target.value))}
          />
          <IconButton className={styles.control} label="Sound" title={soundOn ? 'Turn sound off' : 'Turn sound on'} aria-pressed={soundOn} disabled={disabled} onClick={() => sound?.toggle()}>
            {soundOn ? <SpeakerHighIcon {...icon} /> : <SpeakerSlashIcon {...icon} />}
          </IconButton>
          <IconButton className={`${styles.control} ${styles.logDrawer}`} popoverTarget={logId} label="Event log" title="Event log" disabled={disabled}>
            <ListBulletsIcon {...icon} />
          </IconButton>
          <IconButton
            className={`${styles.control} ${styles.logPanel}`}
            label="Event log"
            title={logPanel.open ? 'Hide event log' : 'Show event log'}
            aria-expanded={logPanel.open}
            aria-controls={logPanel.id}
            disabled={disabled}
            onClick={logPanel.onToggle}
          >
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
