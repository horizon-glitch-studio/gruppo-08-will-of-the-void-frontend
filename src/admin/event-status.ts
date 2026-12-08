import type { EventStatus } from './api/events'

/** Labels for the event-pack states in the list and detail screen. */
export const eventStatuses: Record<EventStatus, string> = {
  SCHEDULED: 'Scheduled',
  ON_SALE: 'On sale',
  ENDED: 'Ended',
  CANCELLED: 'Cancelled',
}
