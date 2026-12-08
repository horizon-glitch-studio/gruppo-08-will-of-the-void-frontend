import { PlusIcon } from '@phosphor-icons/react'
import { useCallback, useId, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { CardThumb } from '@/play/components/CardThumb'
import { Pagination } from '@/play/components/Pagination'
import { toInt, useUrlParams } from '@/play/hooks/useUrlParams'
import { cardsService } from '@/shared/api/cards'
import { Button, ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { FactionIcon } from '@/shared/components/FactionIcon'
import { Field } from '@/shared/components/Field'
import { LoadingStatus } from '@/shared/components/Loading'
import { Panel } from '@/shared/components/Panel'
import { formatDate } from '@/shared/dates'
import { factionKey } from '@/shared/factions'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { adminCardsService, type AdminCard } from '../api/cards'
import { AdminPageHeader } from '../components/AdminPageHeader'
import { FactionBalancePanel } from '../components/FactionBalancePanel'
import styles from './CardsPage.module.css'

const sorts = [
  { value: 'name', label: 'Name' },
  { value: 'id', label: 'Card ID' },
  { value: 'rarity', label: 'Rarity' },
  { value: 'attack', label: 'Attack' },
  { value: 'defense', label: 'Defense' },
  { value: 'atkShare', label: 'ATK share' },
] as const

/** Finds active and inactive cards in the live backoffice catalog. */
export function CardsPage() {
  // Commit each filter before the next change reads the URL.
  const [params, update] = useUrlParams({ flushSync: true })
  const search = params.get('search')?.trim() || ''
  const factionId = toInt(params.get('factionId')) || undefined
  const rarityId = toInt(params.get('rarityId')) || undefined
  const page = toInt(params.get('page')) ?? 0
  const active = params.get('active')
  const sort = sorts.find(({ value }) => value === params.get('sort'))?.value ?? 'name'
  const { pathname, search: locationSearch } = useLocation()
  const editorState = { catalog: `${pathname}${locationSearch}` }

  const load = useCallback(
    (signal: AbortSignal) => adminCardsService.list({ search, factionId, rarityId, active: active === 'true' ? true : active === 'false' ? false : undefined, sort, page, size: 12 }, signal),
    [search, factionId, rarityId, active, sort, page],
  )
  const query = useApiQuery(load)
  const gameData = useApiQuery(cardsService.getGameData)

  function setFilter(key: string, value: string) {
    update({ [key]: value || undefined, page: undefined })
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFilter('search', String(new FormData(event.currentTarget).get('search')).trim())
  }

  return (
    <section className={`column gap-m ${styles.ship}`}>
      <AdminPageHeader title="Cards">
        <ButtonLink to="/cards/new" state={editorState} variant="primary" tone="ship" icon={<PlusIcon size={20} />}>
          New card
        </ButtonLink>
      </AdminPageHeader>
      <Panel as="section" aria-label="Catalog filters" tone="ship">
        <div className="column gap-xs">
          <form className={styles.search} onSubmit={submitSearch}>
            <Field key={search} name="search" label="Card name" type="search" defaultValue={search} />
            <Button type="submit" tone="ship">
              Search
            </Button>
          </form>
          {gameData.errorMessage && <ErrorBox message={gameData.errorMessage} onRetry={gameData.reload} />}
          <div className={styles.selects}>
            <Field as="select" label="Faction" value={factionId ?? ''} disabled={!gameData.data} onChange={(event) => setFilter('factionId', event.target.value)}>
              <option value="">All factions</option>
              {gameData.data?.factions.map(({ id, name }) => (
                <option value={id} key={id}>
                  {name}
                </option>
              ))}
            </Field>
            <Field as="select" label="Rarity" value={rarityId ?? ''} disabled={!gameData.data} onChange={(event) => setFilter('rarityId', event.target.value)}>
              <option value="">All rarities</option>
              {gameData.data?.rarities.map(({ id, name }) => (
                <option value={id} key={id}>
                  {name}
                </option>
              ))}
            </Field>
            <Field as="select" label="Status" value={active === 'true' || active === 'false' ? active : ''} onChange={(event) => setFilter('active', event.target.value)}>
              <option value="">All statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </Field>
            <Field as="select" label="Sort by" value={sort} onChange={(event) => setFilter('sort', event.target.value)}>
              {sorts.map(({ value, label }) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </Field>
          </div>
        </div>
      </Panel>
      {query.status === 'loading' && <LoadingStatus label="Loading cards…" />}
      {query.errorMessage && <ErrorBox message={query.errorMessage} onRetry={query.reload} />}
      {query.data && (
        <div className="column gap-s" aria-busy={query.refreshing}>
          <output>
            {query.data.totalItems} {query.data.totalItems === 1 ? 'card' : 'cards'} found
          </output>
          {query.data.items.length > 0 ? <CardsTable cards={query.data.items} editorState={editorState} /> : <p>No cards on this page.</p>}
          {page >= Math.max(1, query.data.totalPages) ? (
            <div>
              <Button tone="ship" onClick={() => update({ page: undefined })}>
                Go to first page
              </Button>
            </div>
          ) : (
            <Pagination page={page} totalPages={query.data.totalPages} tone="ship" onChange={(next) => update({ page: String(next) })} />
          )}
        </div>
      )}
      {factionId !== undefined && <CurrentBalance factionId={factionId} />}
    </section>
  )
}

function CardsTable({ cards, editorState }: { cards: AdminCard[]; editorState: { catalog: string } }) {
  const { user } = useCurrentUser()
  const caption = useId()
  return (
    // The table scrolls horizontally on narrow screens. Give keyboard users a way to scroll the region.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <section className={styles.tableFrame} aria-labelledby={caption} tabIndex={0}>
      <table className={styles.table}>
        <caption id={caption} className="visually-hidden">
          Card catalog results
        </caption>
        <thead>
          <tr>
            <th scope="col">Card</th>
            <th scope="col">Faction</th>
            <th scope="col">Rarity</th>
            <th scope="col">
              <abbr title="Attack">ATK</abbr>
            </th>
            <th scope="col">
              <abbr title="Defense">DEF</abbr>
            </th>
            <th scope="col">ATK share</th>
            <th scope="col">Status</th>
            <th scope="col">Updated</th>
          </tr>
        </thead>
        <tbody>
          {cards.map((card) => {
            const faction = factionKey(card.faction.name)
            return (
              <tr key={card.id}>
                <th scope="row">
                  <Link to={`/cards/${card.id}`} state={editorState} className={styles.card}>
                    <CardThumb card={card} />
                    {card.name}
                  </Link>
                </th>
                <td>
                  <span className={styles.faction}>
                    {faction && <FactionIcon faction={faction} size={16} />}
                    {card.faction.name}
                  </span>
                </td>
                <td>{card.rarity.name}</td>
                <td>{card.attack}</td>
                <td>{card.defense}</td>
                <td>{card.atkShare}%</td>
                <td>
                  <span className={styles.status} data-active={card.active}>
                    {card.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td>
                  <time dateTime={card.updatedAt}>{formatDate(card.updatedAt, user.timezone)}</time>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}

function CurrentBalance({ factionId }: { factionId: number }) {
  const load = useCallback((signal: AbortSignal) => adminCardsService.balance(factionId, signal), [factionId])
  const { data, status, errorMessage, reload } = useApiQuery(load)

  return (
    <>
      {status === 'loading' && <LoadingStatus label="Loading faction balance…" />}
      {errorMessage && <ErrorBox message={errorMessage} onRetry={reload} />}
      {data && <FactionBalancePanel balance={data} heading={`${data.faction.name} balance`} />}
    </>
  )
}
