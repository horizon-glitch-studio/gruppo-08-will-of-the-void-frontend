import { Button } from '@/shared/components/Button'
import type { Tone } from '@/shared/components/Panel'
import styles from './Pagination.module.css'

/** Previous and Next for a paginated list. Pages start at 0 in the API and at 1 on screen. Hidden with a single page. */
export function Pagination({ page, totalPages, tone, onChange }: { page: number; totalPages: number; tone: Tone; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null
  return (
    <nav aria-label="Pagination" className={styles.pagination}>
      <Button tone={tone} disabled={page <= 0} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span>
        Page {page + 1} of {totalPages}
      </span>
      <Button tone={tone} disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </nav>
  )
}
