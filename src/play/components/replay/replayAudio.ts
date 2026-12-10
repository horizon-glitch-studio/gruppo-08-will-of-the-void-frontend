import cardRevealed from '@/assets/audio/card-revealed.mp3'
import clashRound from '@/assets/audio/clash-round.mp3'
import energyUp from '@/assets/audio/energy-up.mp3'
import factionAdvantage from '@/assets/audio/faction-advantage.mp3'
import factionDisadvantage from '@/assets/audio/faction-disadvantage.mp3'
import factionEven from '@/assets/audio/faction-even.mp3'
import music from '@/assets/audio/replay-music.mp3'
import voidBegin from '@/assets/audio/void-begin.mp3'
import voidDefeat from '@/assets/audio/void-defeat.mp3'
import voidDraw from '@/assets/audio/void-draw.mp3'
import voidVictory from '@/assets/audio/void-victory.mp3'

/** Short sounds of the replay events (0.8 s each). */
const FEEDBACK = { cardRevealed, factionAdvantage, factionDisadvantage, factionEven, clashRound, energyUp }
/** The voice of the Void, at the start and at the end of the replay. */
const VOICES = { voidBegin, voidVictory, voidDefeat, voidDraw }
const FILES = { ...FEEDBACK, ...VOICES, music }

export type FeedbackSound = keyof typeof FEEDBACK
export type VoiceSound = keyof typeof VOICES
type SoundName = keyof typeof FILES

/** Volume of the music, under the other sounds (1 is their volume). */
const MUSIC_VOLUME = 0.3

/** Sound on or off, kept in this browser only. Off when nothing is saved. */
const STORAGE_KEY = 'wotv.replay.sound'

/** True when sound is on for replays in this browser. */
export function soundSaved() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

/** Saves the choice of sound on or off in this browser. */
export function saveSound(on: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, String(on))
  } catch {
    // Storage blocked: the choice lasts until the page is left
  }
}

/**
 * Plays the sounds of a replay with the Web Audio API (the music volume works on iOS too, and the loop has no gap).
 * The audio output starts at the first `unlock`, which must run inside a press: browsers play nothing before one.
 * Feedback sounds never pile up: one that comes while another feedback sound plays, or while the Void speaks, is skipped.
 * A voice of the Void always plays, and replaces the one speaking.
 */
export function createReplayAudio() {
  let context: AudioContext | undefined
  let musicGain: GainNode | undefined
  let decoder: OfflineAudioContext | undefined
  const decoded = new Map<SoundName, Promise<AudioBuffer | undefined>>()
  /** Decoded sounds, for the feedback sounds, which play now or never. */
  const ready = new Map<SoundName, AudioBuffer>()
  const sources = new Set<AudioBufferSourceNode>()
  // Context times when the last feedback sound and the voice end. Infinity while a voice loads
  let feedbackEnd = 0
  let voiceEnd = 0
  let voice: AudioBufferSourceNode | undefined
  let musicSource: { node: AudioBufferSourceNode; startedAt: number } | undefined
  let musicOffset = 0
  let musicWanted = false
  // Raised by stop: a sound still loading from before does not start
  let generation = 0

  /** Downloads and decodes a sound once. A failure gives undefined: the replay goes on without that sound. */
  function decode(name: SoundName) {
    let sound = decoded.get(name)
    if (!sound) {
      sound = fetch(FILES[name])
        .then((response) => (response.ok ? response.arrayBuffer() : undefined))
        // Decoded without the audio output, so the sounds are ready before the first press. The buffers play in any context
        .then((data) => (data ? (decoder ??= new OfflineAudioContext(2, 1, 44100)).decodeAudioData(data) : undefined))
        .then((buffer) => {
          if (buffer) ready.set(name, buffer)
          return buffer
        })
        .catch(() => undefined)
      decoded.set(name, sound)
    }
    return sound
  }

  function start(output: AudioContext, buffer: AudioBuffer, destination: AudioNode, offset = 0, loop = false) {
    const node = output.createBufferSource()
    node.buffer = buffer
    node.loop = loop
    node.connect(destination)
    node.onended = () => sources.delete(node)
    sources.add(node)
    node.start(0, offset)
    return node
  }

  function pauseMusic(rewind: boolean) {
    musicWanted = false
    if (musicSource && context) {
      const length = musicSource.node.buffer?.duration ?? 1
      musicOffset = (context.currentTime - musicSource.startedAt) % length
      musicSource.node.stop()
      musicSource = undefined
    }
    if (rewind) musicOffset = 0
  }

  function stop() {
    generation++
    musicWanted = false
    for (const node of sources) node.stop()
    sources.clear()
    musicSource = undefined
    voice = undefined
    feedbackEnd = 0
    voiceEnd = 0
  }

  return {
    /** Downloads and decodes the sounds ahead. Allowed before any press: nothing plays. */
    prefetch() {
      for (const name of Object.keys(FILES) as SoundName[]) void decode(name)
    },
    /** Starts the audio output, or resumes it. Call it inside a press. */
    unlock() {
      if (!context) {
        context = new AudioContext()
        musicGain = context.createGain()
        musicGain.gain.value = MUSIC_VOLUME
        musicGain.connect(context.destination)
      }
      if (context.state === 'suspended') void context.resume()
    },
    /** Pauses the audio output, while the page is hidden. */
    suspend: () => void context?.suspend(),
    /** Resumes the audio output when the page is shown again. */
    resume: () => void context?.resume(),
    /** Plays a feedback sound, unless another feedback sound plays, the Void speaks, the page is hidden or the sound is not loaded yet. */
    feedback(name: FeedbackSound) {
      const buffer = ready.get(name)
      if (!context || !buffer || document.hidden) return
      const now = context.currentTime
      if (now < feedbackEnd || now < voiceEnd) return
      start(context, buffer, context.destination)
      feedbackEnd = now + buffer.duration
    },
    /** Plays a voice of the Void as soon as it is loaded. */
    voice(name: VoiceSound) {
      const output = context
      if (!output) return
      const current = generation
      voiceEnd = Infinity
      void decode(name).then((buffer) => {
        if (current !== generation || output !== context) return
        voice?.stop()
        voice = buffer && start(output, buffer, output.destination)
        voiceEnd = buffer ? output.currentTime + buffer.duration : 0
      })
    },
    /** Plays the music on loop, from where it was paused, or from the start. */
    playMusic(fromStart: boolean) {
      const output = context
      if (!output || !musicGain) return
      if (fromStart) pauseMusic(true)
      musicWanted = true
      if (musicSource) return
      const current = generation
      const gain = musicGain
      void decode('music').then((buffer) => {
        if (!buffer || !musicWanted || musicSource || current !== generation || output !== context) return
        const offset = musicOffset % buffer.duration
        musicSource = { node: start(output, buffer, gain, offset, true), startedAt: output.currentTime - offset }
      })
    },
    /** Pauses the music. With `rewind`, it starts again from the beginning. */
    pauseMusic,
    /** Stops every sound at once, and those still loading. */
    stop,
    /** Stops every sound and releases the audio output. A later `unlock` starts a new one. */
    close() {
      stop()
      void context?.close()
      context = undefined
      musicGain = undefined
    },
  }
}
