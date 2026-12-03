import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion'
import type { BattleViewer, ReplayEvent } from '../../replay'

export const SPEEDS = [1, 2, 4] as const
export type Speed = (typeof SPEEDS)[number]

/** Time of one step at speed 1×. */
const STEP_MS = 1200
/** Events announced to screen readers during autoplay. The others (a creature sent, a round) are announced only when stepping by hand. */
const ANNOUNCED_WHILE_PLAYING = new Set<ReplayEvent['type']>(['CLASH_RESOLVED', 'DECK_EXHAUSTED', 'BATTLE_FINISHED'])

/**
 * Playback of a replay: the current step (how many events are shown), play and pause, speed, and the event for the live region.
 * With reduced motion (system or account setting, updated live) the replay starts paused and Restart does not start it.
 */
export function useReplayPlayback(doc: BattleViewer) {
  const total = doc.events.length
  const reduceMotion = usePrefersReducedMotion()
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(!reduceMotion)
  // Step where autoplay last started: during autoplay only the events after it are announced, not one from before
  const [playedFrom, setPlayedFrom] = useState(0)
  const [speed, setSpeed] = useState<Speed>(1)

  const running = playing && step < total
  // One interval runs while the replay plays. When the last step is reached `running` becomes false and the interval stops.
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setStep((current) => Math.min(current + 1, total)), STEP_MS / speed)
    return () => clearInterval(timer)
  }, [running, speed, total])

  function goTo(target: number) {
    setPlaying(false)
    setStep(Math.min(Math.max(target, 0), total))
  }

  function play(from: number) {
    setStep(from)
    setPlayedFrom(from)
    setPlaying(true)
  }

  const lastEvent = step > 0 ? doc.events[step - 1] : undefined
  // Paused or stepping by hand: every step. During autoplay: only the last clash result, deck exhausted or end of the battle
  const announced = running ? doc.events.slice(playedFrom, step).findLast((event) => ANNOUNCED_WHILE_PLAYING.has(event.type)) : lastEvent

  return {
    step,
    total,
    running,
    speed,
    lastEvent,
    announced,
    goTo,
    togglePlay: () => {
      if (step >= total) play(0)
      else if (running) setPlaying(false)
      else play(step)
    },
    restart: () => {
      if (reduceMotion) goTo(0)
      else play(0)
    },
    cycleSpeed: () => setSpeed((current) => SPEEDS[(SPEEDS.indexOf(current) + 1) % SPEEDS.length]),
  }
}

export type ReplayPlayback = ReturnType<typeof useReplayPlayback>
