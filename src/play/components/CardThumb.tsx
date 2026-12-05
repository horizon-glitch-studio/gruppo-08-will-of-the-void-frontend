import { cardImage } from '@/shared/api/card-images'
import type { Card } from '@/shared/api/cards'
import styles from './CardThumb.module.css'

/** Crop of the card art: small and square for rows of cards, or another size given by className. Decorative: the name is always written next to it. */
export function CardThumb({ card, className }: { card: Card; className?: string }) {
  const image = cardImage(card.imageUrl)
  return <span className={className ? `${styles.thumb} ${className}` : styles.thumb}>{image && <img src={image.src} srcSet={image.srcSet} sizes="3rem" alt="" loading="lazy" decoding="async" />}</span>
}
