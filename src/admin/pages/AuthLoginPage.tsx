import { LoginForm } from '@/shared/components/LoginForm'
import { Panel } from '@/shared/components/Panel'
import { useLogin } from '@/shared/hooks/useLogin'
import styles from '../components/AdminLayout.module.css'
import { AdminPageHeader } from '../components/AdminPageHeader'

/** Administrator login screen. */
export function AuthLoginPage() {
  const login = useLogin('ADMIN')

  return (
    <Panel as="section" className={styles.loginPanel}>
      <div className="column gap-m">
        <AdminPageHeader title="Admin log in" />
        <LoginForm {...login} />
        <a href="/play/">Go to Play</a>
      </div>
    </Panel>
  )
}
