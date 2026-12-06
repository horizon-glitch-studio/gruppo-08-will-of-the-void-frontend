import { Drawer } from '@/shared/components/Drawer'
import { siteLinks } from '@/shared/site-links'

/** Id of the site menu drawer, for the button that opens it. */
export const SITE_MENU_ID = 'site-menu'

/** Left drawer with the static site links, with icons as in the account menu, the same as on the static pages (src/partials/site-header.html). They leave the game, so they are plain anchors. */
export function SiteMenu() {
  return (
    <Drawer id={SITE_MENU_ID} title="Will of the Void" heading={false} header={<div className="drawer-title" aria-hidden="true" />}>
      <nav aria-label="Site">
        <ul className="drawer-links">
          {siteLinks.map(({ href, label, Icon, nested }) => (
            <li key={href}>
              <a href={href} className="drawer-link" data-nested={nested || undefined}>
                <Icon size={24} weight="bold" aria-hidden="true" />
                <span className="drawer-link-label">{label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </Drawer>
  )
}
