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
  /** Avatar key when the match was played, null when none was chosen (and in replays saved before the avatar was added). */
  avatar: string | null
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

/**
 * Faction advantage of two creatures that just met: not sent by the API, added by playbackEvents before the first round
 * of each new pair, from the ATK that round used. Its sequence sits just before that round.
 */
type Advantage = EventBase & { type: 'ADVANTAGE'; clashNumber: number; cards: Pick<RoundCardState, 'side' | 'deckPosition' | 'attackUsed' | 'advantageApplied'>[] }

/** An event as the replay plays it: the events of the API plus the faction advantage steps. */
export type PlaybackEvent = ReplayEvent | Advantage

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
  /** Below 0 when a blow deals more than the DEF left. */
  defense: number
  defeated: boolean
  /** Unknown until the faction advantage of the pair is shown. */
  relation?: Relation
}

export interface SideState {
  /** The creature in the Arena: none before the first one is sent, and between a defeat and the next one. */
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

/** Avatar key of the Summoner on one side, null without one. */
export function playerAvatar(doc: BattleViewer, side: Side) {
  return doc.players.find((player) => player.side === side)?.avatar ?? null
}

/**
 * The events in the order the replay plays them, for the Summoner watching (`mine`):
 * creatures sent together listed with yours first, and a faction advantage step before the first round of each new pair.
 */
export function playbackEvents(doc: BattleViewer, mine: Side): PlaybackEvent[] {
  const events: PlaybackEvent[] = []
  doc.events.forEach((event, index) => {
    const previous = doc.events[index - 1]
    if (event.type === 'ROUND_RESOLVED' && previous?.type === 'CARD_DEPLOYED') {
      const cards = event.cards.map(({ side, deckPosition, attackUsed, advantageApplied }) => ({ side, deckPosition, attackUsed, advantageApplied }))
      events.push({ type: 'ADVANTAGE', sequence: event.sequence - 0.5, clashNumber: event.clashNumber, cards })
    }
    // Two creatures sent one after the other: yours first
    const last = events.at(-1)
    if (event.type === 'CARD_DEPLOYED' && last?.type === 'CARD_DEPLOYED' && event.side === mine) events.splice(-1, 0, event)
    else events.push(event)
  })
  return events
}

/** Rebuilds the whole screen state after the given events (the first ones of playbackEvents). */
export function stateAt(doc: BattleViewer, events: PlaybackEvent[]): ViewState {
  const empty = (): SideState => ({ defeated: [], deployed: 0, energy: 0 })
  const state: ViewState = { sides: { A: empty(), B: empty() }, clash: 0, round: 0 }

  for (const event of events) {
    if (event.type === 'CARD_DEPLOYED') {
      const card = findCard(doc, event.side, event.deckPosition)
      if (!card) continue
      state.sides[event.side].arena = { card, attack: card.baseAttack, defense: event.defenseAtDeployment, defeated: false }
      state.sides[event.side].deployed++
      // A creature that survived meets a new opponent: its effective ATK and advantage are set again at the next advantage step.
      const survivor = state.sides[other(event.side)].arena
      if (survivor && !survivor.defeated) {
        survivor.attack = survivor.card.baseAttack
        survivor.relation = undefined
      }
      state.clash = event.clashNumber
      state.round = 0
    } else if (event.type === 'ADVANTAGE') {
      for (const card of event.cards) {
        const arena = state.sides[card.side].arena
        const opposing = event.cards.find((item) => item.side !== card.side)
        if (!arena) continue
        arena.attack = card.attackUsed
        arena.relation = card.advantageApplied ? 'prevails' : opposing?.advantageApplied ? 'overpowered' : 'even'
      }
    } else if (event.type === 'ROUND_RESOLVED') {
      for (const round of event.cards) {
        const arena = state.sides[round.side].arena
        if (!arena) continue
        arena.attack = round.attackUsed
        arena.defense = round.defenseAfter
        arena.defeated = round.defeated
      }
      state.clash = event.clashNumber
      state.round = event.roundNumber
    } else if (event.type === 'CLASH_RESOLVED') {
      for (const outcome of event.cards) {
        const side = state.sides[outcome.side]
        if (!side.arena) continue
        side.arena.defense = outcome.finalDefense
        side.arena.defeated = outcome.defeated
        // The clash is over: a defeated creature leaves the Arena for the defeated pile, its place stays empty until the next one is sent
        if (outcome.defeated) {
          side.defeated.push(side.arena.card)
          side.arena = undefined
        }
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

/** A piece of an event sentence: plain text, or a Summoner ("You", "Orion", "Your", "Orion's"), which the screen shows in bold. */
export type EventPart = string | { summoner: string }

/**
 * One event as a sentence, for screen readers and for the event log. The Summoner watching (`mine`) is "You", the other one
 * is called by name, and when both sides appear yours comes first: "Your Vaultbug deals 9 and is left with DEF -2. Orion's Hurcrick deals 9…"
 */
export function describeEvent(doc: BattleViewer, event: PlaybackEvent, mine: Side): EventPart[] {
  const nameOf = (side: Side, deckPosition: number) => findCard(doc, side, deckPosition)?.name ?? 'creature'
  const who = (side: Side): EventPart => ({ summoner: side === mine ? 'You' : playerName(doc, side) })
  const whose = (side: Side, start = true): EventPart => ({ summoner: side === mine ? (start ? 'Your' : 'your') : `${playerName(doc, side)}'s` })
  // Verb for the subject: "You send", "Orion sends"
  const verb = (side: Side, you: string, others: string) => ` ${side === mine ? you : others}`
  const mineFirst = <T extends { side: Side }>(cards: T[]) => [...cards].sort((a, b) => Number(b.side === mine) - Number(a.side === mine))

  switch (event.type) {
    case 'CARD_DEPLOYED':
      return [who(event.side), `${verb(event.side, 'send', 'sends')} ${nameOf(event.side, event.deckPosition)}.`]
    case 'ADVANTAGE': {
      const [first, second] = mineFirst(event.cards)
      const winner = event.cards.find((card) => card.advantageApplied)
      const loser = event.cards.find((card) => card !== winner)
      if (!winner || !loser)
        return [
          'No faction advantage between ',
          whose(first.side, false),
          ` ${nameOf(first.side, first.deckPosition)} and `,
          whose(second.side, false),
          ` ${nameOf(second.side, second.deckPosition)}.`,
        ]
      const bonus = winner.attackUsed - (findCard(doc, winner.side, winner.deckPosition)?.baseAttack ?? winner.attackUsed)
      return [whose(winner.side), ` ${nameOf(winner.side, winner.deckPosition)} prevails over `, whose(loser.side, false), ` ${nameOf(loser.side, loser.deckPosition)}: +${bonus} ATK.`]
    }
    case 'ROUND_RESOLVED':
      return mineFirst(event.cards).flatMap((card, index) => [
        index > 0 ? ' ' : '',
        whose(card.side),
        ` ${nameOf(card.side, card.deckPosition)} deals ${card.attackUsed} and is left with DEF ${card.defenseAfter}.`,
      ])
    case 'CLASH_RESOLVED': {
      const defeated = mineFirst(event.cards.filter((card) => card.defeated))
      if (defeated.length === 2) {
        const [first, second] = defeated
        return [whose(first.side), ` ${nameOf(first.side, first.deckPosition)} and `, whose(second.side, false), ` ${nameOf(second.side, second.deckPosition)} are both defeated. Nobody gains Energy.`]
      }
      const text: EventPart[] = defeated[0] ? [whose(defeated[0].side), ` ${nameOf(defeated[0].side, defeated[0].deckPosition)} is defeated. `] : ['A creature is defeated. ']
      const award = event.energyAward
      return award && award.amount > 0 ? [...text, who(award.recipientSide), `${verb(award.recipientSide, 'gain', 'gains')} ${award.amount} Energy.`] : [...text, 'No Energy is gained.']
    }
    case 'DECK_EXHAUSTED': {
      const theirs = mine === 'A' ? 'B' : 'A'
      const empty: EventPart[] = event.exhaustedSide === 'BOTH' ? ['Both decks are empty.'] : [who(event.exhaustedSide), `${verb(event.exhaustedSide, 'have', 'has')} no cards left.`]
      return [...empty, ` Every card still held gives ${event.bonusPerCard} Energy: `, who(mine), ` +${event.bonusAwardedBySide[mine]}, `, who(theirs), ` +${event.bonusAwardedBySide[theirs]}.`]
    }
    case 'BATTLE_FINISHED':
      return event.winnerSide === 'DRAW' ? ['The battle ends in a draw.'] : [who(event.winnerSide), `${verb(event.winnerSide, 'win', 'wins')} the battle.`]
  }
}
