import { useEffect, useState } from 'react'
import { usersService } from '@/shared/api/users'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'

// Avatar key of each Summoner looked up in this session, by lowercase username: one request per Summoner, shared by every screen
const lookups = new Map<string, Promise<string | null>>()

/** Avatar key of a Summoner from the public profile, asked once per session. A failed lookup gives null (the initial) and is asked again next time. */
function lookUpAvatar(username: string) {
  const key = username.toLowerCase()
  let lookup = lookups.get(key)
  if (!lookup) {
    lookup = usersService.getPublic(username).then(
      (profile) => profile.avatar,
      () => {
        lookups.delete(key)
        return null
      },
    )
    lookups.set(key, lookup)
  }
  return lookup
}

/**
 * Avatar key of a Summoner: known, when the data carries it (null included), is used as it is. Left out (the Summoner of a new trade, which comes with no profile), it comes from the public profile.
 * Yours comes from the current player, so it follows a change at once. undefined while the public profile loads.
 */
export function useSummonerAvatar(username: string, known?: string | null) {
  const { user } = useCurrentUser()
  const you = username.toLowerCase() === user.username.toLowerCase()
  const given = you ? user.avatar : known
  const [found, setFound] = useState<{ username: string; avatar: string | null }>()

  useEffect(() => {
    if (given !== undefined) return
    let active = true
    void lookUpAvatar(username).then((avatar) => active && setFound({ username, avatar }))
    return () => {
      active = false
    }
  }, [username, given])

  if (given !== undefined) return given
  return found?.username === username ? found.avatar : undefined
}
