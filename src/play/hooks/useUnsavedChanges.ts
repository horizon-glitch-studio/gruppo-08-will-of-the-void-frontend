import { useEffect, useRef } from 'react'
import { useBlocker } from 'react-router'

/**
 * Guards a form with unsaved changes. Leaving for another page inside the app is blocked until the user confirms
 * (show {@link UnsavedChangesModal} with the returned blocker). Closing or reloading the tab gets the browser's own warning.
 * Call markSaved() after a successful save, before navigating away.
 */
export function useUnsavedChanges(dirty: boolean) {
  const saved = useRef(false)
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !saved.current && currentLocation.pathname !== nextLocation.pathname)

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  return {
    blocker,
    markSaved: () => {
      saved.current = true
    },
  }
}
