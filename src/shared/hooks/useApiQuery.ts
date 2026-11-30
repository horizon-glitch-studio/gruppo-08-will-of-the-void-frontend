import { useCallback, useEffect, useState } from 'react'
import { apiErrorMessage } from '@/shared/api/error-message'

/**
 * success keeps its data during a reload (refreshing) and after a failed one (error and errorMessage set):
 * the page shows the last data with an ErrorBox instead of losing it.
 */
type QueryState<T> =
  | { status: 'loading'; data: undefined; refreshing: false; error: undefined; errorMessage: undefined }
  | { status: 'success'; data: T; refreshing: boolean; error: unknown; errorMessage: string | undefined }
  | { status: 'error'; data: undefined; refreshing: false; error: unknown; errorMessage: string }

const LOADING = { status: 'loading', data: undefined, refreshing: false, error: undefined, errorMessage: undefined } as const

/**
 * Loads API data for a stable load function and cancels stale requests.
 * A new load function (another id, page or filter) starts again from loading. reload() with the same function keeps the last data
 * with refreshing: true until the answer; if that answer is an error, the data stays and errorMessage is set.
 */
export function useApiQuery<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ load: typeof load; attempt: number; state: QueryState<T> }>()
  const reload = useCallback(() => setAttempt((value) => value + 1), [])

  useEffect(() => {
    const controller = new AbortController()

    async function query() {
      try {
        const data = await load(controller.signal)
        if (controller.signal.aborted) return
        setResult({ load, attempt, state: { status: 'success', data, refreshing: false, error: undefined, errorMessage: undefined } })
      } catch (error) {
        if (controller.signal.aborted) return
        const errorMessage = apiErrorMessage(error)
        setResult((previous) => {
          const kept = previous?.load === load && previous.state.status === 'success' ? previous.state : undefined
          const state: QueryState<T> = kept ? { ...kept, refreshing: false, error, errorMessage } : { status: 'error', data: undefined, refreshing: false, error, errorMessage }
          return { load, attempt, state }
        })
      }
    }

    void query()
    return () => controller.abort()
  }, [load, attempt])

  let state: QueryState<T> = LOADING
  if (result?.load === load) {
    if (result.attempt === attempt) state = result.state
    else if (result.state.status === 'success') state = { ...result.state, refreshing: true, error: undefined, errorMessage: undefined }
  }

  return { ...state, reload }
}
