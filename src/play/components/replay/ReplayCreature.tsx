import { CardFace } from '@/shared/components/card/CardFace'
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

/** Props of {@link ReplayCreature}. */
interface ReplayCreatureProps {
  /** Caption for screen readers: "Your creature", "Creature of Orion". */
  label: string
  arena: ArenaCardState | undefined
  catalog: CardCatalog
}

/**
 * The creature one side has in the Arena: the card with its current ATK and DEF, the DEF bar and the faction advantage under it.
 * A defeated creature stays in place, faded, until the next one is sent.
 */
export function ReplayCreature({ label, arena, catalog }: ReplayCreatureProps) {
  if (!arena) return <p className={styles.waiting}>Waiting for the first creature…</p>
  const relation = relationText(arena)

  return (
    <figure className={styles.creature} data-defeated={arena.defeated || undefined}>
      <figcaption className="visually-hidden">{label}</figcaption>
      {/* Keyed by deck position: a new creature gets a new image, instead of showing the art of the previous one until its own loads */}
      <CardFace key={arena.card.deckPosition} card={replayCard(arena.card, catalog)} stats={{ attack: arena.attack, defense: arena.defense }} description={false} loading="eager" sizes="20rem" />
      <MeterBar value={arena.defense} max={arena.card.baseDefense} />
      {/* Faction advantage in words, so it does not rely on color. Under the card, so the card does not move when it appears */}
      {relation && <p className={styles.relation}>{relation}</p>}
      {arena.defeated && <p className={styles.defeated}>Defeated</p>}
    </figure>
  )
}
