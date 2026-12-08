import { ArrowClockwiseIcon } from '@phosphor-icons/react'
import { Button } from '@/shared/components/Button'
import { ScreenBackground } from '../components/ScreenBackground'
import { StatusScreen } from '../components/StatusScreen'
import styles from './ConnectionLostPage.module.css'

/** Props of {@link ConnectionLostPage}. */
interface ConnectionLostPageProps {
  /** The error from apiErrorMessage. */
  message: string
  onRetry: () => void
}

/**
 * Shown by RequireAuth when the session cannot be checked (server down, no connection), instead of the whole platform.
 * Without the platform layout: the image of the Void, the message in the middle of the screen and the way to try again.
 */
export function ConnectionLostPage({ message, onRetry }: ConnectionLostPageProps) {
  return (
    <>
      <ScreenBackground name="void" />
      <main className={`container column ${styles.main}`}>
        <StatusScreen title="Connection lost">
          <p>{message}</p>
          <Button variant="primary" icon={<ArrowClockwiseIcon size={18} weight="bold" />} onClick={onRetry}>
            Try again
          </Button>
        </StatusScreen>
      </main>
    </>
  )
}
