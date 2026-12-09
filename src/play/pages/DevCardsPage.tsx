import { useState } from 'react'
import { cardsService } from '@/shared/api/cards'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Skeleton, SkeletonCards } from '@/shared/components/Loading'
import { CardBack } from '@/shared/components/card/CardBack'
import { CardFace } from '@/shared/components/card/CardFace'
import { CardFlip } from '@/shared/components/card/CardFlip'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import styles from './DevCardsPage.module.css'

/** The whole active catalog, every page of the API, by id. */
const loadCatalog = async (signal: AbortSignal) => (await cardsService.listAll(signal)).sort((a, b) => a.id - b.id)
/** Cards turned by Reveal next, in this order: Mewtant, Shockotter, Firemane, Adamantis, Oganellion. */
const packIds = [26, 74, 67, 55, 100]

/** Development only (/play/dev/cards?width=240): front, back and flip of the cards of the catalog API, at a chosen width. */
export function DevCardsPage() {
  const query = useApiQuery(loadCatalog)
  const catalog = query.data ?? []
  const pack = packIds.map((id) => catalog.find((card) => card.id === id)).filter((card) => card !== undefined)
  // ?width=300 sets the starting width, to compare sizes or share a view
  const [width, setWidth] = useState(() => Number(new URLSearchParams(location.search).get('width')) || 240)
  const [revealed, setRevealed] = useState(0)
  const grid = { '--_card': `${width}px` } as React.CSSProperties
  const backSizes = `${Math.ceil(width * 0.62)}px`

  return (
    <main className={`container column gap-l ${styles.page}`}>
      <title>Cards preview – Will of the Void</title>
      <h1>Cards preview</h1>
      <label className="row gap-s">
        Card width: {width}px
        <input type="range" min={120} max={480} step={10} value={width} onChange={(event) => setWidth(Number(event.target.value))} />
      </label>
      {query.status === 'error' && <ErrorBox message={query.errorMessage} onRetry={query.reload} />}

      <section className="column gap-s">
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
                <CardFace card={card} sizes={`${width}px`} loading="eager" />
              </CardFlip>
            </li>
          ))}
        </ul>
      </section>

      <section className="column gap-s">
        <h2>Back</h2>
        <ul className={styles.grid} style={grid}>
          <li>
            <CardBack label="Unrevealed card" sizes={backSizes} />
          </li>
        </ul>
      </section>

      <section className="column gap-s">
        <h2>All cards</h2>
        <div style={grid}>
          <Skeleton loading={query.status === 'loading'} label="Loading the catalog…" fallback={<SkeletonCards className={styles.grid} count={6} />}>
            <ul className={styles.grid} style={grid}>
              {catalog.map((card) => (
                <li key={card.id}>
                  <CardFace card={card} sizes={`${width}px`} />
                </li>
              ))}
            </ul>
          </Skeleton>
        </div>
      </section>
    </main>
  )
}
