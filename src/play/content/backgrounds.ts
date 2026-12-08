import shopPacks480 from '@/assets/images/areas/shop-packs-square-480w.webp'
import shopPacks768 from '@/assets/images/areas/shop-packs-square-768w.webp'
import shopPacks1024 from '@/assets/images/areas/shop-packs-square-1024w.webp'
import shopPacks1536 from '@/assets/images/areas/shop-packs-square-1536w.webp'
import shopPacks2048 from '@/assets/images/areas/shop-packs-square-2048w.webp'
import shopShards480 from '@/assets/images/areas/shop-shards-square-480w.webp'
import shopShards768 from '@/assets/images/areas/shop-shards-square-768w.webp'
import shopShards1024 from '@/assets/images/areas/shop-shards-square-1024w.webp'
import shopShards1536 from '@/assets/images/areas/shop-shards-square-1536w.webp'
import shopShards2048 from '@/assets/images/areas/shop-shards-square-2048w.webp'
import shipTrades480 from '@/assets/images/areas/ship-trades-square-480w.webp'
import shipTrades768 from '@/assets/images/areas/ship-trades-square-768w.webp'
import shipTrades1024 from '@/assets/images/areas/ship-trades-square-1024w.webp'
import shipTrades1536 from '@/assets/images/areas/ship-trades-square-1536w.webp'
import shipTrades2048 from '@/assets/images/areas/ship-trades-square-2048w.webp'
import arenaLeaderboard480 from '@/assets/images/areas/arena-leaderboard-square-480w.webp'
import arenaLeaderboard768 from '@/assets/images/areas/arena-leaderboard-square-768w.webp'
import arenaLeaderboard1024 from '@/assets/images/areas/arena-leaderboard-square-1024w.webp'
import arenaLeaderboard1536 from '@/assets/images/areas/arena-leaderboard-square-1536w.webp'
import arenaLeaderboard2048 from '@/assets/images/areas/arena-leaderboard-square-2048w.webp'
import arenaFightQuick480 from '@/assets/images/areas/arena-fight-quick-square-480w.webp'
import arenaFightQuick768 from '@/assets/images/areas/arena-fight-quick-square-768w.webp'
import arenaFightQuick1024 from '@/assets/images/areas/arena-fight-quick-square-1024w.webp'
import arenaFightQuick1536 from '@/assets/images/areas/arena-fight-quick-square-1536w.webp'
import arenaFightQuick2048 from '@/assets/images/areas/arena-fight-quick-square-2048w.webp'
import arenaFightRanked480 from '@/assets/images/areas/arena-fight-ranked-square-480w.webp'
import arenaFightRanked768 from '@/assets/images/areas/arena-fight-ranked-square-768w.webp'
import arenaFightRanked1024 from '@/assets/images/areas/arena-fight-ranked-square-1024w.webp'
import arenaFightRanked1536 from '@/assets/images/areas/arena-fight-ranked-square-1536w.webp'
import arenaFightRanked2048 from '@/assets/images/areas/arena-fight-ranked-square-2048w.webp'
import arenaFightFriend480 from '@/assets/images/areas/arena-fight-friend-square-480w.webp'
import arenaFightFriend768 from '@/assets/images/areas/arena-fight-friend-square-768w.webp'
import arenaFightFriend1024 from '@/assets/images/areas/arena-fight-friend-square-1024w.webp'
import arenaFightFriend1536 from '@/assets/images/areas/arena-fight-friend-square-1536w.webp'
import arenaFightFriend2048 from '@/assets/images/areas/arena-fight-friend-square-2048w.webp'
import lore02768 from '@/assets/images/lore/lore-02-square-768w.webp'
import lore021024 from '@/assets/images/lore/lore-02-square-1024w.webp'
import lore021536 from '@/assets/images/lore/lore-02-square-1536w.webp'
import lore022048 from '@/assets/images/lore/lore-02-square-2048w.webp'
import lore03768 from '@/assets/images/lore/lore-03-square-768w.webp'
import lore031024 from '@/assets/images/lore/lore-03-square-1024w.webp'
import lore031536 from '@/assets/images/lore/lore-03-square-1536w.webp'
import lore032048 from '@/assets/images/lore/lore-03-square-2048w.webp'
import lore06768 from '@/assets/images/lore/lore-06-square-768w.webp'
import lore061024 from '@/assets/images/lore/lore-06-square-1024w.webp'
import lore061536 from '@/assets/images/lore/lore-06-square-1536w.webp'
import lore062048 from '@/assets/images/lore/lore-06-square-2048w.webp'
import lore08768 from '@/assets/images/lore/lore-08-square-768w.webp'
import lore081024 from '@/assets/images/lore/lore-08-square-1024w.webp'
import lore081536 from '@/assets/images/lore/lore-08-square-1536w.webp'
import lore082048 from '@/assets/images/lore/lore-08-square-2048w.webp'

/** A background: the 1024 px file as src, every width in srcSet. */
export interface Background {
  src: string
  srcSet: string
}

/** Files by width. */
function background(files: Record<number, string>): Background {
  return {
    src: files[1024],
    srcSet: Object.entries(files)
      .map(([width, url]) => `${url} ${width}w`)
      .join(', '),
  }
}

/**
 * Background images of the /play screens, from the image pipeline (docs/images.md): square crop, 480 to 2048 px (the lore ones from 768).
 * A screen picks one with the `background` key of its route meta (routes/meta.ts); PlatformLayout shows it fixed behind the whole screen.
 * Imported one by one, so a missing file stops the build instead of leaving a screen without its background.
 */
export const backgrounds = {
  'shop-packs': background({ 480: shopPacks480, 768: shopPacks768, 1024: shopPacks1024, 1536: shopPacks1536, 2048: shopPacks2048 }),
  'shop-shards': background({ 480: shopShards480, 768: shopShards768, 1024: shopShards1024, 1536: shopShards1536, 2048: shopShards2048 }),
  'ship-trades': background({ 480: shipTrades480, 768: shipTrades768, 1024: shipTrades1024, 1536: shipTrades1536, 2048: shipTrades2048 }),
  'arena-leaderboard': background({ 480: arenaLeaderboard480, 768: arenaLeaderboard768, 1024: arenaLeaderboard1024, 1536: arenaLeaderboard1536, 2048: arenaLeaderboard2048 }),
  'arena-fight-quick': background({ 480: arenaFightQuick480, 768: arenaFightQuick768, 1024: arenaFightQuick1024, 1536: arenaFightQuick1536, 2048: arenaFightQuick2048 }),
  'arena-fight-ranked': background({ 480: arenaFightRanked480, 768: arenaFightRanked768, 1024: arenaFightRanked1024, 1536: arenaFightRanked1536, 2048: arenaFightRanked2048 }),
  'arena-fight-friend': background({ 480: arenaFightFriend480, 768: arenaFightFriend768, 1024: arenaFightFriend1024, 1536: arenaFightFriend1536, 2048: arenaFightFriend2048 }),
  // Challenges: the Fight illustration (the clash of Lava and Ice)
  'arena-fight': background({ 768: lore03768, 1024: lore031024, 1536: lore031536, 2048: lore032048 }),
  // Battle, replay and battle history: the Arena
  arena: background({ 768: lore06768, 1024: lore061024, 1536: lore061536, 2048: lore062048 }),
  // Page not found: the Void swallowing everything
  void: background({ 768: lore02768, 1024: lore021024, 1536: lore021536, 2048: lore022048 }),
  // Cards and decks: the Ship
  ship: background({ 768: lore08768, 1024: lore081024, 1536: lore081536, 2048: lore082048 }),
} satisfies Record<string, Background>

/** Name of a background in the registry. */
export type BackgroundName = keyof typeof backgrounds
