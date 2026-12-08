import { useState, type CSSProperties } from 'react'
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

interface FactionProps {
  name: string
  result: 'wins' | 'loses' | 'even'
}

/**
 * One faction of the pair, as its icon in a versus box (src/styles/components/versus.css): lifted with a glow when it prevails, faded when it is overpowered.
 * Decorative, the sentence under it names the factions; the name stands in for the icon of a faction the app does not know.
 */
function Faction({ name, result }: FactionProps) {
  const key = factionKey(name)
  return (
    <span className={`versus-card ${styles.faction}`} data-result={result} style={key ? ({ '--_faction': `var(--color-${key})` } as CSSProperties) : undefined}>
      {key ? <FactionIcon faction={key} size={32} /> : name}
    </span>
  )
}

/** How a pair is shown: coming in, or going out (it fades and stays invisible). */
type PairState = 'in' | 'out'

/**
 * What the middle shows for one pair, in the versus style shared with the static site: the two factions with their result, who prevails and the bonus.
 * It comes in and its factions lift or dim as on the static site (versus.css); a pair going out is hidden from screen readers at once: its sentences are no longer true.
 */
function Pair({ theirs, yours, title, note, state }: { theirs: FactionProps; yours: FactionProps; title: string; note: string; state: PairState }) {
  return (
    <div className={`versus-result glass ${styles.advantage}`} data-state={state} aria-hidden={state === 'out' || undefined}>
      <div className="versus-cards" aria-hidden="true">
        <Faction {...theirs} />
        <span className="versus-vs">vs</span>
        <Faction {...yours} />
      </div>
      <p>{title}</p>
      <p className="versus-note wrap-anywhere">{note}</p>
    </div>
  )
}

/**
 * Faction advantage of the two creatures in the Arena, in the middle between them (as in the "who prevails" block of the static site):
 * the two faction icons, the one that prevails lifted, and the sentences with the bonus. The words carry the meaning, not the glow.
 * A new pair comes in from above, then the faction that prevails lifts and lights up and the other dims (both pulse once when even);
 * when a creature of the pair leaves, the pair goes out downward.
 * Empty before the first pair; ReplayViewer keeps its height.
 */
export function ReplayAdvantage({ opponent, you, opponentName, catalog }: ReplayAdvantageProps) {
  const current = opponent?.relation && you?.relation ? { opponent, you } : undefined
  const pairKey = (pair: typeof current) => pair && `${pair.opponent.card.deckPosition}-${pair.you.card.deckPosition}`
  // The last pair shown, kept to go out when a creature of it leaves
  const [last, setLast] = useState(current)
  if (current && pairKey(current) !== pairKey(last)) setLast(current)

  const known = current ?? last
  if (!known) return null
  const state = current ? 'in' : 'out'

  const theirFaction = replayCard(known.opponent.card, catalog).faction.name
  const yourFaction = replayCard(known.you.card, catalog).faction.name
  const result = (arena: ArenaCardState) => (arena.relation === 'prevails' ? 'wins' : arena.relation === 'overpowered' ? 'loses' : 'even')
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

  // Keyed by pair and state: a new pair, or the same one shown again, comes in with its animation
  return (
    <Pair
      key={`${pairKey(known)}-${state}`}
      theirs={{ name: theirFaction, result: result(known.opponent) }}
      yours={{ name: yourFaction, result: result(known.you) }}
      title={title}
      note={note}
      state={state}
    />
  )
}
