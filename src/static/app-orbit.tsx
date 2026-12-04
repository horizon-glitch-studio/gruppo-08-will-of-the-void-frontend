// oxlint-disable react/only-export-components -- this markup is rendered to HTML by Vite
import { renderToStaticMarkup } from 'react-dom/server'
import { VoidOrbit } from '@/shared/components/VoidOrbit'

/** Markup of the Void orbit shown before the app loads, inserted into app-loading.html at build time (vite.config.ts). */
export function renderAppOrbit() {
  return renderToStaticMarkup(<VoidOrbit />, { identifierPrefix: 'startup-' })
}
