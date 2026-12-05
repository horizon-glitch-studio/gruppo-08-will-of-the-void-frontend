import { useMemo, useState } from 'react'

interface PasswordFieldNames {
  password: string
  confirmation: string
}

/**
 * Checks on submit that the confirmation field repeats the new password, before anything is sent: the backend has no confirmation field.
 * Returns the field errors to show, the backend ones or the mismatch on the confirmation field, and matches() for the submit handler.
 */
export function usePasswordConfirmation(apiFieldErrors: Record<string, string>, { password, confirmation }: PasswordFieldNames) {
  // A new object at each failed check, so useFormErrorFocus moves the focus to the field again even when the error is already shown
  const [mismatch, setMismatch] = useState<object | null>(null)
  const fieldErrors = useMemo(() => (mismatch ? { [confirmation]: "The passwords don't match." } : apiFieldErrors), [mismatch, apiFieldErrors, confirmation])

  /** True when both fields hold the same password. Otherwise shows the mismatch: the form must not be sent. */
  function matches(data: FormData) {
    const same = data.get(password) === data.get(confirmation)
    setMismatch(same ? null : {})
    return same
  }

  return { fieldErrors, matches }
}
