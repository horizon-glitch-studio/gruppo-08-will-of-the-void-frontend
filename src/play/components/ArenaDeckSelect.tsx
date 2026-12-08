import { ButtonLink } from '@/shared/components/Button'
import { Field } from '@/shared/components/Field'
import { paths } from '../routes/paths'

interface ArenaDeckSelectProps {
  label: string
  decks: { id: number; name: string }[]
  value: number
  onChange: (deckId: number) => void
}

/** Select for the deck to play with, on the shared Field. */
export function ArenaDeckSelect({ label, decks, value, onChange }: ArenaDeckSelectProps) {
  return (
    <Field as="select" label={label} value={value} onChange={(event) => onChange(Number(event.target.value))}>
      {decks.map((deck) => (
        <option key={deck.id} value={deck.id}>
          {deck.name}
        </option>
      ))}
    </Field>
  )
}

/** Shown by the match screens instead of ArenaDeckSelect when the player has no valid deck: the reason and the way to Decks. */
export function NoValidDeck() {
  return (
    <div className="column gap-s">
      <p role="alert">You have no valid deck. Fix or create a deck to play.</p>
      <ButtonLink to={paths.decks} tone="arena">
        Open your decks
      </ButtonLink>
    </div>
  )
}
