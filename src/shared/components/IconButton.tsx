import type { ButtonHTMLAttributes, ReactNode } from 'react'

/** Props of {@link IconButton}. */
interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'> {
  /** What the button does, read by screen readers. Required: the visible content is only an icon. */
  label: string
  /** The icon, and anything drawn over it (a badge). Hidden from screen readers: the label says what the button does. */
  children: ReactNode
}

/**
 * Borderless icon button (top bar menus, replay controls), on the global .icon-button class (src/styles/components/button.css).
 * Size from the icon; a parent can set a minimum size for touch.
 */
export function IconButton({ label, children, className, type = 'button', ...props }: IconButtonProps) {
  return (
    <button type={type} className={className ? `icon-button ${className}` : 'icon-button'} {...props}>
      <span className="icon-button-mark" aria-hidden="true">
        {children}
      </span>
      <span className="visually-hidden">{label}</span>
    </button>
  )
}
