import { useEffect, useState, type ReactNode } from 'react'
import { CardFace } from '@/shared/components/card/CardFace'
import { CardFlip } from '@/shared/components/card/CardFlip'
import { MeterBar } from '@/shared/components/MeterBar'
import type { ArenaCardState } from '../../replay'
import { replayCard, type CardCatalog } from './replayCards'
import styles from './ReplayCreature.module.css'

/** Faction advantage of a creature in the current clash, with the bonus it got (from the replay, not a fixed number). */
function relationText(arena: ArenaCardState) {
  const bonus = arena.attack - arena.card.baseAttack
  if (arena.relation === 'prevails') return `Prevails · +${bonus} ATK`
  if (arena.relation === 'overpowered') return 'Overpowered · no bonus'
  if (arena.relation === 'even') return 'Even · no modifier'
  return undefined
}

/**
 * A creature just drawn: it comes into the Arena face down, stays so for `delay` milliseconds, then turns over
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
  return <CardFlip revealed={revealed}>{children}</CardFlip>
}

/** DEF bar with the value beside it, current / at deployment. Hidden from screen readers: the card stat already says it ("Defense 5 of 13"). */
function DefenseBar({ defense, max }: { defense?: number; max?: number }) {
  return (
    <div className={styles.defense}>
      <MeterBar className={styles.meter} value={defense ?? 0} max={max ?? 1} />
      <span className={styles.value} data-empty={max === undefined || undefined} aria-hidden="true">
        {defense ?? '–'} / {max ?? '–'}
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
}

/**
 * The creature one side has in the Arena: the card with its current ATK and DEF (turning over when drawn), the DEF bar with its value and the faction advantage under it.
 * A creature defeated in a round fades, until the clash ends and it moves to the defeated pile.
 * With no creature (before the first one, or between a defeat and the next one) an empty slot and an empty bar keep the layout still.
 */
export function ReplayCreature({ label, arena, catalog, revealDelay }: ReplayCreatureProps) {
  if (!arena) {
    return (
      <div className={styles.creature}>
        <div className={styles.slot}>
          <span className={styles.outline} />
        </div>
        <DefenseBar />
        <span className="visually-hidden">{label}: none in the Arena</span>
      </div>
    )
  }
  const relation = relationText(arena)

  return (
    <figure className={styles.creature} data-defeated={arena.defeated || undefined}>
      <figcaption className="visually-hidden">{label}</figcaption>
      {/* Keyed by deck position: a new creature turns over from face down, with its own image (not the art of the previous one) */}
      <DrawnCard key={arena.card.deckPosition} delay={revealDelay}>
        <CardFace card={replayCard(arena.card, catalog)} stats={{ attack: arena.attack, defense: arena.defense }} description={false} loading="eager" sizes="20rem" />
      </DrawnCard>
      <DefenseBar defense={arena.defense} max={arena.card.baseDefense} />
      {/* Faction advantage in words, so it does not rely on color. Under the card, so the card does not move when it appears */}
      {relation && <p className={styles.relation}>{relation}</p>}
      {arena.defeated && <p className={styles.defeated}>Defeated</p>}
    </figure>
  )
}
