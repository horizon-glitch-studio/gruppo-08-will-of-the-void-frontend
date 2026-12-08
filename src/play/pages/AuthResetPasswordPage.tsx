import { CheckCircleIcon } from '@phosphor-icons/react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { authService } from '@/shared/api/auth'
import { Button, ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useFormErrorFocus } from '@/shared/hooks/useFormErrorFocus'
import { usePasswordConfirmation } from '@/shared/hooks/usePasswordConfirmation'
import { AuthScreen } from '../components/AuthScreen'
import styles from '../components/AuthScreen.module.css'
import { paths } from '../routes/paths'

/** Opens the password reset link and updates the password through the auth service. */
export function AuthResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() ?? ''

  return <ResetPasswordScreen key={token} token={token} />
}

function ResetPasswordScreen({ token }: { token: string }) {
  const { run, pending, errorCode, errorMessage, fieldErrors: apiFieldErrors, success } = useApiAction(authService.resetPassword)
  const { fieldErrors, matches } = usePasswordConfirmation(apiFieldErrors, { password: 'newPassword', confirmation: 'newPasswordConfirmation' })
  const invalidToken = errorCode === 'ACTION_TOKEN_INVALID'
  const { formRef, feedbackRef } = useFormErrorFocus({ pending, errorMessage, fieldErrors, focusFeedback: success || invalidToken })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (!matches(data)) return
    void run(token, String(data.get('newPassword')))
  }

  return (
    <AuthScreen title="Reset your password" backToLogin={!success}>
      {success ? (
        <>
          <output ref={feedbackRef} tabIndex={-1} className={styles.success}>
            <CheckCircleIcon size={20} weight="bold" aria-hidden="true" />
            Your password is updated.
          </output>
          <p className={`glass ${styles.message}`}>You can now log in with your new password.</p>
          <ButtonLink className={styles.submit} to={paths.login}>
            Return to log in
          </ButtonLink>
        </>
      ) : !token || invalidToken ? (
        <>
          <ErrorBox message={errorMessage ?? 'This reset link is incomplete. Request a new one to continue.'} />
          <ButtonLink ref={feedbackRef} className={styles.submit} to={paths.forgotPassword}>
            Request a new link
          </ButtonLink>
        </>
      ) : (
        <form ref={formRef} className="column gap-s" onSubmit={submit}>
          <Field name="newPassword" label="New password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required hint="8 to 72 characters." error={fieldErrors.newPassword} />
          <Field name="newPasswordConfirmation" label="Confirm new password" type="password" autoComplete="new-password" maxLength={72} required error={fieldErrors.newPasswordConfirmation} />
          {errorMessage && <ErrorBox message={errorMessage} />}
          <Button className={styles.submit} variant="primary" type="submit" disabled={pending} pending={pending}>
            {pending ? 'Saving…' : 'Save new password'}
          </Button>
        </form>
      )}
    </AuthScreen>
  )
}
