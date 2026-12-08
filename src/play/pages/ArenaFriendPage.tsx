import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router'
import { arenaService } from '@/play/api/arena'
import { communityService, MAX_FRIENDS } from '@/play/api/community'
import { decksService } from '@/play/api/decks'
import { Button, ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Skeleton, SkeletonField } from '@/shared/components/Loading'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { ArenaDeckSelect, NoValidDeck } from '../components/ArenaDeckSelect'
import { ArenaOpponentsSkeleton } from '../components/ArenaOpponentsSkeleton'
import { SummonerName } from '../components/SummonerName'
import { TrophyCount } from '../components/TrophyCount'
import { useAttackDeck } from '../hooks/useAttackDeck'
import { useDeckParam } from '../hooks/useDeckParam'
import { paths } from '../routes/paths'

/** Friend match screen: challenge a friend with the chosen deck. */
export function ArenaFriendPage() {
  const navigate = useNavigate()
  const [chosenId, setChosenId] = useDeckParam()
  const attackDeck = useAttackDeck()
  const [sentTo, setSentTo] = useState<string>()
  // Friends challenged in this visit: their button stays off, as "Challenge sent"
  const [sent, setSent] = useState<ReadonlySet<string>>(new Set())
  const [challenged, setChallenged] = useState<string>()

  const load = useCallback(async (signal: AbortSignal) => {
    const [friends, decks] = await Promise.all([communityService.listFriends({ size: MAX_FRIENDS }, signal), decksService.list(signal)])
    return { friends: friends.items, decks }
  }, [])
  const { status, data, errorMessage, reload } = useApiQuery(load)

  // PLAYED: the match ran at once, show the result. PENDING: the friend has to accept first
  const challenge = useApiAction(async (username: string, deckId: number) => {
    setSentTo(undefined)
    setChallenged(username)
    const battle = await arenaService.challengeFriend(username, deckId)
    if (battle.status === 'PLAYED') await navigate(paths.battle(battle.id))
    else {
      setSentTo(username)
      setSent((previous) => new Set(previous).add(username))
    }
  })

  const validDecks = data?.decks.filter((item) => item.status === 'VALID') ?? []
  const deck = attackDeck.pick(validDecks, chosenId)
  const loading = status === 'loading'

  // Headings, texts and links are known at once: only the decks and the friends wait for the server. Each block on frosted glass over the Friend match image
  return (
    <div className="column gap-l">
      <section aria-labelledby="friend-deck" className="glass glass-box column gap-s">
        <h2 id="friend-deck" className="h3">
          Choose your deck
        </h2>
        <Skeleton loading={loading} fallback={<SkeletonField label="Your deck" />}>
          {data &&
            (deck ? (
              <ArenaDeckSelect
                label="Your deck"
                decks={validDecks}
                value={deck.id}
                onChange={(id) => {
                  setChosenId(id)
                  attackDeck.save(id)
                }}
              />
            ) : (
              <NoValidDeck />
            ))}
        </Skeleton>
      </section>

      <section aria-labelledby="friend-list" className="glass glass-box column gap-m">
        <h2 id="friend-list" className="h3">
          Choose a friend
        </h2>

        <Skeleton loading={loading} label="Loading friends…" className="column gap-m" fallback={<ArenaOpponentsSkeleton action="Challenge" />}>
          {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
          {data &&
            (data.friends.length === 0 ? (
              <p>You have no friends yet.</p>
            ) : (
              <ul className="list-rows">
                {data.friends.map((friend) => (
                  <li key={friend.friendshipId} className="column gap-s">
                    <div className="entry-row">
                      <SummonerName username={friend.username} avatar={friend.avatar} heading="h3" detail={<TrophyCount trophies={friend.trophies} />} />
                      <Button
                        tone="arena"
                        pending={challenge.pending && challenged === friend.username}
                        disabled={!deck || challenge.pending || sent.has(friend.username)}
                        onClick={() => deck && void challenge.run(friend.username, deck.id)}
                      >
                        {challenge.pending && challenged === friend.username ? 'Sending challenge…' : sent.has(friend.username) ? 'Challenge sent' : 'Challenge'}
                      </Button>
                    </div>
                    {/* The button already says it: the sentence is for screen readers */}
                    <output className="visually-hidden">{sentTo === friend.username ? `Challenge sent. Waiting for ${friend.username} to accept.` : ''}</output>
                    {/* The error of the last challenge, in its row. A challenge already pending, sent by either of you, waits in Challenges */}
                    {challenged === friend.username &&
                      challenge.errorMessage &&
                      (challenge.errorCode === 'BATTLE_ALREADY_PENDING' ? (
                        <div className="entry-row">
                          <p role="alert">{challenge.errorMessage}</p>
                          <ButtonLink to={paths.challenges} tone="arena">
                            View challenge
                          </ButtonLink>
                        </div>
                      ) : (
                        <ErrorBox message={challenge.errorMessage} />
                      ))}
                  </li>
                ))}
              </ul>
            ))}
        </Skeleton>

        <ButtonLink to={paths.challenges} tone="arena">
          Pending challenges
        </ButtonLink>
      </section>
    </div>
  )
}
