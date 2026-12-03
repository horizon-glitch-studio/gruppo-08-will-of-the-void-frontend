import type { CSSProperties } from 'react'

/** Props of {@link MeterBar}. */
interface MeterBarProps {
  value: number
  max: number
  className?: string
}

/**
 * A value as a bar, filled from 0 to max. Decorative and hidden from screen readers: write the value as text next to it.
 * Styles: src/styles/components/meter-bar.css (global, so the static pages can use the same markup).
 */
export function MeterBar({ value, max, className }: MeterBarProps) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
  return <span className={className ? `meter-bar ${className}` : 'meter-bar'} style={{ '--meter-value': `${percent}%` } as CSSProperties} aria-hidden="true" />
}
