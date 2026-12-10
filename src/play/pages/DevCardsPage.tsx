import { useState } from 'react'
import { cardsService, type Card } from '@/shared/api/cards'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Skeleton, SkeletonCards } from '@/shared/components/Loading'
import { CardBack } from '@/shared/components/card/CardBack'
import { CardFace } from '@/shared/components/card/CardFace'
import { CardFlip } from '@/shared/components/card/CardFlip'
import { FACTIONS, factionKey } from '@/shared/factions'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import styles from './DevCardsPage.module.css'
import print from './DevPrint.module.css'

/** Catalog order inside a faction: from the most common rarity to the rarest, then from the lowest ATK, then by name. */
const catalogOrder = (a: Card, b: Card) => a.rarity.sortOrder - b.rarity.sortOrder || a.attack - b.attack || a.name.localeCompare(b.name)
/** The whole active catalog, every page of the API, in catalog order. */
const loadCatalog = async (signal: AbortSignal) => (await cardsService.listAll(signal)).sort(catalogOrder)
/** --card-min in px, where the width slider starts. */
function cardMinPx() {
  const root = getComputedStyle(document.documentElement)
  return parseFloat(root.getPropertyValue('--card-min')) * parseFloat(root.fontSize)
}
/** sizes of the catalog cards without a chosen width: the smallest image (320w) also on 2x screens, so the printout stays light. A bit soft on those screens */
const CATALOG_SIZES = '160px'
/** Cards turned by Reveal next, in this order: Mewtant, Shockotter, Firemane, Adamantis, Oganellion. */
const packIds = [26, 74, 67, 55, 100]

/**
 * Development only (/play/dev/cards, or ?width=240 for a width in px): front, back and flip of the cards of the catalog API, at a chosen width,
 * then the catalog with one section per faction. The printout holds a cover with the card back, the title and the catalog, on A4.
 */
export function DevCardsPage() {
  const query = useApiQuery(loadCatalog)
  const catalog = query.data ?? []
  const pack = packIds.map((id) => catalog.find((card) => card.id === id)).filter((card) => card !== undefined)
  const factions = FACTIONS.map((faction) => catalog.filter((card) => factionKey(card.faction.name) === faction)).filter((cards) => cards.length > 0)
  // ?width=300 sets the starting width, to compare sizes or share a view. Without it the cards take --card-min, as in the card grids of the game
  const [width, setWidth] = useState(() => Number(new URLSearchParams(location.search).get('width')) || null)
  const [revealed, setRevealed] = useState(0)
  const grid = { '--_card': width === null ? 'var(--card-min)' : `${width}px` } as React.CSSProperties
  // null: the default sizes of CardFace and CardBack, which fit a card of about --card-min
  const sizes = width === null ? undefined : `${width}px`
  const backSizes = width === null ? undefined : `${Math.ceil(width * 0.62)}px`

  return (
    <main className={`container column gap-l ${styles.page}`}>
      <title>Cards preview – Will of the Void</title>
      <header className={styles.cover}>
        <h1>Will of the Void – Cards</h1>
        <CardBack className={`${styles.coverCard} ${print.flat}`} sizes="400px" />
      </header>
      <label className={`row gap-s ${print.hidden}`}>
        Card width: {width === null ? '--card-min' : `${width}px`}
        <input type="range" min={120} max={480} step={10} value={width ?? cardMinPx()} onChange={(event) => setWidth(Number(event.target.value))} />
      </label>
      {query.status === 'error' && (
        <div className={print.hidden}>
          <ErrorBox message={query.errorMessage} onRetry={query.reload} />
        </div>
      )}

      <section className={`column gap-s ${print.hidden}`}>
        <h2>Pack opening</h2>
        <div className="row gap-s">
          <Button variant="primary" onClick={() => setRevealed((count) => Math.min(count + 1, pack.length))}>
            Reveal next
          </Button>
          <Button onClick={() => setRevealed(0)}>Reset</Button>
        </div>
        <ul className={styles.grid} style={grid}>
          {pack.map((card, index) => (
            <li key={card.id}>
              <CardFlip revealed={index < revealed} backSizes={backSizes}>
                <CardFace card={card} sizes={sizes} loading="eager" />
              </CardFlip>
            </li>
          ))}
        </ul>
      </section>

      <section className={`column gap-s ${print.hidden}`}>
        <h2>Back</h2>
        <ul className={styles.grid} style={grid}>
          <li>
            <CardBack label="Unrevealed card" sizes={backSizes} />
          </li>
        </ul>
      </section>

      <div style={grid}>
        <Skeleton loading={query.status === 'loading'} label="Loading the catalog…" fallback={<SkeletonCards className={styles.grid} count={6} />}>
          {factions.map((cards) => (
            <section key={cards[0].faction.id} className={`column gap-s ${print.chapter} ${print.keep}`}>
              <h2 className={styles.faction}>{cards[0].faction.name}</h2>
              <ul className={styles.grid} style={grid}>
                {cards.map((card) => (
                  <li key={card.id} className={print.keep}>
                    <CardFace card={card} sizes={sizes ?? CATALOG_SIZES} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </Skeleton>
      </div>
    </main>
  )
}
