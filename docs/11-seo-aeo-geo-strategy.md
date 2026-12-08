# 11 — SEO, AEO, GEO & AI Search Discoverability Strategy

**Status:** Phase 1 Technical Strategy (Evidence-Based, Zero Gimmicks)

---

## 1. Current Baseline Diagnosis (Verified)

1. **Zero Multi-Page Indexing:** Hash URLs (`/#ai`, `/#services`, `/#saas`) collapse into `/` in search indexes; `<noscript>` + hidden `#seo-prerender` cannot substitute for clean multi-page SSR HTML.
2. **Sitemap Flaw:** `public/sitemap.xml` includes `#hash` URLs that Googlebot & Bingbot strip during canonicalization.
3. **Structured Data Policy Risk:** `index.html` embeds `AggregateRating` counts (`84`–`145`) and `Offer price: "0"` inside `SoftwareApplication` JSON-LD without corresponding visible user reviews on the page (violates Google's visible-content structured data guidelines).
4. **Crawler Granularity:** `public/robots.txt` does not list `OAI-SearchBot` explicitly alongside `GPTBot` and `ChatGPT-User`.

---

## 2. Target Technical SEO Architecture (TanStack Start SSR)

- **Clean Canonical Routes:** Every service (`/services/$slug`), SaaS platform, case study (`/clients/$slug` or `/case-studies/$slug`), blog post (`/blog/$slug`), video (`/videos/$slug`), author (`/authors/$slug`), category (`/categories/$slug`), and resource (`/resources/$slug`) renders complete visible SSR HTML (`200 OK`) on initial HTTP request.
- **Per-Route Unique Metadata (`head()`):** Route loaders emit route-specific `<title>`, `<meta name="description">`, self-referencing `<link rel="canonical">`, OpenGraph (`og:title`, `og:description`, `og:image`, `og:type`), and Twitter Card tags sourced from CMS SEO fields.
- **Strict HTTP Status Codes & Redirects:** Missing slugs throw TanStack Router `notFound()` returning real **HTTP 404** status (eliminating soft 404s). Legacy URL moves return HTTP `301`/`308` managed via CMS `redirects`.
- **Dynamic `/sitemap.xml`:** Generated dynamically from published CMS routes (`seo.noindex !== true`), omitting hash links, drafts, and private `/admin` routes.
- **Semantic HTML & Breadcrumbs:** One `<h1>` per page, semantic `<header>`, `<nav>`, `<main>`, `<article>`, `<footer>`, plus visible clickable breadcrumbs matching `BreadcrumbList` JSON-LD.

---

## 3. Structured Data (Schema.org JSON-LD — Strictly Matched to Visible Content)

| Page / Route Type | Schema.org `@type` | Integrity Guardrail |
| :--- | :--- | :--- |
| Global / Home | `Organization` (`Corporation`), `WebSite` | Remove fabricated `AggregateRating` unless backed by audited visible user reviews |
| Every Sub-Route | `BreadcrumbList` | Generated from exact rendered UI breadcrumb array |
| `/services`, `/services/$slug` | `Service` | Provider `@id` linked to `Organization`, visible areaServed/offerings |
| `/blog/$slug`, `/resources/$slug` | `BlogPosting` / `Article` | Real `headline`, `datePublished`, `dateModified`, `author` (`Person` linking to `/authors/$slug`), `image`, `publisher` |
| `/videos/$slug` | `VideoObject` | Real `name`, `description`, `thumbnailUrl`, `uploadDate`, `duration` (ISO 8601), `contentUrl` / `embedUrl`, and visible `transcript` on page |
| FAQ Sections | `FAQPage` | Emitted only when matching questions & full answers are visibly rendered in DOM |

---

## 4. AI Search Discoverability (AEO / GEO) Grounded in Official Specs

- **`OAI-SearchBot` vs `GPTBot` vs `ChatGPT-User` (`robots.txt`):**
  - Allow `OAI-SearchBot` and `Bingbot` across public pages so ChatGPT Search & Microsoft Copilot can index and cite CoVision pages.
  - Make `GPTBot` (OpenAI training) and `Google-Extended` (Gemini model training) configurable toggles inside CMS `seo_and_crawler_policy` (note per Google Search Central docs: blocking `Google-Extended` affects Gemini training without removing pages from Google Search or Google AI Overviews, which follow `Googlebot`).
  - Explicitly `Disallow: /admin/` and `/api/` for all crawlers.
- **IndexNow Protocol (Bing / Copilot Fast Indexing):**
  - Host verified `<INDEXNOW_KEY>.txt` file dynamically or statically at root and ping `https://api.indexnow.org/indexnow` on CMS publish/update/delete webhooks.
- **E-E-A-T & Citability (No Gimmicks):**
  - Replace vague/unattributed claims with structured author bios (`/authors/$slug`), verifiable credentials, original architectural write-ups (`/blog/$slug`, `/resources/$slug`), accurate full-text transcripts on `/videos/$slug`, and clean semantic HTML tables/headings easy for retrieval pipelines to parse accurately.
  - Keep `/llms.txt` optional and automatically synced to real published URLs, **explicitly recognizing it does not guarantee search engine indexing or AI citations**.
