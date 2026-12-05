import { CheckCircleIcon } from '@phosphor-icons/react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { authService } from '@/shared/api/auth'
import { Button, ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useFormErrorFocus } from '@/shared/hooks/useFormErrorFocus'
import { AuthScreen } from '../components/AuthScreen'
import styles from '../components/AuthScreen.module.css'
import { paths } from '../routes/paths'

/**
 * Opens the verification link from the email. The token is single use, so it is sent only when the player confirms:
 * an email scanner that opens the link does not use it up.
 */
export function AuthVerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() ?? ''

  return <VerifyEmailScreen key={token} token={token} />
}

function VerifyEmailScreen({ token }: { token: string }) {
  const { run, pending, errorCode, errorMessage, fieldErrors, success } = useApiAction(authService.verifyEmail)
  const invalidToken = errorCode === 'ACTION_TOKEN_INVALID'
  const { formRef, feedbackRef } = useFormErrorFocus({ pending, errorMessage, fieldErrors, focusFeedback: success || invalidToken })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void run(token)
  }

  return (
    <AuthScreen title="Verify your email" backToLogin={!success}>
      {success ? (
        <>
          <output ref={feedbackRef} tabIndex={-1} className={styles.success}>
            <CheckCircleIcon size={20} weight="bold" aria-hidden="true" />
            Your email is verified.
          </output>
          <ul className={`glass column gap-2xs ${styles.message}`}>
            <li>Your verification bonus is in your Shards.</li>
            <li>You can now trade cards with other Summoners who have verified their email.</li>
            <li>Joined with an invite code? Your friend gets their invite bonus once you have battled a few different Summoners.</li>
          </ul>
          <ButtonLink className={styles.submit} variant="primary" to={paths.hub}>
            Play
          </ButtonLink>
        </>
      ) : !token || invalidToken ? (
        <>
          <ErrorBox message={errorMessage ?? 'This verification link is incomplete. Request a new one to continue.'} />
          <ButtonLink ref={feedbackRef} className={styles.submit} to={paths.profile}>
            Request a new link
          </ButtonLink>
        </>
      ) : (
        <form ref={formRef} className="column gap-s" onSubmit={submit}>
          <p className={`glass ${styles.message}`}>Confirm that this email address is yours to finish setting up your account.</p>
          {errorMessage && <ErrorBox message={errorMessage} />}
          <Button className={styles.submit} variant="primary" type="submit" disabled={pending} pending={pending}>
            {pending ? 'Verifying…' : 'Verify my email'}
          </Button>
        </form>
      )}
    </AuthScreen>
  )
}
