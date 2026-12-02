import { useId, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Badge } from '@/shared/components/Badge'
import { Panel, type Tone } from '@/shared/components/Panel'
import { Starfield } from './Starfield'
import styles from './AreaMenu.module.css'

/** Illustration of a destination: the square crop of the image pipeline, at every width. */
export interface AreaImage {
  src: string
  srcSet: string
}

/** One destination of an area menu. */
export interface AreaItem {
  to: string
  title: string
  description: string
  icon: ReactNode
  /** Required by the featured and the normal size, left out on the small one. */
  image?: AreaImage
  /**
   * featured: the main destination, bigger. On a wide screen it takes the left column and the others stack beside it:
   * use it with at least one other card.
   * small: one line with icon and title, without illustration. Small cards come after the others.
   */
  size?: 'featured' | 'small'
  /** Things waiting for the player, for example trades to answer. */
  badge?: { count: number; label: string }
  /** Extra line under the description, for example an active shield. */
  note?: string
}

interface AreaMenuProps {
  /** Color of the area: every card of the menu has it. */
  tone: Tone
  items: AreaItem[]
  /** Content above the cards, for example the deck chosen for a battle. */
  children?: ReactNode
}

/**
 * Landing page of a game area (Shop, Ship, Arena) or of a group of screens (Fight): one card per destination, on the starry sky of the hub.
 * The bottom navigation leads here, and each destination links back here.
 */
export function AreaMenu({ tone, items, children }: AreaMenuProps) {
  const featured = items.some((item) => item.size === 'featured')
  const rows = wideRows(items, featured)

  return (
    // The sky stays outside the menu: the menu is a size container, which would confine a fixed background to its own box
    <>
      <Starfield />
      <div className={styles.menu}>
        {children}
        <ul className={styles.list} data-featured={featured || undefined} style={{ '--_rows': rows } as CSSProperties}>
          {items.map((item) => (
            <li key={item.to} className={item.size ? styles[item.size] : undefined}>
              <AreaCard item={item} tone={tone} />
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

/** Cards per row on a wide screen without a featured card (AreaMenu.module.css). */
const WIDE_COLUMNS = 3

/**
 * Grid rows of the wide layout: a row with illustrations shares the free height (1fr, at least its content), a row of small cards keeps its own height.
 * With a featured card: one row per card beside it. Without: the cards with an illustration fill rows of WIDE_COLUMNS, then one row per small card.
 */
function wideRows(items: AreaItem[], featured: boolean) {
  const shared = 'minmax(auto, 1fr)'
  if (featured)
    return items
      .filter((item) => item.size !== 'featured')
      .map((item) => (item.size === 'small' ? 'auto' : shared))
      .join(' ')
  const illustrated = items.filter((item) => item.size !== 'small').length
  const small = items.length - illustrated
  return [...Array<string>(Math.ceil(illustrated / WIDE_COLUMNS)).fill(shared), ...Array<string>(small).fill('auto')].join(' ')
}

/** Width shown, for the browser to pick the file: on narrow screens every illustration is 7rem beside the text, on wide ones the featured card takes 4/7 of the row. */
const featuredSizes = '(min-width: 48rem) 57vw, 8rem'
const sizes = '(min-width: 64rem) 22rem, (min-width: 48rem) 33vw, 8rem'

/**
 * The whole card is one link. Its name is the title and the badge, the description is read after it.
 * The title is an h2 under the h1 of the page: every destination has the same rank, and the same style.
 * Block wrappers (no Panel inline): a link inside a list item may hold a heading and paragraphs.
 * Each card has its own ids, so a page can show the same destination twice.
 */
function AreaCard({ item, tone }: { item: AreaItem; tone: Tone }) {
  const id = useId()
  const small = item.size === 'small'

  return (
    <Panel
      as={Link}
      to={item.to}
      tone={tone}
      className={small ? styles.smallCard : styles.card}
      aria-labelledby={`${id}-title ${id}-badge`}
      aria-describedby={item.note ? `${id}-text ${id}-note` : `${id}-text`}
    >
      {item.image && !small && (
        <span className={styles.media}>
          <span className={styles.zoom}>
            <img src={item.image.src} srcSet={item.image.srcSet} sizes={item.size === 'featured' ? featuredSizes : sizes} width={1024} height={1024} alt="" className={styles.image} />
          </span>
        </span>
      )}
      <div className={styles.text}>
        <div className={styles.heading}>
          <span className={styles.icon} aria-hidden="true">
            {item.icon}
          </span>
          <h2 id={`${id}-title`} className={styles.title}>
            {item.title}
          </h2>
          <span id={`${id}-badge`}>{item.badge && <Badge count={item.badge.count} label={item.badge.label} />}</span>
        </div>
        <p id={`${id}-text`} className={styles.description}>
          {item.description}
        </p>
        {item.note && (
          <p id={`${id}-note`} className={styles.note}>
            {item.note}
          </p>
        )}
      </div>
    </Panel>
  )
}
