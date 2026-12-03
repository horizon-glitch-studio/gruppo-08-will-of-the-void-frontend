import type { CSSProperties } from 'react'
import { FactionIcon } from '@/shared/components/FactionIcon'
import { factionKey } from '@/shared/factions'
import type { ArenaCardState } from '../../replay'
import { replayCard, type CardCatalog } from './replayCards'
import styles from './ReplayAdvantage.module.css'

/** Props of {@link ReplayAdvantage}. */
interface ReplayAdvantageProps {
  opponent: ArenaCardState | undefined
  you: ArenaCardState | undefined
  opponentName: string
  catalog: CardCatalog
}

/**
 * One faction of the pair, as its icon: lifted with a glow when it prevails, faded when it is overpowered.
 * Decorative, the sentence under it names the factions; the name stands in for the icon of a faction the app does not know.
 */
function Faction({ name, result }: { name: string; result?: 'wins' | 'loses' }) {
  const key = factionKey(name)
  return (
    <span className={styles.faction} data-result={result} style={key ? ({ '--_faction': `var(--color-${key})` } as CSSProperties) : undefined}>
      {key ? <FactionIcon faction={key} size={32} /> : name}
    </span>
  )
}

/**
 * Faction advantage of the two creatures in the Arena, in the middle between them (as in the "who prevails" block of the static site):
 * the two faction icons, the one that prevails lifted, and the sentences with the bonus. The words carry the meaning, not the glow.
 * Empty while the advantage is not known yet (before the first pair, or a new creature not met yet); ReplayViewer keeps its height.
 */
export function ReplayAdvantage({ opponent, you, opponentName, catalog }: ReplayAdvantageProps) {
  const known = opponent?.relation && you?.relation ? { opponent, you } : undefined
  if (!known) return null

  const theirFaction = replayCard(known.opponent.card, catalog).faction.name
  const yourFaction = replayCard(known.you.card, catalog).faction.name
  const result = (arena: ArenaCardState) => (arena.relation === 'prevails' ? 'wins' : arena.relation === 'overpowered' ? 'loses' : undefined)
  const bonus = (arena: ArenaCardState) => arena.attack - arena.card.baseAttack

  let title = 'No faction advantage'
  let note = 'No modifier for either creature.'
  if (known.you.relation === 'prevails') {
    title = `${yourFaction} prevails over ${theirFaction}`
    note = `+${bonus(known.you)} ATK for your ${known.you.card.name}.`
  } else if (known.opponent.relation === 'prevails') {
    title = `${theirFaction} prevails over ${yourFaction}`
    note = `+${bonus(known.opponent)} ATK for ${opponentName}'s ${known.opponent.card.name}.`
  }

  return (
    <div className={styles.advantage}>
      <div className={styles.factions} aria-hidden="true">
        <Faction name={theirFaction} result={result(known.opponent)} />
        <span className={styles.vs}>vs</span>
        <Faction name={yourFaction} result={result(known.you)} />
      </div>
      <p>{title}</p>
      <p className={styles.note}>{note}</p>
    </div>
  )
}
