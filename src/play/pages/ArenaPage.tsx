import { ClockCounterClockwiseIcon, RankingIcon, SwordIcon } from '@phosphor-icons/react'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { AreaMenu } from '../components/AreaMenu'
import { areaImages } from '../content/areaImages'
import { paths } from '../routes/paths'

const icon = { size: 24, weight: 'bold' } as const

/** Arena: menu of the battle area. Fight leads to the match modes, the other screens link back here. */
export function ArenaPage() {
  const challenges = useCurrentUser().user.pendingChallengesReceived

  return (
    <AreaMenu
      tone="arena"
      items={[
        {
          to: paths.arenaFight,
          title: 'Fight',
          description: 'Ranked, quick or against a friend: choose your deck and face your opponent.',
          icon: <SwordIcon {...icon} />,
          image: areaImages['arena-fight'],
          badge: challenges ? { count: challenges, label: 'challenges waiting for your answer' } : undefined,
          size: 'featured',
        },
        {
          to: paths.leaderboard,
          title: 'Leaderboard',
          description: 'The Orbits of this season and your place in them.',
          icon: <RankingIcon {...icon} />,
          image: areaImages['arena-leaderboard'],
        },
        {
          to: paths.battleHistory,
          title: 'Battle history',
          description: 'Your past battles and their replays.',
          icon: <ClockCounterClockwiseIcon {...icon} />,
          size: 'small',
        },
      ]}
    />
  )
}
