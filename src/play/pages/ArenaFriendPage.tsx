import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router'
import { arenaService } from '@/play/api/arena'
import { communityService } from '@/play/api/community'
import { decksService } from '@/play/api/decks'
import { Button, ButtonLink } from '@/shared/components/Button'
import { Skeleton } from '@/shared/components/Loading'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Panel } from '@/shared/components/Panel'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { ArenaOpponentsSkeleton } from '../components/ArenaOpponentsSkeleton'
import { DeckSelect, NoValidDeck } from '../components/DeckSelect'
import { useDeckParam } from '../hooks/useDeckParam'
import { paths } from '../routes/paths'

/** Friend match screen: challenge a friend with the chosen deck. */
export function ArenaFriendPage() {
  const navigate = useNavigate()
  const [chosenId, setChosenId] = useDeckParam()
  const [sentTo, setSentTo] = useState<string>()
  const [challenged, setChallenged] = useState<string>()

  const load = useCallback(async (signal: AbortSignal) => {
    const [friends, decks] = await Promise.all([communityService.listFriends(), decksService.list(signal)])
    return { friends, decks }
  }, [])
  const { status, data, errorMessage, reload } = useApiQuery(load)

  // PLAYED: the match ran at once, show the result. PENDING: the friend has to accept first
  const challenge = useApiAction(async (username: string, deckId: number) => {
    setSentTo(undefined)
    setChallenged(username)
    const battle = await arenaService.challengeFriend(username, deckId)
    if (battle.status === 'PLAYED') await navigate(paths.battle(battle.id))
    else setSentTo(username)
  })

  return (
    <Skeleton loading={status === 'loading'} label="Loading friends…" fallback={<ArenaOpponentsSkeleton />}>
      {status === 'error' ? <ErrorBox message={errorMessage} onRetry={reload} /> : renderMatch()}
    </Skeleton>
  )

  function renderMatch() {
    if (!data) return null

    const validDecks = data.decks.filter((item) => item.status === 'VALID')
    const deck = validDecks.find((item) => item.id === chosenId) ?? validDecks[0]

    return (
      <section aria-labelledby="friend-list" className="column gap-m">
        <h2 id="friend-list" className="h3">
          Choose a friend
        </h2>

        {deck ? <DeckSelect label="Your deck" decks={validDecks} value={deck.id} onChange={setChosenId} /> : <NoValidDeck />}

        {data.friends.length === 0 ? (
          <p>You have no friends yet.</p>
        ) : (
          <ul className="list-plain column gap-s">
            {data.friends.map((friend) => (
              <li key={friend.id}>
                <Panel as="div" tone="arena">
                  <div className="column gap-s">
                    <h3 className="h4">{friend.username}</h3>
                    <p>{friend.online ? 'Online' : 'Offline'}</p>
                    <Button
                      tone="arena"
                      pending={challenge.pending && challenged === friend.username}
                      disabled={!deck || challenge.pending}
                      onClick={() => deck && void challenge.run(friend.username, deck.id)}
                    >
                      {challenge.pending && challenged === friend.username ? 'Sending challenge…' : 'Challenge'}
                    </Button>
                    {sentTo === friend.username && <output>Challenge sent. Waiting for {friend.username} to accept.</output>}
                  </div>
                </Panel>
              </li>
            ))}
          </ul>
        )}

        {challenge.errorMessage && <ErrorBox message={challenge.errorMessage} />}

        <ButtonLink to={paths.challenges} tone="arena">
          Pending challenges
        </ButtonLink>
      </section>
    )
  }
}
