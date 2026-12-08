# Phase 5 Technical SEO & AI Discoverability Report

## 1. Per-Route Dynamic Metadata (`apps/web/src/lib/seo.ts`)

Every public route resolves page-level SEO overrides (`metaTitle`, `metaDescription`, `canonicalUrl`/`canonicalPath`, `ogImage`, `noIndex`) merged with the `global-seo-settings` global (`titleTemplate: "%s | CoVision Infotech"`, `canonicalBaseUrl: "https://covisioninfotech.com"`):
- Unique `<title>` and `<meta name="description">` across all SSR routes.
- Open Graph (`og:type`, `og:title`, `og:description`, `og:url`, `og:image`) and Twitter summary/card tags injected directly into SSR HTML.
- `<link rel="canonical">` emitted cleanly for indexable routes and suppressed alongside `<meta name="robots" content="noindex, nofollow">` for `noIndex` or missing/draft routes.

## 2. Dynamic `sitemap.xml` & AI-Compatible `robots.txt`

- **`/sitemap.xml` (`apps/web/src/routes/sitemap[.]xml.ts`):** Dynamically emits XML `<urlset>` entries covering active static indexable routes (`/` through `/resources`), all published `services` (`/services/software-engineering`, etc.), `categories`, `blog-posts` + `articles` compat (`/blog/living-technology-tanstack-start-poc`), plus any future published verified `saas-products`, `case-studies`, `video-posts`, or `resources`. Draft records, `noIndex` items, unpublished legal pages (`/legal/*`), preview endpoints, APIs, and hash URLs are strictly excluded.
- **`/robots.txt` (`apps/web/src/routes/robots[.]txt.ts`):** Permits standard crawlers (`Googlebot`, `Bingbot`, `*`) and AI discovery agents (`GPTBot`, `ChatGPT-User`, `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`, `anthropic-ai`, `Google-Extended`, `Applebot-Extended`, `CCBot`) on public content while disallowing `/api/` and `/preview/` and advertising the dynamic `Sitemap:` URL.

## 3. Structured Data (JSON-LD) Safety

All JSON-LD blocks serialize via `serializeJsonLdSafe()` (neutralizing `</script>` and Unicode line separator vectors) and describe strictly visible, verified content:
- `/` — `Organization` + `WebSite` (verified entity name, email, brand logo, canonical base URL; zero unverified phones or social placeholders).
- `/services/$slug` — `Service` schema bound to rendered practice title, summary, and provider.
- `/about` — `FAQPage` schema generated exclusively from visible published FAQs rendered on `/about`.
- `/blog/$slug` — `BlogPosting` schema with cover media, dates, and author entity.
- `/videos/$slug` — `VideoObject` schema emitted strictly when allowlisted embed URLs (`youtube-nocookie.com` / `player.vimeo.com`) validate cleanly.
