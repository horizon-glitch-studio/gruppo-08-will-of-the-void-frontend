import { CardsIcon } from '@phosphor-icons/react'
import { ButtonLink } from '@/shared/components/Button'
import { Panel } from '@/shared/components/Panel'
import { AdminPageHeader } from '../components/AdminPageHeader'

/** Entry point to the Play backoffice. */
export function DashboardPage() {
  return (
    <section className="column gap-m">
      <AdminPageHeader title="Play backoffice" />
      <Panel as="section">
        <div className="column gap-s">
          <h2 className="h3">Card catalog</h2>
          <div>
            <ButtonLink to="/cards" icon={<CardsIcon size={20} />}>
              Open catalog
            </ButtonLink>
          </div>
        </div>
      </Panel>
    </section>
  )
}
