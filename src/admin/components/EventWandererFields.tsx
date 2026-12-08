import { useId } from 'react'
import { CardThumb } from '@/play/components/CardThumb'
import { cardsService } from '@/shared/api/cards'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { LoadingStatus } from '@/shared/components/Loading'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import styles from './EventPacks.module.css'

/** Selects the active Wanderer cards that an event pack can contain. */
export function EventWandererFields({ selected, onChange, error }: { selected: number[]; onChange: (ids: number[]) => void; error?: string }) {
  const errorId = useId()
  const catalog = useApiQuery(cardsService.listAll)
  const wanderers = catalog.data?.filter((card) => card.rarity.name === 'Wanderer').sort((first, second) => first.name.localeCompare(second.name))

  return (
    <fieldset className="column gap-xs" aria-describedby={error ? errorId : undefined}>
      <legend className="h4">Event Wanderers</legend>
      {catalog.status === 'loading' && <LoadingStatus label="Loading Wanderers…" />}
      {catalog.errorMessage && <ErrorBox message={catalog.errorMessage} onRetry={catalog.reload} />}
      {wanderers?.length === 0 && <p>No active Wanderers are available in the catalog.</p>}
      {wanderers && wanderers.length > 0 && (
        <div className={styles.wanderers}>
          {wanderers.map((card) => (
            <label key={card.id} className={styles.choice}>
              <input
                type="checkbox"
                checked={selected.includes(card.id)}
                aria-describedby={error ? errorId : undefined}
                aria-invalid={Boolean(error)}
                onChange={(event) => onChange(event.target.checked ? [...selected, card.id].sort((a, b) => a - b) : selected.filter((id) => id !== card.id))}
              />
              <CardThumb card={card} />
              <span>{card.name}</span>
            </label>
          ))}
        </div>
      )}
      {error && (
        <p className="field-error" id={errorId}>
          {error}
        </p>
      )}
    </fieldset>
  )
}
