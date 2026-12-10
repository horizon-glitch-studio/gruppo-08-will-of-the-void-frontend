/**
 * Lighthouse CI puppeteerScript: runs before each audited URL, in the browser Lighthouse then uses.
 * Sets the cookie choice (banner hidden) and, for pages behind login, the session of the test account (WOTV_REPORT_SESSION, set by lighthouse.mjs).
 * The session is written only when missing: the app keeps the refreshed tokens in localStorage, and Lighthouse does not reset storage (disableStorageReset).
 * The HTTP cache is cleared, so every page loads cold as in a normal Lighthouse run.
 * @param {import('puppeteer-core').Browser} browser
 * @param {{ url: string }} context
 */
module.exports = async (browser, { url }) => {
  const { origin, pathname } = new URL(url)
  const member = (pathname.startsWith('/play') && !/^\/play\/(login|register|forgot-password|reset-password|verify-email)/.test(pathname)) || pathname.startsWith('/admin')
  const page = await browser.newPage()
  await page.goto(`${origin}/favicon.ico`)
  await page.evaluate(
    (session, consent) => {
      localStorage.setItem('wotv.cookieConsent', consent)
      if (session && !localStorage.getItem('wotv.session')) localStorage.setItem('wotv.session', session)
      if (!session) localStorage.removeItem('wotv.session')
    },
    member ? process.env.WOTV_REPORT_SESSION : null,
    JSON.stringify({ analytics: false, date: new Date().toISOString() }),
  )
  const cdp = await page.createCDPSession()
  await cdp.send('Network.clearBrowserCache')
  await page.close()
}
