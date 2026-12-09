import { useSearchParams } from 'react-router'

/** Reads a whole number from the URL. Returns undefined when it is missing or not valid. */
export function toInt(value: string | null) {
  if (value === null || value === '') return undefined
  const number = Number(value)
  return Number.isInteger(number) && number >= 0 ? number : undefined
}

/**
 * URL parameters of a screen that keeps its view in the URL (tab, filters, page).
 * update() changes some of them and keeps the others: a value of undefined removes the parameter.
 * It replaces the history entry instead of adding one, and the page keeps its scroll position.
 */
export function useUrlParams({ flushSync = false }: { flushSync?: boolean } = {}) {
  const [params, setParams] = useSearchParams()

  function update(changes: Record<string, string | undefined>) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        for (const [key, value] of Object.entries(changes)) {
          if (value === undefined) next.delete(key)
          else next.set(key, value)
        }
        return next
      },
      { replace: true, flushSync, preventScrollReset: true },
    )
  }

  return [params, update] as const
}
