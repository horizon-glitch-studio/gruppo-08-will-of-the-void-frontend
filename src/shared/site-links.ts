import { BookOpenTextIcon, HouseIcon, InfoIcon, LifebuoyIcon, ScrollIcon, TextAaIcon, type Icon } from '@phosphor-icons/react'

/** A link of the static site navigation. */
export interface SiteLink {
  href: string
  label: string
  /** Icon shown before the label in the side menus. */
  Icon: Icon
  /** A page inside the previous link (Glossary inside Rulebook): indented in the side menus, left out of the header bar. */
  nested?: boolean
}

/** Entry point of the backoffice app, on the same origin as Play. */
export const backofficeHref = '/admin/'

/** Shared account sign-in page for Play and the backoffice. */
export const playLoginHref = '/play/login'

/**
 * Links of the static site, in menu order. Single source for both menus:
 * the static pages get them at build time (vite.config.ts, partials "site-links" and "site-menu-links"),
 * the /play side menu imports them.
 */
export const siteLinks: readonly SiteLink[] = [
  { href: '/', label: 'Home', Icon: HouseIcon },
  { href: '/lore/', label: 'Lore', Icon: BookOpenTextIcon },
  { href: '/rulebook/', label: 'Rulebook', Icon: ScrollIcon },
  { href: '/rulebook/glossary/', label: 'Glossary', Icon: TextAaIcon, nested: true },
  { href: '/support/', label: 'Support', Icon: LifebuoyIcon },
  { href: '/about/', label: 'About', Icon: InfoIcon },
]
