import { useEffect, useMemo, useState } from 'react'
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion'
import type { PlaybackEvent } from '../../replay'
import { soundSaved } from './replayAudio'

export const SPEEDS = [1, 2, 4] as const
export type Speed = (typeof SPEEDS)[number]

/** Time of one step at speed 1×. */
const STEP_MS = 1600
/** Events announced to screen readers during autoplay. The others (a creature sent, a round) are announced only when stepping by hand. */
const ANNOUNCED_WHILE_PLAYING = new Set<PlaybackEvent['type']>(['CLASH_RESOLVED', 'DECK_EXHAUSTED', 'BATTLE_FINISHED'])

/**
 * How many events are shown at each step: one event per step, except creatures sent one after the other
 * (the first two of the battle, or two new ones after both were defeated), which come into the Arena together in one step.
 */
function stepEnds(events: PlaybackEvent[]) {
  const ends = [0]
  events.forEach((event, index) => {
    const together = event.type === 'CARD_DEPLOYED' && events[index - 1]?.type === 'CARD_DEPLOYED'
    if (together) ends[ends.length - 1] = index + 1
    else ends.push(index + 1)
  })
  return ends
}

/**
 * Playback of a replay (the events of playbackEvents): the current step, play and pause, speed, the events shown, and the events for the live region.
 * Space plays and pauses, the arrow keys step (ReplayControls). With reduced motion (system or account setting, updated live) the replay starts paused and Restart does not start it.
 * With sound on (useReplaySound) it also starts paused: audio needs a press, and Play opens the replay with the voice of the Void.
 */
export function useReplayPlayback(events: PlaybackEvent[]) {
  const ends = useMemo(() => stepEnds(events), [events])
  const total = ends.length - 1
  const reduceMotion = usePrefersReducedMotion()
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(() => !reduceMotion && !soundSaved())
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

  /** Number of events shown at this step. */
  const shown = ends[step]
  /** Events of the current step: one, or the creatures sent together. */
  const stepEvents = events.slice(ends[step - 1] ?? 0, shown)
  // Paused or stepping by hand: every step. During autoplay: only the last clash result, deck exhausted or end of the battle
  const important = events.slice(ends[playedFrom], shown).findLast((event) => ANNOUNCED_WHILE_PLAYING.has(event.type))
  const announced = running ? (important ? [important] : []) : stepEvents

  return {
    step,
    total,
    shown,
    running,
    speed,
    /** Time of one step at the current speed, in milliseconds. */
    stepMs: STEP_MS / speed,
    stepEvents,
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
