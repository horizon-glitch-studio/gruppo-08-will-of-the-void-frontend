import { useLocation, useNavigate } from 'react-router'
import { authService } from '@/shared/api/auth'
import { rememberLoginBonuses } from '../loginBonuses'
import { takeNewAccount } from '../newAccount'
import { useApiAction } from './useApiAction'

interface LoginOptions {
  /** Route for the first login of an account registered on this device. */
  firstLoginTo?: string
}

/** Signs in and opens the destination for the account and entry point. */
export function useLogin({ firstLoginTo }: LoginOptions = {}) {
  const { state, search } = useLocation()
  const navigate = useNavigate()

  const {
    run: login,
    pending,
    errorMessage,
    fieldErrors,
  } = useApiAction(async (identifier: string, password: string) => {
    const result = await authService.login(identifier, password)
    rememberLoginBonuses(result)

    const returnTo: unknown = state?.returnTo
    const target = typeof returnTo === 'string' && /^\/(?![/\\])/.test(returnTo) ? returnTo : '/'
    const destination = firstLoginTo && takeNewAccount(result.player.username) ? firstLoginTo : target
    const backofficeReturnTo = new URLSearchParams(search).get('backoffice')
    await navigate(destination, { replace: true, state: { afterLogin: true, backofficeReturnTo } })
  })

  return { login, pending, errorMessage, fieldErrors }
}
