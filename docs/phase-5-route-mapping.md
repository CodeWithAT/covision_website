# Phase 5 Route Mapping

## 1. Public SSR Routes & Dynamic Mapping

| Legacy SPA State / Hash | Canonical SSR Route | Source File | Data Sources |
| :--- | :--- | :--- | :--- |
| `/` (`home`) | `/` | `apps/web/src/routes/index.tsx` | `homepage` global, `pages/home`, `services`, `saas-products` (verified), `case-studies` (verified), `statistics` (verified), `blog-posts`/`articles` |
| `#services` | `/services` | `apps/web/src/routes/services.index.tsx` | `pages/services`, `services` (6 practices + deliverables + tech stacks) |
| `#services/<slug>` / `application-development` | `/services/$slug` | `apps/web/src/routes/services.$slug.tsx` | `services` normalized (`application-development` -> `app-development`) |
| `#saas` / `#saas-platforms` | `/saas` | `apps/web/src/routes/saas.index.tsx` | `pages/saas`, `saas-products` (verification/publish gated) |
| `saas/<slug>` | `/saas/$slug` | `apps/web/src/routes/saas.$slug.tsx` | `saas-products` (HTTP `404` when draft/missing) |
| `#ai` / `#ai-automation` / `#ecommerce` | `/ai` | `apps/web/src/routes/ai.tsx` | `pages/ai`, `solutions` (5 active AI/automation records) |
| `#living-tech` / `#living-technology` | `/living-tech` | `apps/web/src/routes/living-tech.tsx` | `pages/living-tech`, `industries` (6), `technologies` (100) |
| `#clients` | `/clients` | `apps/web/src/routes/clients.tsx` | `clients`, `case-studies`, `testimonials`, `statistics` (strictly `VERIFIED`) |
| `#case-studies` | `/case-studies` | `apps/web/src/routes/case-studies.index.tsx` | `case-studies` (`VERIFIED` + published only) |
| `case-studies/<slug>` | `/case-studies/$slug` | `apps/web/src/routes/case-studies.$slug.tsx` | `case-studies` (HTTP `404` when draft/missing) |
| `#about` | `/about` | `apps/web/src/routes/about.tsx` | `pages/about`, `faqs` (4 published), `company-information`, `statistics` |
| `#contact` | `/contact` | `apps/web/src/routes/contact.tsx` | `pages/contact`, `services`, `company-information`, `/api/leads`, `/api/newsletter` |
| Editorial Hub | `/insights` | `apps/web/src/routes/insights.tsx` | `blog-posts`, `articles` compat, `video-posts`, `resources`, `categories` |
| Blog | `/blog` & `/blog/$slug` | `blog.index.tsx`, `blog.$slug.tsx` | `blog-posts` merged with `articles` compat |
| Videos | `/videos` & `/videos/$slug` | `videos.index.tsx`, `videos.$slug.tsx` | `video-posts` with strict embed allowlist |
| Resources | `/resources` & `/resources/$slug` | `resources.index.tsx`, `resources.$slug.tsx` | `resources` (`whitepaper`, `guide`, `checklist`, `datasheet`) |
| Taxonomies | `/authors/$slug`, `/categories/$slug` | `authors.$slug.tsx`, `categories.$slug.tsx` | `authors`, `categories`, filtered posts/videos/resources |
| Legal | `/legal/$slug` | `apps/web/src/routes/legal.$slug.tsx` | `pages` (returns HTTP `404` while `draft_legal`) |

## 2. Feeds, Preview & API Endpoints

- **Feeds:** `/sitemap.xml` (`sitemap[.]xml.ts`), `/robots.txt` (`robots[.]txt.ts`), `/favicon.ico` (`favicon[.]ico.ts`)
- **Live Preview:** `/preview/launch`, `/preview/$collection/$slug` (supports all 10 previewable collections), `/preview/articles/$slug`, `/api/preview/{exchange,exit,merge}`
- **Interactive & Operational APIs:** `/api/leads`, `/api/newsletter`, `/api/newsletter/confirm`, `/api/newsletter/unsubscribe`, `/api/redirects`, `/api/webhooks/cms-revalidate`, `/api/health`, `/api/ready`, `/api/admin/**`

## 3. Legacy Hash Redirect & Anchor Preservation Behavior

Implemented inside `apps/web/src/routes/__root.tsx` using `resolveLegacyHashRedirect(window.location.hash)`:
- Known legacy SPA hashes (`#services`, `#services/application-development`, `#ai`, `#ecommerce`, `#about`, `#contact`, etc.) redirect automatically via TanStack Router without full reload.
- In-page element anchors (`#section-anchor`, `#capabilities-grid`, `#faq-1`) evaluate to `null` and preserve browser scroll behavior cleanly.
