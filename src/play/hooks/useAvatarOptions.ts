import { useEffect, useState } from 'react'
import { avatarsService } from '@/shared/api/avatars'

/**
 * The preset avatars, shared by every avatar on screen: from the cache when already loaded, else asked once.
 * enabled: false skips the request (a Summoner without an avatar needs no list). failed: the list could not be loaded.
 */
export function useAvatarOptions(enabled = true) {
  const [avatars, setAvatars] = useState(avatarsService.cached)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (avatars || !enabled) return
    let active = true
    avatarsService.list().then(
      (list) => active && setAvatars(list),
      () => active && setFailed(true),
    )
    return () => {
      active = false
    }
  }, [avatars, enabled])

  return { avatars, failed }
}
