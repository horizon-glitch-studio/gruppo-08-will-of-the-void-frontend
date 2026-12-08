import { formatDateTime } from '../dates'
import { ApiError } from './client'

const messages: Record<string, string> = {
  BATTLE_NOT_FOUND: 'This challenge could not be found.',
  BATTLE_FORBIDDEN: 'You cannot answer this challenge.',
  BATTLE_WITH_SELF: 'You cannot challenge yourself.',
  BATTLE_EXPIRED: 'This challenge has expired.',
  BATTLE_NOT_PENDING: 'This challenge was already answered.',
  TRADE_FAILED: 'Some cards are no longer owned, so the trade failed.',
  TRADE_MIN_COLLECTION: 'After this trade one of you would own too few cards.',
  TRADE_NOT_PENDING: 'This trade has already been closed.',
  TRADE_FORBIDDEN: 'You cannot answer this trade.',
  TRADE_INVALID_CARDS: 'Some cards of this trade cannot be traded. Check the cards and try again.',
  PLAYER_NOT_FOUND: 'No Summoner has this name.',
  TRADE_WITH_SELF: 'You cannot trade with yourself.',
  TRADE_EMPTY: 'Add at least one card to the trade.',
  TRADE_ALREADY_PENDING: 'You already have a pending trade with this Summoner. It must be answered, cancelled or expire before you send a new one.',
  DECK_LIMIT_REACHED: 'You reached the deck limit. Delete a deck to create a new one.',
  DECK_NAME_ALREADY_USED: 'You already have a deck with this name.',
  PACK_NOT_AVAILABLE: 'This pack is no longer on sale.',
  PACK_OPENING_FAILED: 'The pack could not be opened. No Shards were spent.',
  PACK_OPENING_NOT_FOUND: 'This pack opening does not exist or is not yours.',
  INVALID_CREDENTIALS: 'Check your username or email and password.',
  TOKEN_INVALID: 'Your session has expired. Log in again.',
  ACTION_TOKEN_INVALID: 'This link is invalid or has expired.',
  USERNAME_ALREADY_USED: 'That username is already in use.',
  EMAIL_ALREADY_USED: 'That email is already in use.',
  INVITE_CODE_INVALID: 'Check your invite code.',
  INSUFFICIENT_SHARDS: 'You do not have enough Shards.',
  EMAIL_NOT_VERIFIED: 'Verify your email to continue.',
  MATCHMAKING_COOLDOWN: 'Wait before refreshing the opponent list.',
  DECK_INVALID: 'Choose a valid deck.',
  NOT_FRIENDS: 'Friend matches are available between friends.',
  OPPONENT_ALREADY_ATTACKED: 'You already attacked this Summoner in this list.',
  ATTACK_LIMIT_REACHED: 'You attacked this Summoner too many times in the last 24 hours. Choose another opponent.',
  OPPONENT_SHIELDED: 'This Summoner has an active shield and cannot be attacked in Ranked right now. Choose another opponent.',
  DEFENSE_DECK_REQUIRED: 'Set a valid defense deck to play Ranked.',
  OPPONENT_NOT_IN_LIST: 'This Summoner is no longer in your opponent list. Reload the page to see the current list.',
  OPPONENT_NOT_AVAILABLE: 'This Summoner no longer has a valid defense deck. Choose another opponent.',
  BATTLE_ALREADY_PENDING: 'You already have a pending challenge with this Summoner. Find it in Challenges.',
  DEFENSE_DECK_INVALID: 'This deck is not valid, so it cannot defend your Ship.',
  REPLAY_EXPIRED: 'This replay has expired.',
  REMATCH_NOT_ALLOWED: 'A rematch is not available for this match.',
  BATTLE_NOT_PLAYED: 'This match has not been played yet.',
  VALIDATION_FAILED: 'Check the information you entered.',
  TIMEZONE_CHANGE_TOO_SOON: 'You changed your time zone less than 30 days ago. Try again later.',
  FRIENDSHIP_SELF_REQUEST: 'You cannot send a friend request to yourself.',
  FRIENDSHIP_ALREADY_EXISTS: 'You are already friends, or a request between you is waiting.',
  FRIEND_LIMIT_REACHED: 'One of you already has 100 friends, the most allowed.',
  FRIEND_REQUEST_LIMIT_REACHED: 'You already have 10 requests waiting for an answer. Cancel one to send a new one.',
  FRIENDSHIP_NOT_FOUND: 'This friend request no longer exists.',
  FRIENDSHIP_FORBIDDEN: 'You cannot answer this friend request.',
  FRIEND_REQUEST_NOT_PENDING: 'This friend request was already answered.',
  CARD_NOT_FOUND: 'This card could not be found.',
  CARD_NAME_TAKEN: 'A card with this name already exists.',
  CARD_FIELD_LOCKED: 'Faction and rarity are fixed after creation.',
  CARD_UNBALANCED: 'This change would make the faction less balanced.',
  CARD_IN_USE: 'This card is still needed by the starter deck or a pack.',
  EVENT_PACK_NOT_FOUND: 'This event pack could not be found.',
  EVENT_OVERLAP: 'This schedule overlaps another event. Choose a different window.',
  EVENT_ALREADY_STARTED: 'This event has already started. Reload to see the available actions.',
  EVENT_ENDED: 'This event has already ended. Reload to see its current status.',
  // Set by the backoffice from EVENT_END_IN_PAST when it ends a sale at once: deviceClockBehind
  DEVICE_CLOCK_BEHIND: 'Your device clock is behind the server. Check its date and time, then try again.',
}

const cardUseReasons: Record<string, string> = {
  STARTER_DECK: 'It is in the starter deck.',
  LAST_CARD_OF_RARITY: 'It is the last active card of this rarity available to a pack.',
  EVENT_PACK: 'It is part of an active or scheduled event pack.',
}

/** Texts that use the details of the error. When the details are missing, the text in messages is used. */
const detailMessages: Record<string, (details: Record<string, unknown>) => string | undefined> = {
  ATTACK_LIMIT_REACHED: ({ limit }) =>
    typeof limit === 'number' ? `You already attacked this Summoner ${limit === 1 ? 'once' : `${limit} times`} in the last 24 hours, the most allowed. Choose another opponent.` : undefined,
  CHALLENGE_INBOX_FULL: ({ limit }) =>
    typeof limit === 'number' ? `This Summoner already has ${limit === 1 ? '1 challenge' : `${limit} challenges`} waiting for an answer, the most allowed. Try again later.` : undefined,
  CARD_IN_USE: ({ reasons }) =>
    Array.isArray(reasons)
      ? reasons.flatMap((reason: unknown) => (typeof reason === 'string' && Object.hasOwn(cardUseReasons, reason) ? [cardUseReasons[reason]] : [])).join(' ') || undefined
      : undefined,
  EVENT_OVERLAP: ({ name, availableFrom, availableUntil }) =>
    typeof name !== 'string'
      ? undefined
      : typeof availableFrom === 'string' && typeof availableUntil === 'string'
        ? `This schedule overlaps “${name}”, from ${formatDateTime(availableFrom, 'UTC')} to ${formatDateTime(availableUntil, 'UTC')} UTC. Choose a different window.`
        : `This schedule overlaps “${name}”. Choose a different window.`,
}

const fieldMessages: Record<string, string> = {
  FIELD_REQUIRED: 'This field is required.',
  EMAIL_INVALID: 'Enter a valid email address.',
  USERNAME_TOO_SHORT: 'Use at least 3 characters.',
  USERNAME_TOO_LONG: 'Use at most 20 characters.',
  USERNAME_INVALID_CHARACTERS: 'Use letters, numbers, and underscores.',
  PASSWORD_TOO_SHORT: 'Use at least 8 characters.',
  PASSWORD_TOO_LONG: 'Choose a shorter password.',
  // Set by the frontend from INVALID_CREDENTIALS: wrongPasswordAsFieldError
  PASSWORD_WRONG: 'This password is not correct.',
  QUANTITY_INVALID: 'Enter a quantity of at least 1.',
  TIMEZONE_INVALID: 'Choose a time zone from the list.',
  AVATAR_INVALID: 'Choose an avatar from the list.',
  DECK_NAME_ALREADY_USED: 'You already have a deck with this name.',
  DECK_NAME_TOO_LONG: 'Use at most 100 characters.',
  CARD_NAME_TOO_LONG: 'Use at most 100 characters.',
  CARD_DESCRIPTION_TOO_LONG: 'Use at most 300 characters.',
  CARD_ATTACK_TOO_LOW: 'Enter an attack value of at least 1.',
  CARD_DEFENSE_TOO_LOW: 'Enter a defense value of at least 1.',
  CARD_POINTS_MISMATCH: 'Attack and defense must add up to the points for this rarity.',
  CARD_FACTION_RARITY_MISMATCH: 'Choose a rarity allowed for this faction.',
  CARD_IMAGE_NOT_FOUND: 'Check that all three image sizes exist at this path.',
  CARD_IMAGE_FACTION_MISMATCH: 'Use the image folder for this faction.',
  CARD_IMAGE_ALT_TOO_LONG: 'Use at most 255 characters.',
  FACTION_NOT_FOUND: 'Choose an existing faction.',
  RARITY_NOT_FOUND: 'Choose an existing rarity.',
  EVENT_NAME_TOO_LONG: 'Use at most 100 characters.',
  EVENT_START_IN_PAST: 'Choose a start time in the future.',
  EVENT_WINDOW_INVALID: 'Choose an end time after the start.',
  EVENT_END_IN_PAST: 'Choose an end time in the future.',
  EVENT_CARDS_REQUIRED: 'Choose at least one Wanderer.',
  EVENT_CARD_DUPLICATED: 'Choose each Wanderer once.',
  EVENT_CARD_NOT_WANDERER: 'Choose Wanderer cards for this event.',
  EVENT_CARD_INACTIVE: 'Choose active Wanderers for this event.',
}

/** Maps an API field error code to displayable feedback. */
export function apiFieldMessage(code: string) {
  if (Object.hasOwn(fieldMessages, code)) return fieldMessages[code]
  if (Object.hasOwn(messages, code)) return messages[code]
  return 'Check this value.'
}

/** Returns displayable field feedback for structured validation errors. */
export function apiFieldMessages(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !Array.isArray(error.fieldErrors)) return {}
  return Object.fromEntries(
    error.fieldErrors.flatMap((item: unknown) => {
      if (!item || typeof item !== 'object' || !('field' in item) || !('code' in item)) return []
      if (typeof item.field !== 'string' || typeof item.code !== 'string') return []
      return [[item.field, apiFieldMessage(item.code)]]
    }),
  )
}

/** Maps stable API codes to user-facing text. */
export function apiErrorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'Could not reach the server. Check your connection.'
  const details = error.details !== null && typeof error.details === 'object' ? (error.details as Record<string, unknown>) : {}
  const detailed = error.code && Object.hasOwn(detailMessages, error.code) ? detailMessages[error.code](details) : undefined
  if (detailed) return detailed
  if (error.code && Object.hasOwn(messages, error.code)) return messages[error.code]
  if (error.status === 403) return 'You do not have permission to do this.'
  if (error.status === 404) return 'This item could not be found.'
  if (error.status >= 500) return 'Something went wrong on our side. Try again soon: your progress is safe.'
  return 'The request could not be completed. Check your information and try again.'
}

/**
 * The backend answers a wrong password with INVALID_CREDENTIALS, the login error, whose text speaks of username and email.
 * In a form that asks only for the password (settings), it belongs to that field: use it in a .catch() of the request.
 */
export function wrongPasswordAsFieldError(field: string) {
  return (error: unknown): never => {
    if (error instanceof ApiError && error.code === 'INVALID_CREDENTIALS') throw new ApiError(401, { code: 'VALIDATION_FAILED', fieldErrors: [{ field, code: 'PASSWORD_WRONG' }] })
    throw error
  }
}

/**
 * Ending a sale at once sends the time of the device. The backend refuses an end more than a minute in its past with EVENT_END_IN_PAST,
 * which there can only mean a device clock behind the server: use it in a .catch() of that request.
 */
export function deviceClockBehind(error: unknown): never {
  if (
    error instanceof ApiError &&
    Array.isArray(error.fieldErrors) &&
    error.fieldErrors.some((item: unknown) => typeof item === 'object' && item !== null && 'code' in item && item.code === 'EVENT_END_IN_PAST')
  ) {
    throw new ApiError(400, { code: 'DEVICE_CLOCK_BEHIND' })
  }
  throw error
}
