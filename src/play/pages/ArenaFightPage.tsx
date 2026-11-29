import { HourglassMediumIcon, LightningIcon, TrophyIcon, UsersThreeIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { decksService } from '@/play/api/decks'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { AreaMenu } from '../components/AreaMenu'
import { DeckSelect } from '../components/DeckSelect'
import { areaImages } from '../content/areaImages'
import { useDeckParam, withDeck } from '../hooks/useDeckParam'
import { useReceivedChallengesCount } from '../hooks/usePendingCounts'
import { paths } from '../routes/paths'

const icon = { size: 24, weight: 'bold' } as const

function remaining(until: Date, now: number) {
  const minutes = Math.max(0, Math.ceil((until.getTime() - now) / 60000))
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

/**
 * Fight: choose the attacking deck and a match mode. The chosen deck travels to the mode screen in the address.
 * The modes have their own screen, apart from the Arena menu, because the product plan adds Tournament and Versus AI after launch:
 * on the Arena menu, next to Battle history and Leaderboard, they would crowd it.
 */
export function ArenaFightPage() {
  const { user } = useCurrentUser()
  const { status, data: decks, errorMessage, reload } = useApiQuery(decksService.list)
  const [chosenId, setChosenId] = useDeckParam()
  const [now] = useState(Date.now)
  const challenges = useReceivedChallengesCount()

  if (status === 'loading') return <output>Loading…</output>
  if (status === 'error') return <ErrorBox message={errorMessage} onRetry={reload} />

  const validDecks = decks.filter((deck) => deck.status === 'VALID')
  const deck = validDecks.find((item) => item.id === chosenId) ?? validDecks[0]
  const defense = decks.find((item) => item.isDefenseDeck)
  const rankedReady = defense?.status === 'VALID'
  const shieldUntil = user.protectedUntil ? new Date(user.protectedUntil) : null
  const shielded = shieldUntil !== null && shieldUntil.getTime() > now

  return (
    <AreaMenu
      tone="arena"
      items={[
        rankedReady
          ? {
              to: withDeck(paths.arenaRanked, deck?.id),
              title: 'Ranked',
              description: 'Opponents with similar Trophies. 30 Energy to win.',
              icon: <TrophyIcon {...icon} />,
              image: areaImages['arena-fight-ranked'],
              note: shielded && shieldUntil ? `Ranked shield active: ${remaining(shieldUntil, now)} remaining. Starting a Ranked attack ends this protection.` : undefined,
            }
          : {
              to: paths.decks,
              title: 'Ranked',
              description: 'Your Ship needs a valid defense deck before attacking or being attacked in Ranked. A departed Wanderer or a traded copy can invalidate it.',
              icon: <TrophyIcon {...icon} />,
              image: areaImages['arena-fight-ranked'],
              note: 'Opens your decks, to set or fix the defense.',
            },
        {
          to: withDeck(paths.arenaQuick, deck?.id),
          title: 'Quick',
          description: 'Random recently active opponents. 20 Energy to win. No Trophies or rewards.',
          icon: <LightningIcon {...icon} />,
          image: areaImages['arena-fight-quick'],
        },
        {
          to: withDeck(paths.arenaFriend, deck?.id),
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
    >
      {deck ? <DeckSelect label="Your attacking deck" decks={validDecks} value={deck.id} onChange={setChosenId} /> : <ErrorBox message="You have no valid deck. Fix or create a deck to play." />}
    </AreaMenu>
  )
}
