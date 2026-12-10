import { useState } from 'react'
import symbol from '@/assets/brand/symbol-color-512w.webp'
import { cardsService, type Card } from '@/shared/api/cards'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { FactionIcon } from '@/shared/components/FactionIcon'
import { Skeleton, SkeletonBlock, SkeletonList } from '@/shared/components/Loading'
import { Panel } from '@/shared/components/Panel'
import { CardBack } from '@/shared/components/card/CardBack'
import { CardFace } from '@/shared/components/card/CardFace'
import { FACTIONS, factionKey } from '@/shared/factions'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import styles from './DevBrandPage.module.css'
import print from './DevPrint.module.css'

/** Main color tokens by group, as [suffix of --color-, name]. */
const PALETTE = [
  {
    title: 'Brand',
    colors: [
      ['bg', 'Background'],
      ['surface', 'Surface'],
      ['surface-raised', 'Raised surface'],
      ['border', 'Border'],
      ['text', 'Text'],
      ['text-muted', 'Muted text'],
      ['link', 'Link'],
      ['accent', 'Accent'],
      ['accent-end', 'Accent end'],
      ['shop', 'Shop'],
      ['arena', 'Arena'],
      ['ship', 'Ship'],
    ],
  },
  {
    title: 'Factions',
    colors: [
      ['lava', 'Lava'],
      ['electro', 'Electro'],
      ['radio', 'Radio'],
      ['ice', 'Ice'],
      ['metal', 'Metal'],
      ['matte', 'Matte'],
      ['gem', 'Gem'],
      ['noble-gas', 'Noble Gas'],
    ],
  },
  {
    title: 'Feedback',
    colors: [
      ['danger', 'Danger'],
      ['success', 'Success'],
    ],
  },
  {
    title: 'Battle outcomes',
    colors: [
      ['victory', 'Victory'],
      ['defeat', 'Defeat'],
      ['draw', 'Draw'],
    ],
  },
]

const FONTS = [
  { token: '--font-display', use: 'h1 and h2, in capitals' },
  { token: '--font-sans', use: 'Body text, h3 and h4, controls' },
]

/** Type scale: heading classes from base.css, then the fixed text sizes. */
const HEADINGS = [
  ['h1', 'Heading 1'],
  ['h2', 'Heading 2'],
  ['h3', 'Heading 3'],
  ['h4', 'Heading 4'],
]
const TEXT_SIZES = [
  ['--text-lg', 'Large'],
  ['--text-base', 'Base'],
  ['--text-sm', 'Small'],
  ['--text-xs', 'Extra small'],
]

/** Card shown in Components: Oganellion. */
const CARD_ID = 100

/** The active catalog: faction names, rarities and their points, and the sample card. */
const loadCatalog = (signal: AbortSignal) => cardsService.listAll(signal)

/** Value of a color token as the browser computes it, as hex. */
function tokenHex(token: string) {
  const probe = document.createElement('span')
  probe.style.color = `var(${token})`
  document.body.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  const context = document.createElement('canvas').getContext('2d')
  if (!context) return color
  // The canvas writes an opaque color back as #rrggbb
  context.fillStyle = color
  return context.fillStyle
}

/** First family of a font token, without quotes. */
function fontName(token: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(token).split(',')[0].replaceAll("'", '').trim()
}

/** One rarity of the catalog, with the points (ATK + DEF) of its cards. */
function rarities(catalog: Card[]) {
  const byId = new Map(catalog.map((card) => [card.rarity.id, { ...card.rarity, points: card.attack + card.defense }]))
  return [...byId.values()].sort((a, b) => a.sortOrder - b.sortOrder)
}

/** A color token: square sample, name and hex value. */
function Swatch({ token, name }: { token: string; name: string }) {
  const [hex] = useState(() => tokenHex(token))
  return (
    <li className={`${styles.swatch} ${print.keep}`}>
      <span className={styles.chip} style={{ background: `var(${token})` }} />
      <span className={styles.name}>{name}</span>
      <span className={styles.label}>{hex}</span>
    </li>
  )
}

/** Development only (/play/dev/brand): logo, typography, palette, factions, rarities and components, printable on A4 with the palette on a page of its own. */
export function DevBrandPage() {
  const query = useApiQuery(loadCatalog)
  const catalog = query.data ?? []
  const loading = query.status === 'loading'
  const card = catalog.find(({ id }) => id === CARD_ID)
  const factionName = (faction: string) => catalog.find((item) => factionKey(item.faction.name) === faction)?.faction.name
  const steps = rarities(catalog)

  return (
    <main className={`container column gap-xl ${styles.page}`}>
      <title>Brand book – Will of the Void</title>
      <h1>Will of the Void – Brand</h1>
      {query.status === 'error' && (
        <div className={print.hidden}>
          <ErrorBox message={query.errorMessage} onRetry={query.reload} />
        </div>
      )}

      <section className={`column gap-m ${print.keep}`}>
        <h2>Logo</h2>
        <ul className={styles.tiles}>
          <li className={styles.tile}>
            <img className={styles.symbol} src={symbol} alt="Will of the Void symbol" />
            <p className={styles.label}>Symbol</p>
          </li>
          <li className={styles.tile}>
            <span className="logo-glow" aria-hidden="true">
              <span className="logo logo-stacked" />
            </span>
            <p className={styles.label}>Stacked wordmark</p>
          </li>
          <li className={styles.tile}>
            <span className="logo-glow" aria-hidden="true">
              <span className={`logo ${styles.wordmark}`} />
            </span>
            <p className={styles.label}>Horizontal wordmark</p>
          </li>
        </ul>
      </section>

      <hr />

      <section className={`column gap-m ${print.keep}`}>
        <h2>Typography</h2>
        <ul className={styles.tiles}>
          {FONTS.map(({ token, use }) => (
            <li key={token} className={styles.font}>
              <p className={styles.fontSample} style={{ fontFamily: `var(${token})` }}>
                {fontName(token)}
              </p>
              <p className={styles.label}>{use}</p>
            </li>
          ))}
        </ul>
        <ul className={styles.scale}>
          {HEADINGS.map(([level, name]) => (
            <li key={level}>
              <span className={styles.name}>{name}</span>
              <p className={level}>Will of the Void</p>
            </li>
          ))}
          {TEXT_SIZES.map(([token, name]) => (
            <li key={token}>
              <span className={styles.name}>{name}</span>
              <p style={{ fontSize: `var(${token})` }}>Will of the Void</p>
            </li>
          ))}
        </ul>
      </section>

      <hr className={print.hidden} />

      <section className={`column gap-m ${styles.palette}`}>
        <h2>Palette</h2>
        {PALETTE.map(({ title, colors }) => (
          <div key={title} className={`column gap-s ${print.keep}`}>
            <h3>{title}</h3>
            <ul className={styles.swatches}>
              {colors.map(([token, name]) => (
                <Swatch key={token} token={`--color-${token}`} name={name} />
              ))}
            </ul>
          </div>
        ))}
      </section>

      <hr className={print.hidden} />

      <section className={`column gap-m ${print.keep}`}>
        <h2>Factions and rarities</h2>
        <Skeleton
          loading={loading}
          label="Loading the factions…"
          fallback={
            <SkeletonList count={FACTIONS.length} className={styles.tiles} itemClassName={styles.tile}>
              <SkeletonBlock shape="avatar" />
              <SkeletonBlock width="6rem" />
            </SkeletonList>
          }
        >
          {!loading && (
            <ul className={styles.tiles}>
              {FACTIONS.map((faction) => (
                <li key={faction} className={styles.tile}>
                  <FactionIcon faction={faction} size={40} />
                  <p className={styles.label}>{factionName(faction)}</p>
                </li>
              ))}
            </ul>
          )}
        </Skeleton>
        <Skeleton
          loading={loading}
          label="Loading the rarities…"
          fallback={
            <SkeletonList count={6} className={styles.tiles} itemClassName={styles.tile}>
              <SkeletonBlock width="8rem" />
            </SkeletonList>
          }
        >
          {!loading && (
            <ul className={styles.tiles}>
              {steps.map((rarity) => (
                <li key={rarity.id} className={`game-card-meta ${styles.rarity}`}>
                  <p className={styles.name}>{rarity.points} points</p>
                  <p className="game-card-rarity">
                    <span>{rarity.name}</span>
                    <span className="game-card-pips" aria-hidden="true">
                      {steps.map((step) => (
                        <span key={step.id} className="game-card-pip" data-on={step.sortOrder <= rarity.sortOrder || undefined} />
                      ))}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Skeleton>
      </section>

      <hr />

      <section className={`column gap-m ${print.keep}`}>
        <h2>Components</h2>
        <div className="row gap-m">
          <Button variant="primary">Primary</Button>
          <Button>Secondary</Button>
        </div>
        <div className={styles.tiles}>
          <Panel className={styles.box}>
            <p>Chamfered panel</p>
          </Panel>
          <div className={`glass glass-box ${styles.box}`}>
            <p>Glass box</p>
          </div>
        </div>
        <ul className={styles.cards}>
          <li>
            <Skeleton loading={loading} label="Loading the card…" fallback={<SkeletonBlock shape="card" />}>
              {card && <CardFace card={card} sizes="16rem" loading="eager" />}
            </Skeleton>
          </li>
          <li>
            <CardBack label="Card back" sizes="10rem" className={print.flat} />
          </li>
        </ul>
      </section>
    </main>
  )
}
