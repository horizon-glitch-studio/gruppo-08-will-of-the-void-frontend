import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { arenaService } from '@/play/api/arena'
import { decksService } from '@/play/api/decks'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Skeleton, SkeletonBlock, SkeletonField } from '@/shared/components/Loading'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useAttackDeck } from '../hooks/useAttackDeck'
import { paths } from '../routes/paths'
import { ArenaDeckSelect } from './ArenaDeckSelect'

/** Props of {@link ArenaRematchPanel}. */
interface ArenaRematchPanelProps {
  /** The match just played. */
  battleId: string
  opponentName: string
  /** id of the heading ("Play … again"), for the section around the panel. */
  headingId: string
}

/** Rematch after a Quick or Friend match: choose a deck and challenge the same Summoner again. Never used for Ranked. The page gives it its box. */
export function ArenaRematchPanel({ battleId, opponentName, headingId }: ArenaRematchPanelProps) {
  const navigate = useNavigate()
  const decks = useApiQuery(decksService.list)
  const [chosenId, setChosenId] = useState<number>()
  const attackDeck = useAttackDeck()
  const [sent, setSent] = useState(false)

  // PLAYED: the match ran at once, show its result. PENDING: the opponent has to accept first.
  const rematch = useApiAction(async (deckId: number) => {
    const battle = await arenaService.rematch(battleId, deckId)
    if (battle.status === 'PLAYED') await navigate(paths.battle(battle.id))
    else setSent(true)
  })

  const heading = (
    <h2 id={headingId} className="h4 wrap-anywhere">
      Play {opponentName} again
    </h2>
  )
  if (decks.status !== 'success')
    return (
      <div className="column gap-s">
        {heading}
        {decks.status === 'loading' ? (
          <Skeleton
            loading
            label="Loading your decks…"
            className="column gap-s"
            fallback={
              <>
                <SkeletonField label="Your deck" />
                <div className="row">
                  <SkeletonBlock shape="button" label="Rematch" />
                </div>
              </>
            }
          />
        ) : (
          <ErrorBox message={decks.errorMessage} onRetry={decks.reload} />
        )}
      </div>
    )

  const validDecks = decks.data.filter((deck) => deck.status === 'VALID')
  const deck = attackDeck.pick(validDecks, chosenId)

  return (
    <div className="column gap-s">
      {heading}

      {/* Not having a valid deck is not an alarm: a normal text with a link, like in Ranked and Quick. */}
      {deck ? (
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
        <p>
          You have no valid deck. <Link to={paths.decks}>Fix or create deck</Link> to play again.
        </p>
      )}

      {/* In a row, so the button keeps its own width */}
      <div className="row">
        <Button tone="arena" icon={<ArrowCounterClockwiseIcon size={18} weight="bold" />} disabled={!deck || rematch.pending || sent} onClick={() => deck && void rematch.run(deck.id)}>
          {rematch.pending ? 'Please wait…' : 'Rematch'}
        </Button>
      </div>

      {/* Always in the page, so screen readers announce the text when it appears. Hidden while empty, so it takes no room */}
      <output className={sent ? 'wrap-anywhere' : 'visually-hidden'}>
        {sent && (
          <>
            Challenge sent. Waiting for {opponentName} to accept. <Link to={paths.challenges}>Pending challenges</Link>
          </>
        )}
      </output>
      {rematch.errorMessage && <ErrorBox message={rematch.errorMessage} />}
    </div>
  )
}
