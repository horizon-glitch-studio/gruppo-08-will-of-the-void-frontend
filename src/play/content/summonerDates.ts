/** Returns an English date formatter for the Summoner's time zone, falling back to the device's zone. */
export function summonerDateFormat(timeZone: string, options: Intl.DateTimeFormatOptions = { dateStyle: 'long' }) {
  try {
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone })
  } catch {
    return new Intl.DateTimeFormat('en-US', options)
  }
}
