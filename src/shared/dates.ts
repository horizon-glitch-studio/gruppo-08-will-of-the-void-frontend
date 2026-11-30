/** Formats a date in en-US with the Summoner's time zone. An invalid time zone falls back to the browser's. */
function format(value: string, options: Intl.DateTimeFormatOptions, timeZone?: string) {
  const date = new Date(value)
  try {
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone }).format(date)
  } catch {
    return new Intl.DateTimeFormat('en-US', options).format(date)
  }
}

/** Date only, for example "Nov 29, 2026". */
export function formatDate(value: string, timeZone?: string) {
  return format(value, { dateStyle: 'medium' }, timeZone)
}

/** Date and time without seconds, for example "Nov 29, 2026, 9:00 AM". */
export function formatDateTime(value: string, timeZone?: string) {
  return format(value, { dateStyle: 'medium', timeStyle: 'short' }, timeZone)
}
