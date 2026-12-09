import { useEffect, useRef, useState } from 'react'
import { apiErrorMessage } from '@/shared/api/error-message'
import { usersService, type Settings } from '@/shared/api/users'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { applyPreferences } from '@/shared/preferences'

/** How the last saves went: saved to the account, or the first error among them. */
export type SettingsSaveStatus = { saved: true } | { error: string }

/**
 * Settings of the account (GET/PATCH /users/me/settings), for the switches in Settings and the automatic defense switch in Challenges.
 * A change shows and applies to the platform at once (applyPreferences), before the API answers. Saves run one at a time, in order:
 * each answer is the whole state after that save. When the last one ends, the settings show what the server has, so a failed save
 * goes back even if later saves were queued, and status says how it went.
 */
export function useAccountSettings() {
  const query = useApiQuery(usersService.getSettings)
  const [shown, setShown] = useState<Settings>()
  const [status, setStatus] = useState<SettingsSaveStatus>()
  const current = useRef<Settings>(undefined)
  // Last state the server confirmed, and the first error since the last answer shown
  const confirmed = useRef<Settings>(undefined)
  const failure = useRef<string>(undefined)
  const queue = useRef(Promise.resolve())
  const latest = useRef(0)
  const settings = shown ?? query.data

  // The account may have changed on another device since the platform loaded the settings
  useEffect(() => {
    if (query.data) applyPreferences(query.data)
  }, [query.data])

  function show(value: Settings) {
    current.current = value
    setShown(value)
    applyPreferences(value)
  }

  function change(key: keyof Settings, value: boolean) {
    if (!settings) return
    const request = ++latest.current
    show({ ...(current.current ?? settings), [key]: value })
    setStatus(undefined)
    const loaded = query.data ?? settings
    queue.current = queue.current.then(async () => {
      try {
        confirmed.current = await usersService.updateSettings({ [key]: value })
      } catch (error) {
        failure.current ??= apiErrorMessage(error)
      }
      if (request !== latest.current) return
      show(confirmed.current ?? loaded)
      setStatus(failure.current ? { error: failure.current } : { saved: true })
      failure.current = undefined
    })
  }

  return { query, settings, status, change }
}
