import type { CSSProperties, ReactNode } from 'react'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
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
 * Spinner with a status message read by screen readers.
 * On a whole screen the label is hidden on screen: the orbit alone matches the app startup (app-loading.html), so startup and session check read as one.
 */
export function LoadingStatus({ label, size = 'section' }: { label: string; size?: LoadingSize }) {
  return (
    <output className={styles.status} data-size={size}>
      <VoidSpinner size={size} />
      {size === 'screen' ? <span className="visually-hidden">{label}</span> : label}
    </output>
  )
}

/** Keep the outline in place as it fades over the newly rendered content. */
export function Skeleton({ loading, label, fallback, className, children }: { loading: boolean; label: string; fallback: ReactNode; className?: string; children?: ReactNode }) {
  return (
    <div className={className ? `${styles.swap} ${className}` : styles.swap}>
      <div className={styles.fallback} data-loading={loading || undefined} aria-hidden="true">
        {fallback}
      </div>
      {loading && <output className="visually-hidden">{label}</output>}
      {children}
    </div>
  )
}

export function SkeletonBlock({
  shape = 'line',
  width,
  className,
}: {
  shape?: 'line' | 'heading' | 'control' | 'button' | 'card' | 'avatar' | 'image' | 'switch'
  width?: string
  className?: string
}) {
  return <span className={className ? `${styles.block} ${className}` : styles.block} data-shape={shape} style={width ? ({ '--skeleton-width': width } as CSSProperties) : undefined} />
}

/** Use the same chamfered frame and padding as the content it represents. */
export function SkeletonPanel({ className, children }: { className?: string; children: ReactNode }) {
  return <Panel className={className ? `${styles.panel} ${className}` : styles.panel}>{children}</Panel>
}

export function SkeletonCards({ count, className }: { count: number; className: string }) {
  return (
    <ul className={className}>
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <SkeletonBlock shape="card" />
        </li>
      ))}
    </ul>
  )
}
