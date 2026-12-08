const DECK_STATUS: Record<string, string> = { INCOMPLETE: 'Incomplete', VALID: 'Valid', INVALID: 'Not valid' }

const SHARD_REASON: Record<string, string> = {
  REGISTRATION_BONUS: 'Registration bonus',
  DAILY_BONUS: 'Daily bonus',
  COMEBACK_BONUS: 'Comeback bonus',
  EMAIL_BONUS: 'Email verification bonus',
  SEASON_REWARD: 'Season reward',
  ORBIT_REWARD: 'Orbit reward',
  INVITE_BONUS: 'Invite bonus',
  ADMIN_GRANT: 'Admin grant',
  ADMIN_REFILL: 'Admin refill',
  PACK_PURCHASE: 'Pack purchase',
}

const TRADE_STATUS: Record<string, string> = {
  PENDING: 'Waiting for an answer',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
  FAILED: 'Failed',
}

const GUARANTEE: Record<string, string> = { CHAMPION: 'Champion or higher', ELECT: 'Elect', WANDERER: 'Wanderer' }

const BATTLE_MODE: Record<string, string> = { RANKED: 'Ranked', QUICK: 'Quick', FRIEND: 'Friend' }

const BATTLE_OUTCOME: Record<string, string> = { WIN: 'Victory', LOSS: 'Defeat', DRAW: 'Draw' }
// The same outcome in the voice of the Void
const BATTLE_VERDICT: Record<string, string> = { WIN: 'You won. Well done, Summoner.', LOSS: "You lost. Try again: I'm still hungry.", DRAW: 'The fight was even. A draw has its taste, too.' }

const BATTLE_END_REASON: Record<string, string> = { ENERGY_THRESHOLD: 'Energy threshold', DECK_EXHAUSTED: 'Deck exhaustion' }

const NOTIFICATION: Record<string, string> = {
  ATTACK_RECEIVED: 'A Summoner attacked your Ship.',
  TRADE_RECEIVED: 'You received a trade offer.',
  TRADE_ACCEPTED: 'Your trade offer was accepted.',
  TRADE_REJECTED: 'Your trade offer was rejected.',
  TRADE_CANCELLED: 'A trade offer to you was cancelled.',
  TRADE_EXPIRED: 'A trade offer expired.',
  TRADE_FAILED: 'A trade failed: some cards were no longer owned.',
  // In the voice of the Wanderer
  WANDERER_DEPARTED: 'I have left your Ship. You will find me in your memory archive.',
  DECK_INVALID: 'One of your decks is no longer valid.',
  INVITE_BONUS: 'A Summoner you invited earned you the invite bonus.',
  COMEBACK_BONUS: 'Welcome back: you received the comeback bonus.',
  SEASON_REWARD: 'You received the season reward.',
  ORBIT_REWARD: 'You reached a new Orbit and received its reward.',
  FRIEND_REQUEST_RECEIVED: 'You received a friend request.',
  FRIEND_REQUEST_ACCEPTED: 'Your friend request was accepted.',
  CHALLENGE_RECEIVED: 'You received a challenge.',
  CHALLENGE_ACCEPTED: 'Your challenge was accepted.',
  CHALLENGE_REJECTED: 'Your challenge was rejected.',
  CHALLENGE_EXPIRED: 'A challenge expired.',
  CHALLENGE_CANCELLED: 'A challenge to you was cancelled.',
}

/** Looks a value up in a table of texts. A value that is not in the table is shown as it is. */
function lookup(table: Record<string, string>, key: string) {
  return Object.hasOwn(table, key) ? table[key] : key
}

/** Sentence of a notification. A type the frontend does not know yet gets a general sentence. */
export function notificationLabel(type: string) {
  return Object.hasOwn(NOTIFICATION, type) ? NOTIFICATION[type] : 'You have a new notification.'
}

/** Readable deck status. */
export function deckStatusLabel(status: string) {
  return lookup(DECK_STATUS, status)
}

/** Readable reason of a Shard transaction. */
export function shardReasonLabel(reason: string) {
  return lookup(SHARD_REASON, reason)
}

/** Readable trade status. */
export function tradeStatusLabel(status: string) {
  return lookup(TRADE_STATUS, status)
}

/** Readable name of a pack guarantee. */
export function guaranteeLabel(type: string) {
  return lookup(GUARANTEE, type)
}

/** Readable battle mode. */
export function battleModeLabel(mode: string) {
  return lookup(BATTLE_MODE, mode)
}

/** Readable battle outcome from the current Summoner's perspective (WIN, LOSS, DRAW: see battleOutcome in content/battles.ts). */
export function battleOutcomeLabel(outcome: string) {
  return lookup(BATTLE_OUTCOME, outcome)
}

/** The outcome in the voice of the Void, for the battle result and the end of the replay. */
export function battleVerdictLabel(outcome: string) {
  return lookup(BATTLE_VERDICT, outcome)
}

/** Readable reason why a battle ended. */
export function battleEndReasonLabel(reason: string) {
  return lookup(BATTLE_END_REASON, reason)
}

/** Readable text of one deck validation error. */
export function deckErrorText({ code, actual, limit }: { code: string; actual: number; limit: number }) {
  switch (code) {
    case 'DECK_SIZE':
      return `A deck needs ${limit} cards: this one has ${actual}.`
    case 'TOO_MANY_COPIES':
      return `Too many copies of the same card: ${actual} (limit ${limit}).`
    case 'RARITY_LIMIT':
      return `Too many cards of one rarity: ${actual} (limit ${limit}).`
    case 'FACTION_LIMIT':
      return `Too many cards of one faction: ${actual} (limit ${limit}).`
    case 'NOT_ENOUGH_COPIES':
      return 'The deck uses more copies of a card than you own.'
    case 'CARD_NOT_PLAYABLE':
      return 'A card in this deck can no longer be played.'
    default:
      return `${code}: ${actual} (limit ${limit})`
  }
}

/** "1 card", "2 cards". */
export function plural(count: number, one: string, many = `${one}s`) {
  return count === 1 ? one : many
}
