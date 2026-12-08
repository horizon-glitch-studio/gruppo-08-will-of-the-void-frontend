import type { ReactNode } from 'react'
import styles from './StatusScreen.module.css'

/** Props of {@link StatusScreen}. */
interface StatusScreenProps {
  /** Big code above the title, decorative: "404". */
  code?: string
  title: string
  /** The page heading is already there for screen readers (PageHeader): the title in the box is then decorative. Otherwise it is the h1. */
  titleHidden?: boolean
  /** The text and the one action. */
  children: ReactNode
}

/** Screen that has only a message (page not found, connection lost): a glass box in the middle of the free height and width, with the title in big. */
export function StatusScreen({ code, title, titleHidden = false, children }: StatusScreenProps) {
  const Title = titleHidden ? 'p' : 'h1'
  return (
    <div className={`fill-height ${styles.page}`}>
      <div className={`glass glass-box ${styles.box}`}>
        {code && (
          <p className={styles.code} aria-hidden="true">
            {code}
          </p>
        )}
        <Title className={styles.title} aria-hidden={titleHidden || undefined}>
          {title}
        </Title>
        {children}
      </div>
    </div>
  )
}
