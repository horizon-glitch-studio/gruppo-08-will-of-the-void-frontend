import type { ReactNode } from 'react'
import styles from './AdminPageHeader.module.css'

/** Page heading and actions for a backoffice screen. */
export function AdminPageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className={styles.header}>
      <title>{`${title} – Will of the Void Backoffice`}</title>
      <h1 className={styles.title}>{title}</h1>
      {children}
    </header>
  )
}
