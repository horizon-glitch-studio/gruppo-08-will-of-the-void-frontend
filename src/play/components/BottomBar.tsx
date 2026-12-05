import type { ReactNode } from 'react'
import styles from './BottomBar.module.css'

/** Props of {@link BottomBar}. */
interface BottomBarProps {
  /** Area color of the top border. */
  tone: 'shop' | 'ship' | 'arena'
  /** Added to the bar class, for example to hide it on wide screens. */
  className?: string
  children: ReactNode
}

/**
 * Bar at the bottom of the screen for the actions of a screen without bottom navigation (hideNav in routes/meta.ts): deck editor, new trade, replay.
 * Sticky: put it last in the page, so it stays in view while the page scrolls and ends with it. On a short page it still sits at the bottom of the screen.
 * Its content is a wrapping row.
 */
export function BottomBar({ tone, className, children }: BottomBarProps) {
  return (
    <div className={className ? `${styles.bar} ${className}` : styles.bar} data-tone={tone}>
      {children}
    </div>
  )
}
