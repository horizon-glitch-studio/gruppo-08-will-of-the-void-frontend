const relative = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' })

/** Time until a date, in words: "in 3 days" from 48 hours, "in 30 hours", "in 20 minutes". */
export function timeUntil(value: string, now: number) {
  const minutes = Math.max(0, Math.round((new Date(value).getTime() - now) / 60000))
  if (minutes >= 48 * 60) return relative.format(Math.floor(minutes / (24 * 60)), 'day')
  if (minutes >= 60) return relative.format(Math.floor(minutes / 60), 'hour')
  return relative.format(Math.max(1, minutes), 'minute')
}
