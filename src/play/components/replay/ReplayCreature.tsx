import { useEffect, useState, type ReactNode } from 'react'
import { MeterBar } from '@/shared/components/MeterBar'
import { CardFace } from '@/shared/components/card/CardFace'
import { CardFlip } from '@/shared/components/card/CardFlip'
import type { ArenaCardState } from '../../replay'
import { NumberPop } from './NumberPop'
import { replayCard, type CardCatalog } from './replayCards'
import styles from './ReplayCreature.module.css'

/**
 * A creature just drawn: it comes into the Arena face down (rising a little as it fades in), stays so for `delay` milliseconds, then turns over
 * (a fade with reduced motion, see CardFlip).
 */
function DrawnCard({ delay, children }: { delay: number; children: ReactNode }) {
  const [revealed, setRevealed] = useState(false)
  // The delay of when the card came in: a change of speed while it waits does not restart the wait
  const [wait] = useState(delay)
  useEffect(() => {
    const timer = setTimeout(() => setRevealed(true), wait)
    return () => clearTimeout(timer)
  }, [wait])
  return (
    <CardFlip className={styles.drawn} revealed={revealed} backSizes="12.5rem">
      {children}
    </CardFlip>
  )
}

/** DEF bar with the value beside it, current / at deployment. Hidden from screen readers: the card stat already says it ("Defense 5 of 13"). */
function DefenseBar({ defense, max }: { defense?: number; max?: number }) {
  return (
    <div className={styles.defense}>
      <MeterBar className={styles.meter} value={defense ?? 0} max={max ?? 1} />
      <span className={styles.value} data-empty={max === undefined || undefined} aria-hidden="true">
        <NumberPop value={defense}>{defense ?? '–'}</NumberPop>/{max ?? '–'}
      </span>
    </div>
  )
}

/** Props of {@link ReplayCreature}. */
interface ReplayCreatureProps {
  /** Caption for screen readers: "Your creature", "Creature of Orion". */
  label: string
  arena: ArenaCardState | undefined
  catalog: CardCatalog
  /** How long a card just drawn stays face down before it turns, in milliseconds. */
  revealDelay: number
  /** Damage of the round just shown, with the sequence of its event: the number floats up over the card once for each round. */
  hit?: { sequence: number; damage: number }
  /** The creature that left the Arena at this step (defeated, at the end of the clash): it moves down a little and fades out over the empty slot. */
  leaving?: ArenaCardState
}

/**
 * The creature one side has in the Arena: the card with its current ATK and DEF (turning over when drawn), the DEF bar with its value under it. The faction advantage is in the middle of the Arena (ReplayAdvantage).
 * The damage of a round floats up over the card and fades. A creature defeated in a round fades and turns gray with "Defeated" over it;
 * when the clash ends it moves down a little and fades out, and appears on the defeated pile (ReplayPiles).
 * With no creature (before the first one, or between a defeat and the next one) an empty slot and an empty bar keep the layout still.
 */
export function ReplayCreature({ label, arena, catalog, revealDelay, hit, leaving }: ReplayCreatureProps) {
  if (!arena) {
    return (
      <div className={styles.creature}>
        <div className={styles.slot}>
          <span className={styles.outline} />
          {leaving && (
            <div key={leaving.card.deckPosition} className={styles.leaving} aria-hidden="true">
              <CardFace card={replayCard(leaving.card, catalog)} stats={{ attack: leaving.attack, defense: leaving.defense }} description={false} loading="eager" sizes="20rem" />
            </div>
          )}
        </div>
        <DefenseBar />
        <span className="visually-hidden">{label}: none in the Arena</span>
      </div>
    )
  }

  return (
    <figure className={styles.creature} data-defeated={arena.defeated || undefined}>
      <figcaption className="visually-hidden">{label}</figcaption>
      {/* Keyed by deck position: a new creature turns over from face down, with its own image (not the art of the previous one) */}
      <div className={styles.card}>
        <DrawnCard key={arena.card.deckPosition} delay={revealDelay}>
          <CardFace card={replayCard(arena.card, catalog)} stats={{ attack: arena.attack, defense: arena.defense }} description={false} loading="eager" sizes="20rem" />
        </DrawnCard>
        {/* Over the faded card, so it takes no line of its own */}
        {arena.defeated && <p className={`glass ${styles.defeated}`}>Defeated</p>}
        {/* Decorative: the sentence of the step and the DEF say it. Keyed by the round, so the number floats again at each one */}
        {hit && hit.damage > 0 && (
          <span key={hit.sequence} className={styles.damage} aria-hidden="true">
            −{hit.damage}
          </span>
        )}
      </div>
      <DefenseBar defense={arena.defense} max={arena.card.baseDefense} />
    </figure>
  )
}
