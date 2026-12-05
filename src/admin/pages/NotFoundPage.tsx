import { Link } from 'react-router'
import { AdminPageHeader } from '../components/AdminPageHeader'

/** Shown when an administrator opens an unknown backoffice route. */
export function NotFoundPage() {
  return (
    <section className="column">
      <AdminPageHeader title="Page not found" />
      <p>
        <Link to="/">Back to overview</Link>
      </p>
    </section>
  )
}
