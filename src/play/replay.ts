export type Side = 'A' | 'B'
type EnergyBySide = Record<Side, number>
export type Relation = 'prevails' | 'overpowered' | 'even'

/** Types of the Battle Viewer document (docs/battle-viewer.schema.json in the backend, schemaVersion 1.0). */
export interface CardSnapshot {
  deckPosition: number
  cardId: number
  name: string
  faction: string
  rarity: string
  baseAttack: number
  baseDefense: number
}

interface PlayerSnapshot {
  side: Side
  playerId: number
  displayName: string
  deckSnapshot: { shuffleApplied: boolean; cards: CardSnapshot[] }
}

interface RoundCardState {
  side: Side
  deckPosition: number
  attackUsed: number
  advantageApplied: boolean
  defenseBefore: number
  damageTaken: number
  defenseAfter: number
  defeated: boolean
}

interface EventBase {
  sequence: number
}

type CardDeployed = EventBase & { type: 'CARD_DEPLOYED'; clashNumber: number; side: Side; deckPosition: number; defenseAtDeployment: number }
type RoundResolved = EventBase & { type: 'ROUND_RESOLVED'; clashNumber: number; roundNumber: number; cards: RoundCardState[] }
type ClashResolved = EventBase & {
  type: 'CLASH_RESOLVED'
  clashNumber: number
  outcome: 'BOTH_DEFEATED' | 'A_DEFEATED' | 'B_DEFEATED'
  cards: { side: Side; deckPosition: number; finalDefense: number; defeated: boolean }[]
  energyAward: { recipientSide: Side; defeatedSide: Side; amount: number } | null
  energyAfter: EnergyBySide
}
type DeckExhausted = EventBase & {
  type: 'DECK_EXHAUSTED'
  exhaustedSide: Side | 'BOTH'
  remainingCardsBySide: EnergyBySide
  bonusPerCard: number
  bonusAwardedBySide: EnergyBySide
  energyAfter: EnergyBySide
}
type BattleFinished = EventBase & { type: 'BATTLE_FINISHED'; endReason: string; winnerSide: Side | 'DRAW'; finalEnergyBySide: EnergyBySide }

export type ReplayEvent = CardDeployed | RoundResolved | ClashResolved | DeckExhausted | BattleFinished

export interface BattleViewer {
  schemaVersion: string
  battleId: number
  mode: string
  rules: { energyWinThreshold: number; endBonusPerCard: number }
  players: PlayerSnapshot[]
  events: ReplayEvent[]
  result: { endReason: string; winnerSide: Side | 'DRAW'; finalEnergyBySide: EnergyBySide }
}

/** What is on screen at one step of the replay. */
export interface ArenaCardState {
  card: CardSnapshot
  /** Effective ATK: base ATK plus the faction advantage when it applies. */
  attack: number
  defense: number
  defeated: boolean
  /** Unknown until the first round of a clash is resolved. */
  relation?: Relation
}

export interface SideState {
  arena?: ArenaCardState
  defeated: CardSnapshot[]
  /** Cards taken from the deck so far. */
  deployed: number
  energy: number
}

export interface ViewState {
  sides: Record<Side, SideState>
  clash: number
  round: number
  finished?: { winnerSide: Side | 'DRAW'; endReason: string }
}

const other = (side: Side): Side => (side === 'A' ? 'B' : 'A')

/** Checks that the API answer is a replay this viewer can read. Anything else gives undefined instead of a broken screen. */
export function readReplay(value: unknown): BattleViewer | undefined {
  const doc = value as Partial<BattleViewer> | null
  if (!doc || String(doc.schemaVersion) !== '1.0' || !doc.rules || !doc.result) return undefined
  if (!Array.isArray(doc.events) || !Array.isArray(doc.players) || doc.players.length !== 2) return undefined
  return doc as BattleViewer
}

/** The cards of one side, in their shuffled draw order. */
export function cardsOf(doc: BattleViewer, side: Side) {
  return doc.players.find((player) => player.side === side)?.deckSnapshot.cards ?? []
}

function findCard(doc: BattleViewer, side: Side, deckPosition: number) {
  return cardsOf(doc, side).find((card) => card.deckPosition === deckPosition)
}

/** Name of the Summoner on one side. */
export function playerName(doc: BattleViewer, side: Side) {
  return doc.players.find((player) => player.side === side)?.displayName ?? `Player ${side}`
}

/** Rebuilds the whole screen state after the first `step` events. */
export function stateAt(doc: BattleViewer, step: number): ViewState {
  const empty = (): SideState => ({ defeated: [], deployed: 0, energy: 0 })
  const state: ViewState = { sides: { A: empty(), B: empty() }, clash: 0, round: 0 }

  for (const event of doc.events.slice(0, step)) {
    if (event.type === 'CARD_DEPLOYED') {
      const card = findCard(doc, event.side, event.deckPosition)
      if (!card) continue
      state.sides[event.side].arena = { card, attack: card.baseAttack, defense: event.defenseAtDeployment, defeated: false }
      state.sides[event.side].deployed++
      // A creature that survived meets a new opponent: its effective ATK is set again on the next round.
      const survivor = state.sides[other(event.side)].arena
      if (survivor && !survivor.defeated) {
        survivor.attack = survivor.card.baseAttack
        survivor.relation = undefined
      }
      state.clash = event.clashNumber
      state.round = 0
    } else if (event.type === 'ROUND_RESOLVED') {
      for (const round of event.cards) {
        const arena = state.sides[round.side].arena
        const opposing = event.cards.find((item) => item.side !== round.side)
        if (!arena) continue
        arena.attack = round.attackUsed
        arena.defense = Math.max(0, round.defenseAfter)
        arena.defeated = round.defeated
        arena.relation = round.advantageApplied ? 'prevails' : opposing?.advantageApplied ? 'overpowered' : 'even'
      }
      state.clash = event.clashNumber
      state.round = event.roundNumber
    } else if (event.type === 'CLASH_RESOLVED') {
      for (const outcome of event.cards) {
        const side = state.sides[outcome.side]
        if (!side.arena) continue
        side.arena.defense = Math.max(0, outcome.finalDefense)
        side.arena.defeated = outcome.defeated
        if (outcome.defeated) side.defeated.push(side.arena.card)
      }
      state.sides.A.energy = event.energyAfter.A
      state.sides.B.energy = event.energyAfter.B
    } else if (event.type === 'DECK_EXHAUSTED') {
      state.sides.A.energy = event.energyAfter.A
      state.sides.B.energy = event.energyAfter.B
    } else {
      state.sides.A.energy = event.finalEnergyBySide.A
      state.sides.B.energy = event.finalEnergyBySide.B
      state.finished = { winnerSide: event.winnerSide, endReason: event.endReason }
    }
  }
  return state
}

/** One event as a sentence, for screen readers and for the event log. */
export function describeEvent(doc: BattleViewer, event: ReplayEvent) {
  const nameOf = (side: Side, deckPosition: number) => findCard(doc, side, deckPosition)?.name ?? 'A creature'

  switch (event.type) {
    case 'CARD_DEPLOYED':
      return `${playerName(doc, event.side)} sends ${nameOf(event.side, event.deckPosition)} into the Arena.`
    case 'ROUND_RESOLVED': {
      const parts = event.cards.map((card) => `${nameOf(card.side, card.deckPosition)} deals ${card.attackUsed} and is left with DEF ${Math.max(0, card.defenseAfter)}`)
      return `Round ${event.roundNumber}: ${parts.join('; ')}.`
    }
    case 'CLASH_RESOLVED': {
      const defeated = event.cards.filter((card) => card.defeated).map((card) => nameOf(card.side, card.deckPosition))
      if (defeated.length === 2) return `${defeated.join(' and ')} are both defeated. Nobody gains Energy.`
      const text = `${defeated[0] ?? 'A creature'} is defeated.`
      const award = event.energyAward
      return award && award.amount > 0 ? `${text} ${playerName(doc, award.recipientSide)} gains ${award.amount} Energy.` : `${text} No Energy is gained.`
    }
    case 'DECK_EXHAUSTED': {
      const who = event.exhaustedSide === 'BOTH' ? 'Both decks are empty.' : `${playerName(doc, event.exhaustedSide)} has no cards left.`
      return `${who} Every card still held gives ${event.bonusPerCard} Energy: ${playerName(doc, 'A')} +${event.bonusAwardedBySide.A}, ${playerName(doc, 'B')} +${event.bonusAwardedBySide.B}.`
    }
    case 'BATTLE_FINISHED':
      return event.winnerSide === 'DRAW' ? 'The battle ends in a draw.' : `${playerName(doc, event.winnerSide)} wins the battle.`
  }
}
