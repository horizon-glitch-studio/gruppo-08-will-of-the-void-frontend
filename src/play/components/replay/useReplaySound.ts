import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { PlaybackEvent, Side } from '../../replay'
import { createReplayAudio, saveSound, soundSaved, type FeedbackSound, type VoiceSound } from './replayAudio'
import type { ReplayPlayback } from './useReplayPlayback'

/** Feedback sounds that still play while the replay runs at 2× or 4×: the others would only fill the gaps. */
const FAST_SOUNDS = new Set<FeedbackSound>(['factionAdvantage', 'factionDisadvantage', 'factionEven', 'energyUp'])

/** The sound of one step, for the Summoner watching (`mine`): a feedback sound, the voice of the Void at the end, or nothing. */
function stepSound(events: PlaybackEvent[], mine: Side): { feedback: FeedbackSound } | { voice: VoiceSound } | undefined {
  const event = events.at(-1)
  switch (event?.type) {
    case 'CARD_DEPLOYED':
      return { feedback: 'cardRevealed' }
    case 'ADVANTAGE': {
      const winner = event.cards.find((card) => card.advantageApplied)
      return { feedback: !winner ? 'factionEven' : winner.side === mine ? 'factionAdvantage' : 'factionDisadvantage' }
    }
    case 'ROUND_RESOLVED':
      return { feedback: 'clashRound' }
    case 'CLASH_RESOLVED':
      return event.energyAward && event.energyAward.amount > 0 ? { feedback: 'energyUp' } : undefined
    case 'DECK_EXHAUSTED':
      return event.bonusAwardedBySide.A > 0 || event.bonusAwardedBySide.B > 0 ? { feedback: 'energyUp' } : undefined
    case 'BATTLE_FINISHED':
      return { voice: event.winnerSide === 'DRAW' ? 'voidDraw' : event.winnerSide === mine ? 'voidVictory' : 'voidDefeat' }
    default:
      return undefined
  }
}

/**
 * Sound of a replay, off until the player turns it on (the choice is kept in this browser).
 * - Start: the voice of the Void, when the replay plays from the first step.
 * - Music: on loop while the replay plays, lower than the other sounds. It pauses with the replay and while the page is hidden, and stops at the end and when the page is left.
 * - Each step forward, played or stepped by hand: the feedback sound of its event (Energy for either Summoner). At 2× and 4× only the faction advantage and Energy.
 *   A jump of several steps plays nothing.
 * - End: the voice of the Void for victory, defeat or draw, also after a jump to the result.
 * Audio starts only after a press on the page.
 */
export function useReplaySound(playback: ReplayPlayback, mine: Side) {
  const [on, setOn] = useState(soundSaved)
  const [audio] = useState(createReplayAudio)
  const { step, total, running, speed, stepEvents } = playback
  const previous = useRef(step)
  const atStart = step === 0
  const atEnd = step >= total

  useEffect(() => () => audio.close(), [audio])

  // While sound is on: the files download ahead, any press starts the audio output, a hidden page pauses it
  useEffect(() => {
    if (!on) return
    audio.prefetch()
    const unlock = () => audio.unlock()
    const visibility = () => (document.hidden ? audio.suspend() : audio.resume())
    document.addEventListener('click', unlock, true)
    document.addEventListener('keydown', unlock, true)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      document.removeEventListener('click', unlock, true)
      document.removeEventListener('keydown', unlock, true)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [on, audio])

  useEffect(() => {
    if (on && running && atStart) audio.voice('voidBegin')
  }, [on, running, atStart, audio])

  useEffect(() => {
    if (on && running) audio.playMusic(atStart)
    else audio.pauseMusic(atEnd)
  }, [on, running, atStart, atEnd, audio])

  const onStep = useEffectEvent((from: number) => {
    if (!on || step <= from) return
    const sound = stepSound(stepEvents, mine)
    if (!sound) return
    if ('voice' in sound) audio.voice(sound.voice)
    else if (step === from + 1 && (!running || speed === 1 || FAST_SOUNDS.has(sound.feedback))) audio.feedback(sound.feedback)
  })

  useEffect(() => {
    const from = previous.current
    previous.current = step
    onStep(from)
  }, [step])

  return {
    on,
    /** Turns sound on or off. Called by a press, so the audio output can start right away. */
    toggle() {
      if (on) audio.stop()
      else audio.unlock()
      setOn(!on)
      saveSound(!on)
    },
  }
}

export type ReplaySound = ReturnType<typeof useReplaySound>
