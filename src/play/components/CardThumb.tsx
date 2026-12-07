import { CARD_IMAGE_SIZE, cardImage } from '@/shared/api/card-images'
import type { Card } from '@/shared/api/cards'
import styles from './CardThumb.module.css'

/**
 * Crop of the card art: small and square for rows of cards, or another size given by className. Decorative: the name is always written next to it.
 * sizes: the width it is shown at, so the browser picks the right file (default: the small square, --thumb-size).
 */
export function CardThumb({ card, className, sizes = '3rem' }: { card: Card; className?: string; sizes?: string }) {
  const image = cardImage(card.imageUrl)
  return (
    <span className={className ? `${styles.thumb} ${className}` : styles.thumb}>
      {image && <img src={image.src} srcSet={image.srcSet} sizes={sizes} {...CARD_IMAGE_SIZE} alt="" loading="lazy" decoding="async" />}
    </span>
  )
}
