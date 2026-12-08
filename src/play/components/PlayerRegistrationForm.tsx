import { CheckCircleIcon } from '@phosphor-icons/react'
import { useEffect, useRef, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import type { Registration } from '@/shared/api/auth'
import { Button, ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { TimeZoneOptions } from '@/shared/components/TimeZoneOptions'
import { useFormErrorFocus } from '@/shared/hooks/useFormErrorFocus'
import { usePasswordConfirmation } from '@/shared/hooks/usePasswordConfirmation'
import { deviceTimeZone } from '@/shared/timeZones'
import { paths } from '../routes/paths'
import { AuthScreen } from './AuthScreen'
import screenStyles from './AuthScreen.module.css'

interface PlayerRegistrationFormProps {
  register: (fields: Registration) => Promise<void>
  pending: boolean
  errorMessage?: string
  fieldErrors: Record<string, string>
  success: boolean
}

/** Renders the player registration form and its success confirmation. */
export function PlayerRegistrationForm({ register, pending, errorMessage, fieldErrors: apiFieldErrors, success }: PlayerRegistrationFormProps) {
  const { fieldErrors, matches } = usePasswordConfirmation(apiFieldErrors, { password: 'password', confirmation: 'passwordConfirmation' })
  const { formRef, feedbackRef } = useFormErrorFocus({ pending, errorMessage, fieldErrors, focusFeedback: success })
  const [searchParams] = useSearchParams()
  const inviteInput = useRef<HTMLInputElement>(null)
  const enteringInvite = searchParams.has('invite')

  useEffect(() => {
    if (enteringInvite) inviteInput.current?.focus()
  }, [enteringInvite])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (!matches(data)) return
    const inviteCode = String(data.get('inviteCode')).trim()

    void register({
      username: String(data.get('username')).trim(),
      email: String(data.get('email')).trim(),
      password: String(data.get('password')),
      timezone: String(data.get('timezone')),
      ...(inviteCode && { inviteCode }),
    })
  }

  return (
    <AuthScreen title="Create account" backToLogin={!success}>
      {success ? (
        <>
          <output ref={feedbackRef} tabIndex={-1} className={screenStyles.success}>
            <CheckCircleIcon size={20} weight="bold" aria-hidden="true" />
            Your account is created.
          </output>
          {/* The welcome of the Void, then what to do next */}
          <div className={`glass column gap-2xs ${screenStyles.message}`}>
            <p>Welcome aboard, Summoner. You are my guest now.</p>
            <p>Check your inbox for the verification email. You can log in now.</p>
          </div>
          <ButtonLink className={screenStyles.submit} to={paths.login}>
            Return to log in
          </ButtonLink>
        </>
      ) : (
        <form ref={formRef} className="column gap-s" onSubmit={submit}>
          <Field
            name="username"
            label="Summoner name"
            placeholder="Choose your name"
            autoComplete="username"
            autoCapitalize="none"
            minLength={3}
            maxLength={20}
            pattern="[A-Za-z0-9_]+"
            required
            hint="3 to 20 characters: letters, numbers and _."
            error={fieldErrors.username}
          />
          <Field name="email" label="Email" placeholder="name@example.com" type="email" autoComplete="email" maxLength={255} required error={fieldErrors.email} />
          <Field
            name="password"
            label="Password"
            placeholder="Create a password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
            hint="8 to 72 characters."
            error={fieldErrors.password}
          />
          <Field
            name="passwordConfirmation"
            label="Confirm password"
            placeholder="Enter the password again"
            type="password"
            autoComplete="new-password"
            maxLength={72}
            required
            error={fieldErrors.passwordConfirmation}
          />
          <Field as="select" name="timezone" label="Time zone" defaultValue={deviceTimeZone} error={fieldErrors.timezone}>
            <TimeZoneOptions />
          </Field>
          <Field name="inviteCode" label="Invite code · optional" placeholder="Enter the code" ref={inviteInput} error={fieldErrors.inviteCode} />
          <p>
            <small>
              By creating an account you accept the <a href="/terms/">Terms</a> and <a href="/privacy/">Privacy Policy</a>.
            </small>
          </p>
          {errorMessage && <ErrorBox message={errorMessage} />}
          <Button className={screenStyles.submit} variant="primary" type="submit" disabled={pending} pending={pending}>
            {pending ? 'Creating account…' : 'Create account'}
          </Button>
        </form>
      )}
    </AuthScreen>
  )
}
