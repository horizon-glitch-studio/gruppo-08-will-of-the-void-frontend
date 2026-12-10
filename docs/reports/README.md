# Reports

Lighthouse averages on https://willofthevoid.horizonglitchstudio.workers.dev, 2026-12-10. One run per page; scores out of 100.

| Pages | Device | Count | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|---|---|
| Static site | mobile | 8 | 100 | 100 | 100 | 100 |
| Static site | desktop | 8 | 100 | 100 | 100 | 100 |
| Play and admin | mobile | 47 | 91 | 100 | 100 | 56 |
| Play and admin | desktop | 47 | 98 | 100 | 100 | 56 |

Play and admin pages are noindex: the SEO score counts it.

- Lighthouse [mobile](lighthouse/mobile/) and [desktop](lighthouse/desktop/): one HTML report per page, scores of every page in manifest.json.
- [Screenshots](screenshots/): full page, desktop and mobile.
- Regenerate: `npm run report`.
