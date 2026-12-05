import { backendImage } from './assets'

/* Card images come in three widths (api-contract-draft/02-cards-collection-decks.md): 320, 640 and 848 px. */
const WIDTHS = [320, 640, 848] as const

/** Size of the largest file (about 2:3), for the width and height attributes: the browser reserves the space before the image loads. */
export const CARD_IMAGE_SIZE = { width: 848, height: 1264 }

/** src and srcset of a card image from its imageUrl; null when the card has no image. Add sizes where the image is used. */
export function cardImage(imageUrl: string | null) {
  return imageUrl ? backendImage(imageUrl, WIDTHS, 640) : null
}
