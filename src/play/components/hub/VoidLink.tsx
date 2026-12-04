import { SwordIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { VoidOrbit } from '@/shared/components/VoidOrbit'
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion'
import { paths } from '../../routes/paths'
import styles from './VoidLink.module.css'

/** The Void at the center of the Hub links to the Arena. */
export function VoidLink() {
  const still = usePrefersReducedMotion()

  return (
    <VoidOrbit still={still} className={styles.scene}>
      <Link to={paths.arena} className={styles.void}>
        <SwordIcon size={28} weight="bold" aria-hidden="true" />
        <span className={styles.text}>Arena</span>
      </Link>
    </VoidOrbit>
  )
}
