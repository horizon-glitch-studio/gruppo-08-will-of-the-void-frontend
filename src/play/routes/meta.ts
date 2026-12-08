import type { Params } from 'react-router'
import type { BackgroundName } from '../content/backgrounds'
import { paths } from './paths'

/** Title and position of a /play screen. Set on each route as `handle`, read by usePageMeta. */
export interface PageMeta {
  /** Page heading and browser tab title. */
  title: string
  /** Path of the screen, needed only when another screen goes back to it. Dynamic paths read the current route params. */
  path?: string | ((params: Params) => string)
  /** Screen that "back" leads to: always the same, wherever the player came from. */
  parent?: PageMeta
  /** The hub: no visible heading, no back link, no bottom navigation. */
  isHub?: boolean
  /** Reading page (profile, settings, shop history): heading and content in one centered column of 48rem. */
  narrow?: boolean
  /** Full-screen content (the story): minimal top bar, no visible heading or back link (the page has its own) and no bottom navigation, to leave the height to the content. */
  immersive?: boolean
  /** Heading only for screen readers, when the page shows the same name right below (the card screen). */
  hideTitle?: boolean
  /** Task screen with its own bar at the bottom (BottomBar: deck editor, replay): no bottom navigation. */
  hideNav?: boolean
  /** Image behind the whole screen (content/backgrounds.ts). A function picks it from the query string, for screens with tabs. */
  background?: BackgroundName | ((search: URLSearchParams) => BackgroundName)
}

const hub: PageMeta = { title: 'Hub', path: paths.hub, isHub: true }

const shop: PageMeta = { title: 'Shop', path: paths.shop, parent: hub }
const shopPacks: PageMeta = { title: 'Packs', path: paths.shopPacks, parent: shop }
const ship: PageMeta = { title: 'Ship', path: paths.ship, parent: hub }
const cards: PageMeta = { title: 'Cards', path: paths.cards, parent: ship, background: 'ship' }
const decks: PageMeta = { title: 'Decks', path: paths.decks, parent: ship, background: 'ship' }
const trades: PageMeta = { title: 'Trades', path: paths.trades, parent: ship, background: 'ship-trades' }
const arena: PageMeta = { title: 'Arena', path: paths.arena, parent: hub }
const fight: PageMeta = { title: 'Fight', path: paths.arenaFight, parent: arena }
const leaderboard: PageMeta = { title: 'Leaderboard', path: paths.leaderboard, parent: arena, background: 'arena-leaderboard' }
const battleHistory: PageMeta = { title: 'Battle history', path: paths.battleHistory, parent: arena, background: 'arena' }
// A battle result goes back to the battle history, wherever it was opened from
const battle: PageMeta = { title: 'Battle', path: (params) => paths.battle(params.battleId ?? ''), parent: battleHistory, narrow: true, background: 'arena' }
const profile: PageMeta = { title: 'Profile', path: paths.profile, parent: hub, narrow: true }
const community: PageMeta = { title: 'Community', path: paths.community, parent: hub, narrow: true }

/** Every screen of the platform, in the order of the router. */
export const meta = {
  hub,
  shop,
  shopPacks,
  shopShards: { title: 'Shards', parent: shop, narrow: true, background: 'shop-shards' },
  packOpening: { title: 'Pack opening', parent: shopPacks, background: 'shop-packs' },
  shopHistory: { title: 'History', parent: shop, narrow: true, background: (search) => (search.get('tab') === 'packs' ? 'shop-packs' : 'shop-shards') },
  ship,
  cards,
  card: { title: 'Card', parent: cards, hideTitle: true },
  decks,
  deckNew: { title: 'New deck', parent: decks, hideNav: true },
  deckEditor: { title: 'Edit deck', parent: decks, hideNav: true },
  trades,
  tradeNew: { title: 'New trade', parent: trades, hideNav: true },
  trade: { title: 'Trade', parent: trades, background: 'ship-trades' },
  arena,
  fight,
  arenaQuick: { title: 'Quick match', parent: fight, background: 'arena-fight-quick' },
  arenaRanked: { title: 'Ranked match', parent: fight, background: 'arena-fight-ranked' },
  arenaFriend: { title: 'Friend match', parent: fight, background: 'arena-fight-friend' },
  challenges: { title: 'Challenges', parent: fight, background: 'arena-fight' },
  battle,
  replay: { title: 'Replay', parent: battle, hideNav: true, background: 'arena' },
  battleHistory,
  leaderboard,
  profile,
  friends: { title: 'Friends', parent: profile, narrow: true },
  community,
  summoner: { title: 'Summoner', parent: leaderboard, narrow: true },
  settings: { title: 'Settings', parent: hub, narrow: true },
  story: { title: 'Story', parent: hub, immersive: true },
  tutorial: { title: 'Tutorial', path: paths.tutorial, parent: hub, narrow: true },
  // The page shows the title in its own box, with the way back to the hub
  notFound: { title: 'Page not found', hideTitle: true, background: 'void' },
} satisfies Record<string, PageMeta>
