import { CardsIcon, ClockCounterClockwiseIcon, CurrencyEthIcon } from '@phosphor-icons/react'
import { AreaMenu } from '../components/AreaMenu'
import { areaImages } from '../content/areaImages'
import { paths } from '../routes/paths'

const icon = { size: 24, weight: 'bold' } as const

/** Shop: menu of packs and Shards. Packs, Shards and History link back here. */
export function ShopPage() {
  return (
    <AreaMenu
      tone="shop"
      items={[
        {
          to: paths.shopPacks,
          title: 'Packs',
          description: 'Open packs of five cards. Event packs bring Wanderers for a limited time.',
          icon: <CardsIcon {...icon} />,
          image: areaImages['shop-packs'],
          size: 'featured',
        },
        {
          to: paths.shopShards,
          title: 'Shards',
          description: "You can't buy Shards yet. See how to earn them by playing.",
          icon: <CurrencyEthIcon {...icon} />,
          image: areaImages['shop-shards'],
        },
        {
          to: paths.shopHistory,
          title: 'History',
          description: 'Every Shard you earned and spent, and the packs you opened.',
          icon: <ClockCounterClockwiseIcon {...icon} />,
          size: 'small',
        },
      ]}
    />
  )
}
