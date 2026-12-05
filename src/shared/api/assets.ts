/*
 * Images served by the backend (cards, avatars): <imageUrl>-<width>w.webp, one file per width. They are public and need no token.
 * Host: VITE_ASSETS_BASE_URL, or else VITE_API_BASE_URL without /api/v1 (the backend serves them from its root).
 */

function assetsBaseUrl() {
  const assets = import.meta.env.VITE_ASSETS_BASE_URL?.trim()
  const base = assets || import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/api\/v1\/?$/, '')
  return (base ?? '').replace(/\/+$/, '')
}

/** src (the file of width fallback) and srcset (every width) of a backend image from its imageUrl. Add sizes where the image is used. */
export function backendImage(imageUrl: string, widths: readonly number[], fallback: number) {
  const url = (width: number) => `${assetsBaseUrl()}${imageUrl}-${width}w.webp`
  return { src: url(fallback), srcSet: widths.map((width) => `${url(width)} ${width}w`).join(', ') }
}
