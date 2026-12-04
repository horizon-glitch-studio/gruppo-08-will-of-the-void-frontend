// oxlint-disable react/only-export-components -- this markup is rendered to HTML by Vite
import { renderToStaticMarkup } from 'react-dom/server'
import { VoidOrbit } from '@/shared/components/VoidOrbit'

export function renderAppOrbit() {
  return renderToStaticMarkup(<VoidOrbit />, { identifierPrefix: 'startup-' })
}
