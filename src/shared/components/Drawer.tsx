import { XIcon } from '@phosphor-icons/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { useLocation } from 'react-router'

/** Props of {@link Drawer}. */
interface DrawerProps {
  /** Id of the drawer. Open it with a button that has popoverTarget set to this id. */
  id: string
  title: string
  side?: 'left' | 'right'
  /** Shown at the top in place of the title, next to the close button (the deck editor puts Save there). The title stays for screen readers. */
  header?: ReactNode
  /** false: no heading, the title names the drawer through aria-label (the site menu, which comes before the h1 of the page). */
  heading?: boolean
  /** Added to the drawer class, for example a width. */
  className?: string
  /** Called when the drawer opens or closes, for content that loads only while it is open. */
  onToggle?: (open: boolean) => void
  children: ReactNode
}

/**
 * Side panel opened by a button with `popoverTarget={id}`.
 * Styles in src/styles/components/drawer.css, shared with the static pages.
 * Closes with its close button, Esc, a click outside, or when the route changes.
 * While open it is modal: the rest of the page is inert (no focus, no screen reader) and does not scroll (drawer.css).
 */
export function Drawer({ id, title, side = 'left', header, heading = true, className, onToggle, children }: DrawerProps) {
  const ref = useRef<HTMLElement>(null)
  // The latest callback, read by the toggle listener added once
  const toggled = useRef(onToggle)
  useEffect(() => {
    toggled.current = onToggle
  })
  const { pathname } = useLocation()
  const shownPath = useRef(pathname)
  const titleId = `${id}-title`

  // A link inside the drawer changes the route without reloading the page: close the drawer
  useEffect(() => {
    if (shownPath.current === pathname) return
    shownPath.current = pathname
    if (ref.current?.matches(':popover-open')) ref.current.hidePopover()
  }, [pathname])

  // A popover lets focus leave it: while open, everything outside the drawer (the siblings of the drawer and of each ancestor) is inert
  useEffect(() => {
    const drawer = ref.current
    if (!drawer) return
    let made: HTMLElement[] = []
    const release = () => {
      for (const element of made) element.inert = false
      made = []
    }
    function onDrawerToggle(event: ToggleEvent) {
      release()
      toggled.current?.(event.newState === 'open')
      if (event.newState !== 'open') return
      for (let node: HTMLElement | null = drawer; node?.parentElement && node !== document.body; node = node.parentElement) {
        for (const sibling of node.parentElement.children) {
          if (sibling !== node && sibling instanceof HTMLElement && !sibling.inert) {
            sibling.inert = true
            made.push(sibling)
          }
        }
      }
    }
    drawer.addEventListener('toggle', onDrawerToggle)
    return () => {
      drawer.removeEventListener('toggle', onDrawerToggle)
      release()
    }
  }, [])

  return (
    <section
      ref={ref}
      id={id}
      popover="auto"
      aria-labelledby={heading ? titleId : undefined}
      aria-label={heading ? undefined : title}
      className={className ? `drawer ${className}` : 'drawer'}
      data-side={side}
    >
      <div className="drawer-header">
        {heading && (
          <h2 id={titleId} className={header ? 'visually-hidden' : 'drawer-title'}>
            {title}
          </h2>
        )}
        {header}
        <button type="button" popoverTarget={id} popoverTargetAction="hide" className="drawer-close" aria-label="Close">
          <XIcon size={24} weight="bold" aria-hidden="true" />
        </button>
      </div>
      {children}
    </section>
  )
}
