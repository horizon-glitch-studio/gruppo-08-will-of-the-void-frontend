import type { FormEvent } from 'react'
import { useFormErrorFocus } from '../hooks/useFormErrorFocus'
import { Button } from './Button'
import { ErrorBox } from './ErrorBox'
import { Field } from './Field'

interface LoginFormProps {
  login: (identifier: string, password: string) => Promise<void>
  pending: boolean
  errorMessage?: string
  fieldErrors: Record<string, string>
  roleDenied: boolean
}

/** Displays the sign-in form and its validation feedback. */
export function LoginForm({ login, pending, errorMessage, fieldErrors, roleDenied }: LoginFormProps) {
  const roleError = roleDenied ? 'An administrator account is required.' : undefined
  const { formRef } = useFormErrorFocus({ pending, errorMessage: errorMessage ?? roleError, fieldErrors })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    void login(String(data.get('identifier')).trim(), String(data.get('password')))
  }

  return (
    <form ref={formRef} className="column gap-s" onSubmit={submit}>
      <Field name="identifier" label="Username or email" autoComplete="username" autoCapitalize="none" required error={fieldErrors.identifier} />
      <Field name="password" label="Password" type="password" autoComplete="current-password" required error={fieldErrors.password} />
      {errorMessage && <ErrorBox message={errorMessage} />}
      {roleError && <ErrorBox message={roleError} />}
      <div>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? 'Logging in…' : 'Log in'}
        </Button>
      </div>
    </form>
  )
}
