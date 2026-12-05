import { Link } from 'react-router'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { paths } from '../routes/paths'

/** ErrorBox for a platform action. An unverified email links to the Profile, where the verification link can be sent again. */
export function ApiErrorBox({ code, message }: { code?: string; message: string }) {
  return (
    <ErrorBox
      message={
        code === 'EMAIL_NOT_VERIFIED' ? (
          <>
            <Link to={paths.profile}>Verify your email</Link> to continue.
          </>
        ) : (
          message
        )
      }
    />
  )
}
