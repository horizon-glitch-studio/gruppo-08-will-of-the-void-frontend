import { MeterBar } from '@/shared/components/MeterBar'
import type { ArenaCardState } from '../../replay'

/** Faction advantage of a creature in the current clash, with the bonus it got (from the replay, not a fixed number). */
function relationText(arena: ArenaCardState) {
  const bonus = arena.attack - arena.card.baseAttack
  if (arena.relation === 'prevails') return `Prevails · +${bonus} ATK`
  if (arena.relation === 'overpowered') return 'Overpowered · no bonus'
  if (arena.relation === 'even') return 'Even · no modifier'
  return undefined
}

/** The creature one side has in the Arena: faction advantage, name, faction and rarity, ATK, DEF with its bar. */
export function ReplayCreature({ title, arena }: { title: string; arena: ArenaCardState | undefined }) {
  if (!arena) return <p>{title}: waiting for the first creature…</p>
  const relation = relationText(arena)

  return (
    <article className="column gap-3xs" aria-label={`${title}: ${arena.card.name}`} data-defeated={arena.defeated || undefined}>
      {/* Faction advantage in words, so it does not rely on color */}
      {relation && <p>{relation}</p>}
      <h3 className="h4">{arena.card.name}</h3>
      <p>
        {arena.card.faction} · {arena.card.rarity}
      </p>
      <p>
        ATK {arena.attack}
        {arena.attack !== arena.card.baseAttack && ` (base ${arena.card.baseAttack})`}
      </p>
      <MeterBar value={arena.defense} max={arena.card.baseDefense} />
      <p>
        DEF {arena.defense} / {arena.card.baseDefense}
      </p>
      {arena.defeated && <p>Defeated</p>}
    </article>
  )
}
