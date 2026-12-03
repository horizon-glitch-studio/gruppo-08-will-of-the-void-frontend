import type { ButtonHTMLAttributes, ReactNode } from 'react'

/** Props of {@link RoundButton}. */
interface RoundButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'> {
  /** What the button does, read by screen readers. Required: the visible content is only an icon or a short mark. */
  label: string
  /** Icon or short mark ("?", "2×"). Hidden from screen readers: the label says what the button does. */
  children: ReactNode
}

/**
 * Round icon button, on the global .round-button class (src/styles/components/button.css), which the static pages also use.
 * Colors from the parent through --round-color, --round-fill and --round-hover-fill (see button.css).
 */
export function RoundButton({ label, children, className, type = 'button', ...props }: RoundButtonProps) {
  return (
    <button type={type} className={className ? `round-button ${className}` : 'round-button'} {...props}>
      <span className="round-button-mark" aria-hidden="true">
        {children}
      </span>
      <span className="visually-hidden">{label}</span>
    </button>
  )
}
