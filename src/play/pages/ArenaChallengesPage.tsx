import { useState } from 'react'
import { useNavigate } from 'react-router'
import { arenaService } from '@/play/api/arena'
import { decksService } from '@/play/api/decks'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Panel } from '@/shared/components/Panel'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { DeckSelect } from '../components/DeckSelect'
import { paths } from '../routes/paths'

const MODE_NAMES: Record<string, string> = { FRIEND: 'Friend match', QUICK: 'Quick match', RANKED: 'Ranked match' }

/** Date and time without seconds, in the browser's time zone. */
function formatExpiry(value: string) {
  return new Date(value).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
}

/** Loads the pending challenges and the decks of the Summoner. Declared outside the component so the function stays stable. */
async function load(signal: AbortSignal) {
  const [battles, decks] = await Promise.all([arenaService.history({ status: 'PENDING', size: 50 }, signal), decksService.list(signal)])
  return { battles, decks }
}

/** Challenges screen: challenges waiting for an answer, received and sent. */
export function ArenaChallengesPage() {
  const navigate = useNavigate()
  const { user } = useCurrentUser()
  const { status, data, errorMessage, reload } = useApiQuery(load)
  // Deck chosen for each received challenge (battle id -> deck id). The first valid deck is used until the Summoner chooses.
  const [chosen, setChosen] = useState<Record<number, number>>({})

  const answer = useApiAction(async (action: 'accept' | 'reject' | 'cancel', battleId: number, deckId?: number) => {
    if (action === 'accept') {
      if (deckId === undefined) return
      // The match is played as soon as the challenge is accepted, so we go straight to its result.
      const battle = await arenaService.accept(battleId, deckId)
      await navigate(paths.battle(battle.id))
      return
    }
    await arenaService.decline(battleId, action)
    reload()
  })

  if (status === 'loading') return <output>Loading…</output>
  if (status === 'error') return <ErrorBox message={errorMessage} onRetry={reload} />

  const validDecks = data.decks.filter((deck) => deck.status === 'VALID')
  const received = data.battles.items.filter((battle) => battle.opponent.id === user.id)
  const sent = data.battles.items.filter((battle) => battle.challenger.id === user.id)

  return (
    <div className="column gap-m">
      <section aria-labelledby="received-challenges" className="column gap-s">
        <h2 id="received-challenges" className="h3">
          Received
        </h2>
        {received.length === 0 && <p>No challenges waiting for you.</p>}
        <ul className="list-plain column gap-s">
          {received.map((battle) => {
            const deckId = chosen[battle.id] ?? validDecks[0]?.id
            return (
              <li key={battle.id}>
                <Panel as="div" tone="arena">
                  <div className="column gap-s">
                    <h3 className="h4">{battle.challenger.username}</h3>
                    <p>{MODE_NAMES[battle.mode] ?? battle.mode}</p>
                    {battle.expiresAt && (
                      <p>
                        Expires <time dateTime={battle.expiresAt}>{formatExpiry(battle.expiresAt)}</time>
                      </p>
                    )}

                    {/* A challenge is accepted with a valid deck: without one, there is nothing to choose. */}
                    {deckId === undefined ? (
                      <ErrorBox message="You have no valid deck. Fix or create a deck to accept." />
                    ) : (
                      <DeckSelect label="Your deck" decks={validDecks} value={deckId} onChange={(id) => setChosen((previous) => ({ ...previous, [battle.id]: id }))} />
                    )}

                    <div className="row gap-s">
                      <Button tone="arena" disabled={answer.pending || deckId === undefined} onClick={() => deckId !== undefined && void answer.run('accept', battle.id, deckId)}>
                        Accept<span className="visually-hidden"> challenge from {battle.challenger.username}</span>
                      </Button>
                      <Button tone="arena" disabled={answer.pending} onClick={() => void answer.run('reject', battle.id)}>
                        Reject<span className="visually-hidden"> challenge from {battle.challenger.username}</span>
                      </Button>
                    </div>
                  </div>
                </Panel>
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="sent-challenges" className="column gap-s">
        <h2 id="sent-challenges" className="h3">
          Sent
        </h2>
        {sent.length === 0 && <p>You have no challenges waiting for an answer.</p>}
        <ul className="list-plain column gap-s">
          {sent.map((battle) => (
            <li key={battle.id}>
              <Panel as="div" tone="arena">
                <div className="column gap-s">
                  <h3 className="h4">{battle.opponent.username}</h3>
                  <p>{MODE_NAMES[battle.mode] ?? battle.mode}</p>
                  {battle.expiresAt && (
                    <p>
                      Expires <time dateTime={battle.expiresAt}>{formatExpiry(battle.expiresAt)}</time>
                    </p>
                  )}
                  <Button tone="arena" disabled={answer.pending} onClick={() => void answer.run('cancel', battle.id)}>
                    Cancel<span className="visually-hidden"> challenge to {battle.opponent.username}</span>
                  </Button>
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      </section>

      {answer.errorMessage && <ErrorBox message={answer.errorMessage} />}
    </div>
  )
}
