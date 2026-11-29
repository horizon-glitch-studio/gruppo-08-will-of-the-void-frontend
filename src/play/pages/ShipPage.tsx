import { ArrowsLeftRightIcon, CardsIcon, StackIcon } from '@phosphor-icons/react'
import { AreaMenu } from '../components/AreaMenu'
import { areaImages } from '../content/areaImages'
import { paths } from '../routes/paths'

const icon = { size: 24, weight: 'bold' } as const

/** Ship: menu of the cards area. Cards, Decks and Trades link back here. */
export function ShipPage() {
  return (
    <AreaMenu
      tone="ship"
      items={[
        {
          to: paths.cards,
          title: 'Cards',
          description: 'Every card on board, with filters, and the archive of the Wanderers who left.',
          icon: <CardsIcon {...icon} />,
          image: areaImages['ship-cards'],
        },
        {
          to: paths.decks,
          title: 'Decks',
          description: 'Build decks of 30 cards and choose the one that defends your Ship.',
          icon: <StackIcon {...icon} />,
          image: areaImages['ship-decks'],
        },
        {
          to: paths.trades,
          title: 'Trades',
          description: 'Swap cards with other Summoners and answer the offers you received.',
          icon: <ArrowsLeftRightIcon {...icon} />,
          image: areaImages['ship-trades'],
        },
      ]}
    />
  )
}
