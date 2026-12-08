import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
import type { Tone } from '@/shared/components/Panel'
import { RoundButton } from '@/shared/components/RoundButton'
import styles from './Pagination.module.css'

/**
 * Previous and next page for a paginated list, as round arrows (the same as the home card ring) around the page number, on a frosted glass pill.
 * Pages start at 0 in the API and at 1 on screen. Hidden with a single page. tone: the border color of the arrows.
 */
export function Pagination({ page, totalPages, tone, onChange }: { page: number; totalPages: number; tone: Tone; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null
  return (
    <nav aria-label="Pagination" className={`glass ${styles.pagination}`} data-tone={tone}>
      <RoundButton label="Previous page" disabled={page <= 0} onClick={() => onChange(page - 1)}>
        <CaretLeftIcon size={24} weight="bold" />
      </RoundButton>
      <span>
        Page {page + 1} of {totalPages}
      </span>
      <RoundButton label="Next page" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>
        <CaretRightIcon size={24} weight="bold" />
      </RoundButton>
    </nav>
  )
}
