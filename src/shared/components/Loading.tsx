import type { CSSProperties, ReactNode } from 'react'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { CardFrame } from './card/CardFrame'
import { Panel } from './Panel'
import { VoidOrbit } from './VoidOrbit'
import styles from './Loading.module.css'

type LoadingSize = 'inline' | 'section' | 'screen'

/** The Void orbit as a spinner, hidden from screen readers. Still when motion is reduced. */
export function VoidSpinner({ size = 'inline' }: { size?: LoadingSize }) {
  const still = usePrefersReducedMotion()

  return (
    <span className={styles.spinner} data-size={size} aria-hidden="true">
      <VoidOrbit still={still} />
    </span>
  )
}

/**
 * Spinner with a status message read by screen readers. In a section it sits on frosted glass, readable over a screen background.
 * On a whole screen the label is hidden on screen: the orbit alone matches the app startup (app-loading.html), so startup and session check read as one.
 */
export function LoadingStatus({ label, size = 'section' }: { label: string; size?: LoadingSize }) {
  return (
    <output className={size === 'section' ? `glass ${styles.status}` : styles.status} data-size={size}>
      <VoidSpinner size={size} />
      {size === 'screen' ? <span className="visually-hidden">{label}</span> : label}
    </output>
  )
}

/**
 * Shows fallback, a placeholder of the same shape, while loading. label is read by screen readers: give it to one Skeleton per screen when several wait for the same data.
 * Keep the outline in place as it fades over the newly rendered content.
 */
export function Skeleton({ loading, label, fallback, className, children }: { loading: boolean; label?: string; fallback: ReactNode; className?: string; children?: ReactNode }) {
  return (
    <div className={className ? `${styles.swap} ${className}` : styles.swap}>
      <div className={styles.fallback} data-loading={loading || undefined} aria-hidden="true">
        <div className={className ? `pulse ${className}` : 'pulse'}>{fallback}</div>
      </div>
      {loading && label && <output className="visually-hidden">{label}</output>}
      {children}
    </div>
  )
}

/**
 * One placeholder shape, sized like the element it stands for. width: any CSS length (default: the full width).
 * line: text, a pill as tall as the capitals. Use SkeletonText, which puts it in the real element (p, h2…) so it takes that line height. meter: an empty MeterBar track (meter-bar.css). control: a form field. button: a Button outline. card: a card outline (card.css). image, avatar, switch: as named.
 * label (button only): the text of the real button when it is known, invisible, so the outline gets the real width.
 */
export function SkeletonBlock({
  shape = 'line',
  width,
  label,
  className,
}: {
  shape?: 'line' | 'meter' | 'control' | 'button' | 'card' | 'avatar' | 'image' | 'switch'
  width?: string
  label?: string
  className?: string
}) {
  const style = width ? ({ '--skeleton-width': width } as CSSProperties) : undefined

  if (shape === 'button') {
    // A real button outline with an invisible label, so the height follows the button styles
    return (
      <Panel as="span" inline shape="pointed" className={`button ${styles.panel}${className ? ` ${className}` : ''}`} data-size="md" style={style}>
        <span className="button-label">
          <span className="button-text">{label ?? '\u00a0'}</span>
        </span>
      </Panel>
    )
  }

  if (shape === 'meter') {
    return <span className={className ? `meter-bar ${className}` : 'meter-bar'} />
  }

  if (shape === 'card') {
    return (
      <div className={className ? `game-card ${className}` : 'game-card'}>
        <div className="game-card-face game-card-skeleton">
          <CardFrame />
        </div>
      </div>
    )
  }

  return <span className={className ? `${styles.block} ${className}` : styles.block} data-shape={shape} style={style} />
}

/** Text that comes from the server: the real element (p, h2, dd…) with its class, a pill inside, so the line keeps its real height. */
export function SkeletonText({ as: Tag = 'p', className, width }: { as?: 'p' | 'span' | 'h2' | 'h3' | 'dd'; className?: string; width?: string }) {
  return (
    <Tag className={className}>
      <SkeletonBlock width={width} />
    </Tag>
  )
}

/** The same placeholder repeated count times, as the items of a list. className and itemClassName: the classes of the real ul and li. */
export function SkeletonList({ count, className, itemClassName, children }: { count: number; className?: string; itemClassName?: string; children: ReactNode }) {
  return (
    <ul className={className}>
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className={itemClassName}>
          {children}
        </li>
      ))}
    </ul>
  )
}

/**
 * Placeholder of a list entry as the Arena ones (opponents, friends, challenges): the Summoner, a deck field and the actions.
 * summoner: the placeholder of the Summoner with avatar, where the screen has one (default: a name and a detail line). field: the real label of the deck field, when the entry has one. actions: the real button labels, side by side when more than one.
 * panel: in its own panel, everything in a column; false for a row of a .list-rows list: no frame, the actions on the right (.entry-row).
 */
export function SkeletonEntry({ summoner, field, actions, panel = true }: { summoner?: ReactNode; field?: string; actions: string[]; panel?: boolean }) {
  const buttons = actions.map((action) => <SkeletonBlock key={action} shape="button" label={action} />)
  const name = summoner ?? (
    <div className="column gap-3xs">
      <SkeletonText as="h3" className="h4" width="10rem" />
      <SkeletonText width="12rem" />
    </div>
  )
  if (!panel)
    return (
      <div className="entry-row">
        {name}
        {field && <SkeletonField label={field} />}
        <div className="row gap-s">{buttons}</div>
      </div>
    )
  return (
    <SkeletonPanel>
      <div className="column gap-s">
        {name}
        {field && <SkeletonField label={field} />}
        {buttons.length > 1 ? <div className="row gap-s">{buttons}</div> : buttons}
      </div>
    </SkeletonPanel>
  )
}

/** Use the same chamfered frame and padding as the content it represents. */
export function SkeletonPanel({ className, children }: { className?: string; children: ReactNode }) {
  return <Panel className={className ? `${styles.panel} ${className}` : styles.panel}>{children}</Panel>
}

/** A form field whose options come from the server: the real label, a placeholder for the control. As Field (Field.tsx). */
export function SkeletonField({ label }: { label: string }) {
  return (
    <div className="column gap-2xs">
      <span>{label}</span>
      <SkeletonBlock shape="control" />
    </div>
  )
}

/** A grid of card placeholders. className: the class of the real card grid, so the columns match. */
export function SkeletonCards({ count, className }: { count: number; className: string }) {
  return (
    <SkeletonList count={count} className={className}>
      <SkeletonBlock shape="card" />
    </SkeletonList>
  )
}
