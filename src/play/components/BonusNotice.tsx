import { XIcon } from '@phosphor-icons/react'
import { type FocusEvent, useCallback, useEffect, useRef, useState } from 'react'
import { authService, type LoginBonuses } from '@/shared/api/auth'
import { Panel } from '@/shared/components/Panel'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion'
import { takeLoginBonuses } from '@/shared/loginBonuses'
import styles from './BonusNotice.module.css'

/**
 * One request per day of the player, shared by every mount (StrictMode mounts twice, a new login remounts the layout).
 * A tab left open claims again when the day changes: the backend grants the daily bonus once per day in the player's time zone.
 */
let claim: { day: string; bonuses: Promise<LoginBonuses | null> } | undefined

/**
 * The bonuses of the login just done, or else the ones due on this day (the session was already open).
 * Errors are ignored: the next page load or the next day claims again.
 */
function bonusesFor(day: string) {
  const fromLogin = takeLoginBonuses()
  if (fromLogin) claim = { day, bonuses: Promise.resolve(fromLogin) }
  if (claim?.day !== day) claim = { day, bonuses: authService.claimDailyBonus().catch(() => null) }
  return claim.bonuses
}

/** After the notice has shown them, a remount on the same day must not show them again. */
function markShown(day: string) {
  claim = { day, bonuses: Promise.resolve(null) }
}

/** The date in a time zone, as a key (2026-12-02). The browser's own zone if the player's is not known to the browser. */
function dayIn(timeZone: string) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone }).format(Date.now())
  } catch {
    return new Intl.DateTimeFormat('en-CA').format(Date.now())
  }
}

/** Today in the player's time zone: read again every minute and when the tab comes back into view (timers slow down in hidden tabs). */
function useToday(timeZone: string) {
  const [today, setToday] = useState(() => dayIn(timeZone))
  useEffect(() => {
    const update = () => setToday(dayIn(timeZone))
    const timer = setInterval(update, 60_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [timeZone])
  return today
}

const shards = (amount: number) => `+${amount.toLocaleString('en-US')} Shards`

/** Time on screen before the notice closes by itself. The same bonuses stay visible in the Shop history and in the top bar balance. */
const VISIBLE_MS = 8000

/**
 * Shard bonuses received on opening the platform, or later in a tab left open when the day changes: daily and coming back after an absence.
 * Shown once a day, on the first screen that is not immersive (the story waits for the hub), over the top of the page content.
 * It closes after 8 seconds, with its close button or with Escape; the timer pauses while the pointer is over it or the focus is inside it.
 * It fades out, or disappears at once with reduced motion.
 * The box is an <output> (live region, role status): screen readers read it when the text appears.
 */
export function BonusNotice({ hidden }: { hidden: boolean }) {
  const { user, reload } = useCurrentUser()
  const today = useToday(user.timezone)
  const [lines, setLines] = useState<string[]>([])
  // The day already claimed by this notice
  const [doneDay, setDoneDay] = useState<string>()
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const reducedMotion = usePrefersReducedMotion()
  const remaining = useRef(VISIBLE_MS)
  const visible = lines.length > 0 && !hidden

  useEffect(() => {
    if (hidden || doneDay === today) return
    let active = true
    void bonusesFor(today).then((bonuses) => {
      if (!active) return
      setDoneDay(today)
      // The comeback bonus (after 7 days away, game data) gets the line of the Void, then its amount on a line of its own
      const granted = [
        bonuses?.dailyBonus.granted && `Daily bonus: ${shards(bonuses.dailyBonus.amount)}`,
        bonuses?.comebackBonus.granted && 'Seven days. I noticed. Welcome back, Summoner.',
        bonuses?.comebackBonus.granted && `Comeback bonus: ${shards(bonuses.comebackBonus.amount)}`,
      ].filter((line): line is string => typeof line === 'string')
      if (granted.length === 0) return
      markShown(today)
      remaining.current = VISIBLE_MS
      setLeaving(false)
      setLines(granted)
      // The Shard balance in the top bar
      void reload().catch(() => undefined)
    })
    return () => {
      active = false
    }
  }, [hidden, doneDay, today, reload])

  // Removes the notice: at once with reduced motion, otherwise after the fade-out (onAnimationEnd)
  const close = useCallback(() => {
    if (reducedMotion) setLines([])
    else setLeaving(true)
  }, [reducedMotion])

  // Counts down while the notice is on screen, neither hovered nor focused; a pause keeps the time left
  const counting = visible && !leaving && !hovered && !focused
  useEffect(() => {
    if (!counting) return
    const start = Date.now()
    const timer = setTimeout(close, remaining.current)
    return () => {
      clearTimeout(timer)
      remaining.current -= Date.now() - start
    }
  }, [counting, close])

  // Escape closes it from anywhere on the page, without moving the focus
  useEffect(() => {
    if (!visible || leaving) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [visible, leaving, close])

  function onBlur(event: FocusEvent<HTMLElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
  }

  return (
    <output className={`container ${styles.region}`}>
      {visible && (
        <Panel
          tone="shop"
          className={styles.notice}
          data-leaving={leaving || undefined}
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={onBlur}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setLines([])
          }}
        >
          <div className={`row gap-s ${styles.row}`}>
            <ul className={styles.lines}>
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <button type="button" className={styles.close} aria-label="Dismiss" onClick={close}>
              <XIcon size={20} weight="bold" aria-hidden="true" />
            </button>
          </div>
        </Panel>
      )}
    </output>
  )
}
