import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { arenaService } from '@/play/api/arena'
import { decksService } from '@/play/api/decks'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Panel } from '@/shared/components/Panel'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { paths } from '../routes/paths'
import { DeckSelect } from './DeckSelect'

/** Props of {@link RematchPanel}. */
interface RematchPanelProps {
  /** The match just played. */
  battleId: string
  opponentName: string
}

/** Rematch after a Quick or Friend match: choose a deck and challenge the same Summoner again. Never used for Ranked. */
export function RematchPanel({ battleId, opponentName }: RematchPanelProps) {
  const navigate = useNavigate()
  const decks = useApiQuery(decksService.list)
  const [chosenId, setChosenId] = useState<number>()
  const [sent, setSent] = useState(false)

  // PLAYED: the match ran at once, show its result. PENDING: the opponent has to accept first.
  const rematch = useApiAction(async (deckId: number) => {
    const battle = await arenaService.rematch(battleId, deckId)
    if (battle.status === 'PLAYED') await navigate(paths.battle(battle.id))
    else setSent(true)
  })

  if (decks.status === 'loading') return <output>Loading…</output>
  if (decks.status === 'error') return <ErrorBox message={decks.errorMessage} onRetry={decks.reload} />

  const validDecks = decks.data.filter((deck) => deck.status === 'VALID')
  const deck = validDecks.find((item) => item.id === chosenId) ?? validDecks[0]

  return (
    <Panel as="div" tone="arena">
      <div className="column gap-s">
        <h2 className="h4">Rematch</h2>
        <p>Play {opponentName} again.</p>

        {/* Not having a valid deck is not an alarm: a normal text with a link, like in Ranked and Quick. */}
        {deck ? (
          <DeckSelect label="Your deck" decks={validDecks} value={deck.id} onChange={setChosenId} />
        ) : (
          <p>
            You have no valid deck. <Link to={paths.decks}>Fix or create a deck</Link> to play again.
          </p>
        )}

        <Button tone="arena" disabled={!deck || rematch.pending || sent} onClick={() => deck && void rematch.run(deck.id)}>
          {rematch.pending ? 'Please wait…' : 'Rematch'}
        </Button>

        {/* Always in the page, so screen readers announce the text when it appears. Hidden while empty, so it takes no room */}
        <output className={sent ? undefined : 'visually-hidden'}>
          {sent && (
            <>
              Challenge sent. Waiting for {opponentName} to accept. <Link to={paths.challenges}>Pending challenges</Link>
            </>
          )}
        </output>
        {rematch.errorMessage && <ErrorBox message={rematch.errorMessage} />}
      </div>
    </Panel>
  )
}
