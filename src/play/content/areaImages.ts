/**
 * Illustrations of the area menus (Shop, Ship, Arena, Fight), from the image pipeline (docs/images.md): square crop, 240, 480, 768 and 1024 px.
 * Imported one by one, so a missing file stops the build instead of leaving a card without its illustration.
 * The cards crop them with object-fit: keep the subject in the middle of the square.
 */
import lore03768 from '@/assets/images/lore/lore-03-square-768w.webp'
import lore031024 from '@/assets/images/lore/lore-03-square-1024w.webp'
import shopPacks240 from '@/assets/images/areas/shop-packs-square-240w.webp'
import shopPacks480 from '@/assets/images/areas/shop-packs-square-480w.webp'
import shopPacks768 from '@/assets/images/areas/shop-packs-square-768w.webp'
import shopPacks1024 from '@/assets/images/areas/shop-packs-square-1024w.webp'
import shopShards240 from '@/assets/images/areas/shop-shards-square-240w.webp'
import shopShards480 from '@/assets/images/areas/shop-shards-square-480w.webp'
import shopShards768 from '@/assets/images/areas/shop-shards-square-768w.webp'
import shopShards1024 from '@/assets/images/areas/shop-shards-square-1024w.webp'
import shipCards240 from '@/assets/images/areas/ship-cards-square-240w.webp'
import shipCards480 from '@/assets/images/areas/ship-cards-square-480w.webp'
import shipCards768 from '@/assets/images/areas/ship-cards-square-768w.webp'
import shipCards1024 from '@/assets/images/areas/ship-cards-square-1024w.webp'
import shipDecks240 from '@/assets/images/areas/ship-decks-square-240w.webp'
import shipDecks480 from '@/assets/images/areas/ship-decks-square-480w.webp'
import shipDecks768 from '@/assets/images/areas/ship-decks-square-768w.webp'
import shipDecks1024 from '@/assets/images/areas/ship-decks-square-1024w.webp'
import shipTrades240 from '@/assets/images/areas/ship-trades-square-240w.webp'
import shipTrades480 from '@/assets/images/areas/ship-trades-square-480w.webp'
import shipTrades768 from '@/assets/images/areas/ship-trades-square-768w.webp'
import shipTrades1024 from '@/assets/images/areas/ship-trades-square-1024w.webp'
import arenaLeaderboard240 from '@/assets/images/areas/arena-leaderboard-square-240w.webp'
import arenaLeaderboard480 from '@/assets/images/areas/arena-leaderboard-square-480w.webp'
import arenaLeaderboard768 from '@/assets/images/areas/arena-leaderboard-square-768w.webp'
import arenaLeaderboard1024 from '@/assets/images/areas/arena-leaderboard-square-1024w.webp'
import arenaFightRanked240 from '@/assets/images/areas/arena-fight-ranked-square-240w.webp'
import arenaFightRanked480 from '@/assets/images/areas/arena-fight-ranked-square-480w.webp'
import arenaFightRanked768 from '@/assets/images/areas/arena-fight-ranked-square-768w.webp'
import arenaFightRanked1024 from '@/assets/images/areas/arena-fight-ranked-square-1024w.webp'
import arenaFightQuick240 from '@/assets/images/areas/arena-fight-quick-square-240w.webp'
import arenaFightQuick480 from '@/assets/images/areas/arena-fight-quick-square-480w.webp'
import arenaFightQuick768 from '@/assets/images/areas/arena-fight-quick-square-768w.webp'
import arenaFightQuick1024 from '@/assets/images/areas/arena-fight-quick-square-1024w.webp'
import arenaFightFriend240 from '@/assets/images/areas/arena-fight-friend-square-240w.webp'
import arenaFightFriend480 from '@/assets/images/areas/arena-fight-friend-square-480w.webp'
import arenaFightFriend768 from '@/assets/images/areas/arena-fight-friend-square-768w.webp'
import arenaFightFriend1024 from '@/assets/images/areas/arena-fight-friend-square-1024w.webp'
import type { AreaImage } from '../components/AreaMenu'

/** Files by width. The 240 and 480 px ones are for the small illustrations beside the text on phones. */
function image(files: { 240?: string; 480?: string; 768: string; 1024: string }): AreaImage {
  return {
    src: files[768],
    srcSet: Object.entries(files)
      .map(([width, url]) => `${url} ${width}w`)
      .join(', '),
  }
}

/** One illustration per destination, named <area>-<destination>. Fight uses a lore illustration: the clash of Lava and Ice, always shown large. */
export const areaImages = {
  'arena-fight': image({ 768: lore03768, 1024: lore031024 }),
  'shop-packs': image({ 240: shopPacks240, 480: shopPacks480, 768: shopPacks768, 1024: shopPacks1024 }),
  'shop-shards': image({ 240: shopShards240, 480: shopShards480, 768: shopShards768, 1024: shopShards1024 }),
  'ship-cards': image({ 240: shipCards240, 480: shipCards480, 768: shipCards768, 1024: shipCards1024 }),
  'ship-decks': image({ 240: shipDecks240, 480: shipDecks480, 768: shipDecks768, 1024: shipDecks1024 }),
  'ship-trades': image({ 240: shipTrades240, 480: shipTrades480, 768: shipTrades768, 1024: shipTrades1024 }),
  'arena-leaderboard': image({ 240: arenaLeaderboard240, 480: arenaLeaderboard480, 768: arenaLeaderboard768, 1024: arenaLeaderboard1024 }),
  'arena-fight-ranked': image({ 240: arenaFightRanked240, 480: arenaFightRanked480, 768: arenaFightRanked768, 1024: arenaFightRanked1024 }),
  'arena-fight-quick': image({ 240: arenaFightQuick240, 480: arenaFightQuick480, 768: arenaFightQuick768, 1024: arenaFightQuick1024 }),
  'arena-fight-friend': image({ 240: arenaFightFriend240, 480: arenaFightFriend480, 768: arenaFightFriend768, 1024: arenaFightFriend1024 }),
} satisfies Record<string, AreaImage>
