import { CheckCircleIcon, CircleDashedIcon, WarningCircleIcon } from '@phosphor-icons/react'
import type { DeckStatus } from '../api/decks'

const ICONS = { VALID: CheckCircleIcon, INCOMPLETE: CircleDashedIcon, INVALID: WarningCircleIcon }

/** Icon of a deck status, always next to its label: the status never relies on color or shape alone. */
export function ShipDeckStatusIcon({ status, size = 20 }: { status: DeckStatus; size?: number }) {
  const Icon = ICONS[status] ?? WarningCircleIcon
  return <Icon size={size} weight="bold" aria-hidden="true" />
}
