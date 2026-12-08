import { PlanetIcon } from '@phosphor-icons/react'
import { ButtonLink } from '@/shared/components/Button'
import { StatusScreen } from '../components/StatusScreen'
import { paths } from '../routes/paths'

/**
 * Shown for any /play path that matches no route, inside the platform layout, over the image of the Void (route meta).
 * The heading of the page is for screen readers (PageHeader): the box shows the code and the same title, in big, and the way back to the hub.
 */
export function NotFoundPage() {
  return (
    <StatusScreen code="404" title="Page not found" titleHidden>
      <p>The Void got to this page first.</p>
      <ButtonLink to={paths.hub} variant="primary" icon={<PlanetIcon size={18} weight="bold" />}>
        Back to hub
      </ButtonLink>
    </StatusScreen>
  )
}
