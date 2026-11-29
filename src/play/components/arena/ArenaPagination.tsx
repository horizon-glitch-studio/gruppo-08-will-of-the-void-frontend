import { Button } from '@/shared/components/Button'

/** Previous and next page controls for the Arena's paginated lists. */
export function ArenaPagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (page === 0 && totalPages <= 1) return null
  return (
    <nav aria-label="Pages" className="row gap-xs">
      <Button tone="arena" disabled={page === 0} onClick={() => onChange(Math.min(page - 1, Math.max(0, totalPages - 1)))}>
        Previous
      </Button>
      {page < totalPages && (
        <span>
          Page {page + 1} of {totalPages}
        </span>
      )}
      <Button tone="arena" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </nav>
  )
}
