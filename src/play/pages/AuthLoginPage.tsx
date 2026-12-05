import { useSearchParams } from 'react-router'
import { useLogin } from '@/shared/hooks/useLogin'
import { PlayerLoginForm } from '../components/PlayerLoginForm'
import { paths } from '../routes/paths'

/** Log in screen. */
export function AuthLoginPage() {
  const [params] = useSearchParams()
  const { login, pending, errorMessage, fieldErrors } = useLogin({ firstLoginTo: paths.story(1) })
  const roleMessage = params.get('adminRequired') === '1' ? 'An administrator account is required for the backoffice.' : undefined

  return <PlayerLoginForm login={login} pending={pending} errorMessage={errorMessage ?? roleMessage} fieldErrors={fieldErrors} />
}
