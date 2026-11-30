import { cardImage } from '@/shared/api/card-images'
import type { Card } from '@/shared/api/cards'
import styles from './CardThumb.module.css'

/** Small square crop of the card art, for rows of cards. Decorative: the name is always written next to it. */
export function CardThumb({ card }: { card: Card }) {
  const image = cardImage(card.imageUrl)
  return <span className={styles.thumb}>{image && <img src={image.src} srcSet={image.srcSet} sizes="3rem" alt="" loading="lazy" decoding="async" />}</span>
}
