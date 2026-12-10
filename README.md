# Will of the Void – Frontend

Frontend of **Will of the Void**, a digital collectible card game developed for the Laboratorio Integrato (group 08).

Hybrid architecture: static public pages (HTML, CSS, TypeScript) for SEO and performance, and two React single-page apps, the game (`/play`) and the back office (`/admin`). Vite builds all of them as one multi-page project. Cards are rendered as HTML/CSS components from data served by the API.

Stack: Node.js 22, Vite 8, React 19, React Router 8, TypeScript 7. Details in [docs/dependencies.md](docs/dependencies.md).

## Getting started

Requirements: Node.js 22 (see `.nvmrc`), npm.

```
npm install
cp .env.example .env
npm run dev            # development server on http://localhost:5173
```

| Script                       | What it does                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------ |
| `npm run dev`                | Development server with hot reload                                             |
| `npm run build`              | Type-check and production build in `dist/`                                     |
| `npm run preview`            | Serves `dist/` locally                                                         |
| `npm run lint`               | oxlint                                                                         |
| `npm run typecheck`          | TypeScript check, no output                                                    |
| `npm run format`             | Prettier, writes the changes                                                   |
| `npm run format:check`       | Prettier, only checks                                                          |
| `npm run images`             | Lore and area images: WebP crops and widths ([docs/images.md](docs/images.md)) |
| `npm run favicons`           | `favicon.ico` and `apple-touch-icon.png` in `public/` from the colored logo    |
| `npm run og-image`           | Link preview image `public/og-image.jpg`                                       |
| `npm run cards-json`         | Home page card data `src/static/cards.json` from the API catalog               |
| `npm run report:screenshots` | Full-page screenshots of every page, desktop and mobile, in `docs/reports/`    |
| `npm run report:lighthouse`  | Lighthouse reports of every page, mobile and desktop, in `docs/reports/`       |
| `npm run report`             | Both reports, one after the other                                              |

Environment variables (`.env.example`):

| Variable                                   | Description                                                                              |
| ------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`                        | Backend API base URL, `/api/v1` included, no trailing slash                              |
| `VITE_GTM_ID`                              | Google Tag Manager container (`GTM-XXXXXXX`). Empty: GTM is not loaded                   |
| `VITE_SITE_URL`                            | Published site address, no trailing slash (canonical links, link previews, sitemap)      |
| `VITE_ASSETS_BASE_URL`                     | Host of the card images, no trailing slash. Empty: `VITE_API_BASE_URL` without `/api/v1` |
| `WOTV_TEST_USERNAME`, `WOTV_TEST_PASSWORD` | Test account of the reports (`npm run report`), used only by `scripts/reports`           |
| `WOTV_REPORT_URL`, `WOTV_API_URL`          | Site and API the reports run on. Empty: the production site and its backend              |
| `CHROME_PATH`                              | Google Chrome executable for the reports. Empty: the macOS path                          |

The backend builds the links in verification and password-reset emails from its `APP_FRONTEND_URL`, which must end with `/play` (for example `http://localhost:5173/play`).

## Project structure

```
.devcontainer/    Codespaces: forwards the Vite and backend ports
.github/          CI workflow and pull request template
.vscode/          recommended editor extensions
about/, cookies/, lore/, privacy/, rulebook/, support/, terms/
                  static pages, one index.html each
admin/            entry page of the back office
docs/             project documentation
play/             entry page of the game
public/           files served as they are: favicons, link preview image, _redirects
scripts/          image, favicon and card data generators; reports/: screenshots and Lighthouse reports
src/
  admin/          back office app (React)
  assets/         brand files and generated images
  partials/       HTML pieces shared by the static pages
  play/           game app (React)
  shared/         API client, components and hooks used by both apps
  static/         scripts, styles and card data of the static pages
  styles/         tokens, reset, utilities and shared component styles
404.html          page for unknown addresses
index.html        home page
vite.config.ts    multi-page build, partials, SEO tags, sitemap
wrangler.jsonc    Cloudflare Workers configuration
```

## Architecture

**Static public pages.** Home, lore, rulebook, support, about and the legal pages are built as static HTML, mainly for SEO: search engines and link previews get the full content without running JavaScript, and the pages load fast with little script.

- No server-side rendering framework such as Next.js: the indexed pages have no dynamic content worth rendering on the server, so it would add complexity the requirements do not need.
- The build never calls the backend: the home page cards come from a copy of the catalog (`src/static/cards.json`).

**React apps for the game and the back office.** `/play` and `/admin` need no indexing. Their content comes from the API and is made of the same pieces repeated across many screens, so they fit single-page apps with shared components: consistent and written once. Every screen still has its own URL.

**Layered CSS.** Styles build up from the tokens (colors, spacing, type, durations) through reset, base and shared components to CSS Modules for each component. Static pages and apps share the same layers, so nothing is written twice.

**Cards in HTML and CSS.** A card is a component, not a finished image: the art is the only image, everything else is drawn from the API data.

- One source of truth: name, stats and description live only in the backend database. A balance change, a restyle or a translation needs no new images.
- Accessible: the text is real text, read by screen readers and resized with the browser text setting. Cards follow the Show text labels, Reduce transparency and high contrast settings.
- Light: the art is WebP in several widths, the frame and text cost almost nothing.
- Adaptable: the same component scales from the replay piles to the card page with container queries, and each screen can leave parts out, such as the description.

## Deployment

The site runs on Cloudflare Workers with static assets, at [willofthevoid.horizonglitchstudio.workers.dev](https://willofthevoid.horizonglitchstudio.workers.dev). Every push to `main` triggers a Cloudflare build (`npm run build`) and deploy (`npx wrangler deploy`).

- `wrangler.jsonc`: serves `dist/` and answers unknown paths with the custom `404.html`.
- `public/_redirects`: rewrites `/play/*` and `/admin/*` to their `index.html`, so direct links and reloads open the app.
- `VITE_API_BASE_URL` is set as a build variable in the Cloudflare dashboard, because Vite reads it at build time.
- The home page cards come from `src/static/cards.json` at build time (`npm run cards-json -- <API base URL>`), so the build never needs the backend.

## Accessibility

Target: [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA. Test results are in the [reports](docs/reports/).

- Keyboard: visible focus on every control, a Skip to content link, drawers and modals that keep the focus inside and close with Escape.
- Screen readers: native buttons, links, dialogs and form labels; live regions for loading and changing content; decorative images hidden.
- Reflow and text size: layouts checked down to 320 px wide ([1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)); text sizes in rem, so they follow the browser text size ([1.4.4 Resize Text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)).
- Motion: animations follow the system Reduce motion preference, and the game has its own Reduce motion setting.
- Transparency: the system preference and the Reduce transparency setting make glass backgrounds solid.
- Color: the Show text labels setting writes factions, rarities and advantages in words, not only with colors and icons ([1.4.1 Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)).
- High contrast: in forced colors mode (Windows contrast themes) cards and switches use the system colors.

## Supported browsers

| Browser                              | Minimum version |
| ------------------------------------ | --------------- |
| Chrome and Edge, desktop and Android | 114             |
| Firefox, desktop and Android         | 128             |
| Safari, macOS                        | 17              |
| Safari, iOS and iPadOS               | 17              |

These versions cover about 93% of global browser use, counting Chromium browsers such as Samsung Internet 23+ and Opera 100+ (estimate from [Can I use](https://caniuse.com/usage-table) data, December 2026).

The minimum is set by the newest features the site needs to work. Older browsers miss menus, layouts or card art.

| Feature                                                                               | Chrome, Edge | Firefox | Safari |
| ------------------------------------------------------------------------------------- | ------------ | ------- | ------ |
| [Popover API][popover-api]                                                            | 114          | 125     | 17     |
| [`@property`][property]                                                               | 85           | 128     | 16.4   |
| [`:has()`][has]                                                                       | 105          | 121     | 15.4   |
| [`color-mix()`][color-mix] in [`oklch`][oklch]                                        | 111          | 113     | 16.2   |
| [Container queries][container-queries] and [`cqi` units][cqi-units]                   | 105          | 110     | 16     |
| [Media query range syntax][media-query-range-syntax]                                  | 104          | 102     | 16.4   |
| [`svh` and `dvh` units][svh-and-dvh-units]                                            | 108          | 101     | 15.4   |
| [`inert`][inert]                                                                      | 102          | 112     | 15.5   |
| [`<dialog>` and `showModal()`][dialog-and-showmodal]                                  | 37 (Edge 79) | 98      | 15.4   |
| [`clip-path`][clip-path] with `polygon()`, [`drop-shadow()`][drop-shadow]             | 23, 18       | 54, 35  | 7, 6   |
| JavaScript syntax, [Vite build target][vite-build-target] `baseline-widely-available` | 111          | 114     | 16.4   |

On iOS and iPadOS 17 to 18.2, a menu or drawer does not close when you tap outside it: it closes with its Close button. From 18.3 it works as on desktop.

These features improve the site where supported. Without them it still works:

| Feature                                                                           | Without it                                                                                 | Chrome, Edge | Firefox | Safari |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------ | ------- | ------ |
| [`@starting-style`][starting-style], [`transition-behavior`][transition-behavior] | Drawers, modals and bars appear without their entry animation                              | 117          | 129     | 17.5   |
| [Subgrid][subgrid]                                                                | Profile labels lose their alignment with the values                                        | 117          | 71      | 16     |
| `text-wrap: balance`                                                              | Headings wrap with uneven lines                                                            | 114          | 121     | 17.5   |
| [Scroll-driven animations][scroll-driven-animations]                              | Home page animations tied to scrolling do not play                                         | 115          | 159     | 26     |
| `prefers-reduced-transparency`                                                    | The system setting is not read. In the game, the Reduce transparency setting does the same | 118          | –       | –      |

Versions: first stable release with the feature, from [MDN browser compatibility data](https://github.com/mdn/browser-compat-data). Popover is [Baseline 2025](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/popover).

[popover-api]: https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/popover
[property]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@property
[has]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:has
[color-mix]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/color-mix
[oklch]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklch
[container-queries]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@container
[cqi-units]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length
[media-query-range-syntax]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media
[svh-and-dvh-units]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length
[inert]: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inert
[dialog-and-showmodal]: https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal
[clip-path]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/clip-path
[drop-shadow]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/filter-function/drop-shadow
[vite-build-target]: https://vite.dev/config/build-options#build-target
[starting-style]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@starting-style
[transition-behavior]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/transition-behavior
[subgrid]: https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Subgrid
[scroll-driven-animations]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/animation-timeline

## Conventions

- **Branches**: `type/short-description` from `main`, for example `feat/deck-editor`, `fix/login-error`.
- **Commits**: [Conventional Commits](https://www.conventionalcommits.org/), for example `feat(play): add deck editor`.
- **Pull requests**: one approval from another team member, CI green, conversations resolved. Merge commits only (no squash), so the history keeps who wrote what. The PR template lists the checks.
- **CI** (GitHub Actions, on every PR and push to `main`): format, lint, typecheck, build.
- **Code style**: Prettier and oxlint, configured in the repository. With the recommended VS Code extensions, files are formatted on save. Every exported function and component has a JSDoc comment.

## Documentation

- [Dependencies](docs/dependencies.md): libraries used, with the reasons behind each choice.
- [Routes and API](docs/frontend-routes-and-api.md): site map, routes, data and endpoints of each screen.
- [Local setup](docs/local-setup.md): run the backend locally with Docker, test accounts, troubleshooting.
- [Images](docs/images.md): how the lore and area images are generated and used in HTML and React.
- [Credits](docs/credits.md): origin and licenses of fonts, icons, illustrations and audio.
- [Reports](docs/reports/): Lighthouse, accessibility and usability test results.

## Links

- [Backend repository](https://github.com/horizon-glitch-studio/gruppo-08-will-of-the-void-backend)
- [Documentation repository](https://github.com/horizon-glitch-studio/gruppo-08-will-of-the-void-docs)

## Team

- Design & Web Development: Francesca Oliverio @francescaoliverio, Robert Alexandru @RobertAlexandru67, Simone Caratelli @simonecaratelli
- Software Development: Mondir Badaoui @mondirbada, Simone Albanese @simonealbanese, Gianluca Salzarulo @giangysalza
- Digital Strategy: Marco Barbero @MerkBerb, Samuele Restivo @samuelerestivo06, Steaven Apilado @steweapilads

---

Academic project: we are students at ITS Academy ICT Piemonte, Turin, Italy.

© 2026 Horizon Glitch Studio. All rights reserved, except for third-party assets, which keep their own licenses.
