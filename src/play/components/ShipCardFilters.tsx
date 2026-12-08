import { useId, useState } from 'react'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Field } from '@/shared/components/Field'
import { SkeletonBlock, SkeletonField } from '@/shared/components/Loading'
import { CARD_SORTS, CATALOG_SORTS, type CardSort } from '../cardSort'
import styles from './ShipCardFilters.module.css'

/** What the filters show: search text, faction and rarity ids ('' for all), and "only cards I can play" where it is offered. */
export interface CardFilterValues {
  sort: CardSort
  rarityId: string
  factionId: string
  search: string
  playable?: boolean
}

/** Props of {@link ShipCardFilters}. */
interface ShipCardFiltersProps {
  values: CardFilterValues
  /** Receives only the values that changed. */
  onChange: (changes: Partial<CardFilterValues>) => void
  factions: { id: number; name: string }[]
  rarities: { id: number; name: string }[]
  /** Shows the "Only cards I can play" switch (Cards: the deck editor lists playable cards only). */
  showPlayable?: boolean
  /** Offers the sort orders supported by the catalog. */
  catalog?: boolean
  /** Shown under the fields, for example when factions and rarities could not be loaded. */
  error?: string
  /** Keeps the filters behind the Filters button on wide screens too (deck editor: the page already has a lot beside them). */
  compact?: boolean
}

/**
 * Sort and filters of the owned cards, in one box: sort, rarity, faction, name, the playable switch, clear.
 * Phones, and every screen with compact: the sort stays in view beside a Filters button (with the count of the active ones) that shows and hides the rest.
 * The sort is not a filter: it is not counted and Clear keeps it.
 */
export function ShipCardFilters({ values, onChange, factions, rarities, showPlayable = false, catalog = false, error, compact = false }: ShipCardFiltersProps) {
  const panelId = useId()
  const [open, setOpen] = useState(false)
  const active = [values.search.trim() !== '', values.rarityId !== '', values.factionId !== '', showPlayable && values.playable === true].filter(Boolean).length

  return (
    <div className={styles.box} data-compact={compact || undefined}>
      <div className={styles.top}>
        <Field as="select" label="Sort" value={values.sort} onChange={(event) => onChange({ sort: event.target.value as CardSort })}>
          {Object.entries(catalog ? CATALOG_SORTS : CARD_SORTS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Field>
        <Button tone="ship" className={styles.toggle} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((shown) => !shown)}>
          <span className="row gap-2xs">
            Filters
            <Badge count={active} label="active" />
          </span>
        </Button>
      </div>

      <div id={panelId} className={styles.panel} data-open={open || undefined}>
        <Field as="select" label="Rarity" value={values.rarityId} onChange={(event) => onChange({ rarityId: event.target.value })}>
          <option value="">All rarities</option>
          {rarities.map((rarity) => (
            <option key={rarity.id} value={rarity.id}>
              {rarity.name}
            </option>
          ))}
        </Field>
        <Field as="select" label="Faction" value={values.factionId} onChange={(event) => onChange({ factionId: event.target.value })}>
          <option value="">All factions</option>
          {factions.map((faction) => (
            <option key={faction.id} value={faction.id}>
              {faction.name}
            </option>
          ))}
        </Field>
        <Field type="search" label="Name" value={values.search} placeholder="Search by name…" onChange={(event) => onChange({ search: event.target.value })} />
        {showPlayable && (
          <label className={styles.switch}>
            <input
              type="checkbox"
              // No aria-checked: the browser exposes the checked state of the native checkbox (ARIA in HTML)
              // oxlint-disable-next-line jsx-a11y/role-has-required-aria-props
              role="switch"
              checked={values.playable === true}
              onChange={(event) => onChange({ playable: event.target.checked })}
            />
            Only cards I can play
          </label>
        )}
        {active > 0 && (
          <Button tone="ship" className={styles.clear} onClick={() => onChange({ search: '', rarityId: '', factionId: '', playable: false })}>
            Clear filters
          </Button>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </div>
  )
}

/** Placeholder of the compact filters, with the same box: the Sort field and the Filters button. */
export function ShipCardFiltersSkeleton() {
  return (
    <div className={styles.box} data-compact>
      <div className={styles.top}>
        <SkeletonField label="Sort" />
        <SkeletonBlock shape="button" label="Filters" className={styles.toggle} />
      </div>
    </div>
  )
}
