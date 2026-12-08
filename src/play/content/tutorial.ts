/*
 * The tutorial: seven steps in the order a new Summoner meets them, each one with links to the pages it talks about.
 * Rules and numbers from the Rulebook (rulebook/index.html): when a rule changes, update it here too.
 */
import { ArrowsLeftRightIcon, CardsIcon, ClockCounterClockwiseIcon, RankingIcon, ShoppingCartSimpleIcon, StackIcon, SwordIcon, type Icon } from '@phosphor-icons/react'
import type { Tone } from '@/shared/components/Panel'
import type { Orbit } from '@/shared/orbits'
import { paths } from '../routes/paths'

/** One step of the tutorial: a first sentence, then one idea per point. orbits: the step shows the table of the Orbits after its points. */
export interface TutorialStep {
  id: string
  title: string
  Icon: Icon
  tone: Tone
  intro: string
  points: string[]
  orbits?: boolean
  links: { to: string; label: string }[]
}

/** Trophies and season reward in Shards of each Orbit. */
export const ORBIT_RANGES: { orbit: Orbit; trophies: string; reward: number }[] = [
  { orbit: 'ORBIT_1', trophies: '0–199', reward: 100 },
  { orbit: 'ORBIT_2', trophies: '200–499', reward: 300 },
  { orbit: 'ORBIT_3', trophies: '500–999', reward: 600 },
  { orbit: 'ORBIT_4', trophies: '1000 and more', reward: 1000 },
]

/** The steps, in the order of the game: cards, decks and trades on the Ship, then Arena, replay, Trophies, Shop. */
export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'cards',
    title: 'Your Ship and its cards',
    Icon: CardsIcon,
    tone: 'ship',
    intro: 'Your Ship holds every card you own. Every card is a creature.',
    points: [
      'Each card has a faction, a rarity, an ATK and a DEF. ATK is the damage it deals in every round. DEF is the damage it can take.',
      'Rarities, from the most common: Captive, Conscript, Soldier, Champion, Elect, Wanderer. The rarer the card, the stronger it is.',
      'The six elemental factions are Lava, Electro, Radio, Ice, Metal and Matte. Each one prevails over two others. A creature that prevails gets +3 ATK for the whole clash.',
      'Gem and Noble Gas are inert. They never give or receive an advantage.',
      'A Wanderer stays on your Ship for 7 days. Then it moves to the memory archive: you can still see it, but you can no longer play it.',
    ],
    links: [{ to: paths.cards, label: 'Cards' }],
  },
  {
    id: 'decks',
    title: 'The starter deck and the deck editor',
    Icon: StackIcon,
    tone: 'ship',
    intro: 'At registration you receive a starter deck of 30 cards: 5 for each elemental faction.',
    points: [
      'A deck has exactly 30 cards, with at most 15 of the same elemental faction.',
      'Each rarity limits the copies of the same card and the cards per deck. The editor shows every limit while you build.',
      'In the editor, select a card to add one copy. The (?) beside Add from collection explains how to remove it.',
      'You can save up to 20 decks. Only a valid deck can be played.',
      "Choose Set as defense on a valid deck. It is the deck other Summoners face when they attack you. Without one, you can't play Ranked.",
    ],
    links: [{ to: paths.decks, label: 'Decks' }],
  },
  {
    id: 'trades',
    title: 'Trades',
    Icon: ArrowsLeftRightIcon,
    tone: 'ship',
    intro: 'You can trade cards with any Summoner, friend or not.',
    points: [
      'Both Summoners need a verified email. You can send the verification link again from your Profile.',
      'Only cards are traded. Shards and Wanderer cards are not.',
      'Each side can hold any number of cards. One side can be empty: that is a gift.',
      'The receiver can accept or reject. The sender can cancel. A proposal expires after 48 hours.',
      'After a trade each Summoner must own at least 30 cards, not counting Wanderer cards.',
      'If you trade away a card of one of your decks, that deck is not valid until you update it.',
    ],
    links: [
      { to: paths.trades, label: 'Trades' },
      { to: paths.profile, label: 'Profile' },
    ],
  },
  {
    id: 'arena',
    title: 'The Arena',
    Icon: SwordIcon,
    tone: 'arena',
    intro: 'Matches are not played live. The battle plays out automatically: only your deck counts.',
    points: [
      'Two creatures clash in rounds until one is defeated. The other Summoner gains Energy equal to how far its DEF went below 0. The first to reach the win threshold wins.',
      'Ranked: 5 opponents with similar Trophies. You win at 30 Energy. It is the only mode that changes your Trophies.',
      'Quick: 5 random opponents. You win at 20 Energy. No Trophies and no rewards.',
      'Friend: one of your friends. You win at 30 Energy. No Trophies and no rewards.',
      'You can attack the same Summoner once every 24 hours in Ranked, and 3 times every 24 hours in Quick.',
      'In Friend and Quick the match is played right away if the opponent has automatic defense on and a valid defense deck. Otherwise it becomes a challenge, which they can accept with a deck of their choice or reject. A challenge expires after 48 hours.',
      'Automatic defense is a switch in Challenges. When it is off, Friend and Quick attacks always arrive as challenges. Ranked is not affected.',
      'Shield: after 5 Ranked attacks received in 24 hours, nobody can attack you in Ranked for 12 hours. If you attack in Ranked, the shield ends.',
    ],
    links: [
      { to: paths.arenaRanked, label: 'Ranked' },
      { to: paths.arenaQuick, label: 'Quick' },
      { to: paths.arenaFriend, label: 'Friend' },
      { to: paths.challenges, label: 'Challenges' },
    ],
  },
  {
    id: 'replay',
    title: 'The replay',
    Icon: ClockCounterClockwiseIcon,
    tone: 'arena',
    intro: 'After a match you see the result. Watch replay shows the match round by round.',
    points: ['Both Summoners can watch the replay for 90 days. The result stays in your Battle history.', 'After a Friend or Quick match you can ask for a rematch. Not in Ranked.'],
    links: [{ to: paths.battleHistory, label: 'Battle history' }],
  },
  {
    id: 'trophies',
    title: 'Trophies and Orbits',
    Icon: RankingIcon,
    tone: 'arena',
    intro: 'You start with 0 Trophies, on the event horizon. Only Ranked matches change them.',
    points: [
      'Beating a Summoner with more Trophies gives you more. The loser loses what the winner gains. A draw counts as half a win.',
      'Trophies never go below 0.',
      'A season lasts 4 weeks. At the end, if you played at least one Ranked match, you receive the Shards of your Orbit. Then Trophies above 1000 are halved: from 1400 you restart at 1200.',
      'The first time in a season you reach a higher Orbit, you receive 200 Shards.',
      'The Leaderboard shows only the Summoners who played Ranked in the current season.',
    ],
    orbits: true,
    links: [{ to: paths.leaderboard, label: 'Leaderboard' }],
  },
  {
    id: 'shop',
    title: 'The Shop',
    Icon: ShoppingCartSimpleIcon,
    tone: 'shop',
    intro: 'In the first year nothing can be bought with real money. Shards are earned only by playing.',
    points: [
      'A pack costs 300 Shards. It holds 5 cards, at least one of them Soldier or rarer.',
      'The standard pack is always on sale. An event pack is on sale only during its event and can hold the Wanderer cards of that event.',
      'The (?) of each pack shows its odds slot by slot and its guarantees.',
      'You earn Shards with the daily bonus (100), when you verify your email (300), when you come back after 7 days away (300), with invites (500), at the end of each season (100 to 1000) and when you reach a higher Orbit (200).',
    ],
    links: [
      { to: paths.shopPacks, label: 'Packs' },
      { to: paths.shopShards, label: 'Shards' },
    ],
  },
]
