import { HourglassMediumIcon, LightningIcon, TrophyIcon, UsersThreeIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { AreaMenu } from '../components/AreaMenu'
import { areaImages } from '../content/areaImages'
import { paths } from '../routes/paths'

const icon = { size: 24, weight: 'bold' } as const

function remaining(until: Date, now: number) {
  const minutes = Math.max(0, Math.ceil((until.getTime() - now) / 60000))
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

/**
 * Fight: choose a match mode. No request of its own: the deck is chosen, and checked, on the mode screen.
 * The modes have their own screen, apart from the Arena menu, because the product plan adds Tournament and Versus AI after launch:
 * on the Arena menu, next to Battle history and Leaderboard, they would crowd it.
 */
export function ArenaFightPage() {
  const { user } = useCurrentUser()
  const [now] = useState(Date.now)
  const challenges = user.pendingChallengesReceived
  const shieldUntil = user.protectedUntil ? new Date(user.protectedUntil) : null
  const shielded = shieldUntil !== null && shieldUntil.getTime() > now

  return (
    <AreaMenu
      tone="arena"
      items={[
        {
          to: paths.arenaRanked,
          title: 'Ranked',
          description: 'Opponents with similar Trophies. 30 Energy to win.',
          icon: <TrophyIcon {...icon} />,
          image: areaImages['arena-fight-ranked'],
          note: shielded && shieldUntil ? `Ranked shield active: ${remaining(shieldUntil, now)} remaining. Starting a Ranked attack ends this protection.` : undefined,
        },
        {
          to: paths.arenaQuick,
          title: 'Quick',
          description: 'Random recently active opponents. 20 Energy to win. No Trophies or rewards.',
          icon: <LightningIcon {...icon} />,
          image: areaImages['arena-fight-quick'],
        },
        {
          to: paths.arenaFriend,
          title: 'Friend',
          description: 'Against a friend. 30 Energy to win. No Trophies or rewards.',
          icon: <UsersThreeIcon {...icon} />,
          image: areaImages['arena-fight-friend'],
        },
        {
          to: paths.challenges,
          title: 'Challenges',
          description: 'Requests you sent and received.',
          icon: <HourglassMediumIcon {...icon} />,
          size: 'small',
          badge: challenges ? { count: challenges, label: 'challenges waiting for your answer' } : undefined,
        },
      ]}
    />
  )
}
