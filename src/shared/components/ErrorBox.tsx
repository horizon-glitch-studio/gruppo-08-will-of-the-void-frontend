import type { ReactNode } from 'react'
import styles from './ErrorBox.module.css'

interface ErrorBoxProps {
  /** Text for the user, from apiErrorMessage, or that text with a link in it. */
  message: ReactNode
  /** Shows a "Try again" button when given. */
  onRetry?: () => void
}

/** Error message of a request in the danger color, with an optional retry button. On frosted glass, readable over a screen background; plain inside a glass box or a panel. */
export function ErrorBox({ message, onRetry }: ErrorBoxProps) {
  return (
    <div className={`glass ${styles.box}`}>
      <p role="alert" className={styles.message}>
        {message}
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}
