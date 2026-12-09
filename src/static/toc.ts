/**
 * Contents of a long page: a details box with links to the sections of the page.
 * Without JavaScript it stays open and no link is marked.
 */

// Exactly the screens without the wide layout of site.css (min-width: 64rem)
const narrow = window.matchMedia('not all and (min-width: 64rem)')

/**
 * Contents: closed by default on small screens, closed again after jumping to a section.
 * The link of the section on screen gets aria-current: the last section whose heading has reached its scroll margin, under the sticky header.
 */
export function setupToc() {
  const toc = document.querySelector<HTMLElement>('.toc')
  const details = toc?.querySelector('details')
  if (!toc || !details) return
  if (narrow.matches) details.open = false
  details.addEventListener('click', (event) => {
    if (narrow.matches && event.target instanceof HTMLAnchorElement) details.open = false
  })

  const links = Array.from(toc.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'))
  const headings = links.map((link) => document.getElementById(link.hash.slice(1)))
  let frame = 0
  function update() {
    frame = 0
    let current = -1
    headings.forEach((heading, index) => {
      // A heading reached by a contents link stops exactly at its scroll margin: a little room for rounding.
      // A heading not displayed (a glossary group hidden by the search) has no box and is never current.
      if (heading?.getClientRects().length && heading.getBoundingClientRect().top <= parseFloat(getComputedStyle(heading).scrollMarginBlockStart) + 2) current = index
    })
    links.forEach((link, index) => (index === current ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current')))
  }
  window.addEventListener(
    'scroll',
    () => {
      if (!frame) frame = requestAnimationFrame(update)
    },
    { passive: true },
  )
  update()
}
