import { useState } from 'react'
import type { PageResponse } from '@/shared/api/queries'
import { useApiAction } from '@/shared/hooks/useApiAction'

/**
 * "Load more" for a list: the next pages are appended to the first one (loaded with the page).
 * A row already shown is skipped: new rows at the top shift the pages, so a page can repeat the last rows of the one before.
 */
export function useMorePages<T extends { id: number }>(first: PageResponse<T> | undefined, loadPage: (page: number) => Promise<PageResponse<T>>) {
  const [pages, setPages] = useState<PageResponse<T>[]>([])
  const more = useApiAction(async (page: number) => {
    const next = await loadPage(page)
    setPages((previous) => [...previous, next])
  })
  const items: T[] = []
  const seen = new Set<number>()
  for (const item of [first, ...pages].flatMap((page) => page?.items ?? [])) {
    if (seen.has(item.id)) continue
    seen.add(item.id)
    items.push(item)
  }
  const last = pages.at(-1) ?? first
  const hasMore = last !== undefined && last.page + 1 < last.totalPages
  return { items, hasMore, loading: more.pending, errorMessage: more.errorMessage, loadMore: () => last && void more.run(last.page + 1) }
}
