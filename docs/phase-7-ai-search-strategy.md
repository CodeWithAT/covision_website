# Phase 7 — AI Search Discoverability & Crawler Access Strategy

> **Scope:** Evaluation and runtime configuration of search engine, answer engine, and AI training crawler policies (`apps/web/src/routes/robots[.]txt.ts`), semantic content architecture, entity attribution, and crawl freshness (`IndexNow`) for CoVision Infotech.

---

## 1. Executive Summary & Realism Policy

- **Discovery vs. Model Training Separation:** CoVision Infotech allows legitimate search and user-triggered retrieval crawlers (`Googlebot`, `Bingbot`, `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Claude-SearchBot`, `Claude-User`, `Applebot`) while independently blocking model-training crawlers (`GPTBot`, `ClaudeBot`, `Applebot-Extended`, `Google-Extended`, `CCBot`) via `Disallow: /` by default.
- **Vendor Classification Precision (Corrected in Phase 7.1):**
  - Anthropic: `ClaudeBot` is Anthropic's model-training crawler (blocked by default); `Claude-SearchBot` (search indexing) and `Claude-User` (user-prompt retrieval) are allowed for public routes with private exclusions; legacy `anthropic-ai` was removed as obsolete.
  - Apple: `Applebot` controls normal search/Safari/Spotlight/Siri discovery (allowed); `Applebot-Extended` controls Apple foundation-model AI training preferences (blocked by default).
  - OpenAI: `OAI-SearchBot` controls ChatGPT search visibility (allowed); `GPTBot` controls model-training crawling (blocked by default); `ChatGPT-User` handles direct user-triggered lookups (allowed where `robots.txt` rules apply, without being treated as a guaranteed search-indexing crawler).
  - Google: Blocking `Google-Extended` opts out of Gemini AI training without blocking `Googlebot` search discovery.
- **Robots.txt Boundary Notice:** `robots.txt` directives express crawler guidance and **do not function as authentication or security enforcement** — private routes (`/admin/*`, `/api/*`, `/preview/*`) are protected server-side via sessions, RBAC, and headers.
- **No Unfounded Guarantees:** Permitting search or retrieval crawlers makes public, approved pages eligible for crawling and retrieval; **it does not guarantee search rankings, AI Overview placement, or AI assistant citations.**
- **No `llms.txt` Dependency:** `llms.txt` is treated as optional and **not mandatory**; priority goes to clean SSR semantic HTML, canonical URLs, accurate Schema.org JSON-LD, video transcripts, and verifiable authorship.

---

## 2. Crawler Policy Matrix (`robots.txt`)

Implemented via `buildRobotsTxtContent()` in `apps/web/src/routes/robots[.]txt.ts`:

| User-Agent | Purpose Category | Default Policy | Independent Control Flag | Disallowed Private/System Paths |
| :--- | :--- | :--- | :--- | :--- |
| `*` | General web crawlers | `Allow: /` | Global `robotsPolicy` override | `/admin`, `/admin/`, `/api/`, `/preview/` |
| `Googlebot` | Google Search indexing & AI Overviews | `Allow: /` | Always follows approved public indexability | `/admin`, `/admin/`, `/api/`, `/preview/` |
| `Bingbot` | Bing Search & Copilot search index | `Allow: /` | Always follows approved public indexability | `/admin`, `/admin/`, `/api/`, `/preview/` |
| `OAI-SearchBot` | ChatGPT live search discovery (non-training) | `Allow: /` | Search discovery default `Allow` | `/admin`, `/admin/`, `/api/`, `/preview/` |
| `ChatGPT-User` | User-triggered on-demand retrieval | `Allow: /` *(where robots apply)* | Not a guaranteed search-indexing crawler | `/admin`, `/admin/`, `/api/`, `/preview/` |
| `PerplexityBot` | Perplexity search indexing | `Allow: /` | Search discovery default `Allow` | `/admin`, `/admin/`, `/api/`, `/preview/` |
| `Claude-SearchBot` | Anthropic Claude Search indexing | `Allow: /` | Search discovery default `Allow` | `/admin`, `/admin/`, `/api/`, `/preview/` |
| `Claude-User` | Anthropic live user-prompt retrieval | `Allow: /` | Respects `robots.txt` rules | `/admin`, `/admin/`, `/api/`, `/preview/` |
| `Applebot` | Apple Search (Safari / Spotlight / Siri) | `Allow: /` | Search discovery default `Allow` | `/admin`, `/admin/`, `/api/`, `/preview/` |
| `GPTBot` | OpenAI model training corpus | **`Disallow: /`** | `ALLOW_GPTBOT_TRAINING` (`"true"` only) | Full disallow unless enabled |
| `ClaudeBot` | Anthropic model training corpus | **`Disallow: /`** | `ALLOW_CLAUDEBOT_TRAINING` (`"true"` only) | Full disallow unless enabled |
| `Applebot-Extended` | Apple Intelligence / ML training control | **`Disallow: /`** | `ALLOW_APPLEBOT_EXTENDED_TRAINING` (`"true"` only) | Full disallow unless enabled |
| `Google-Extended` | Gemini / Vertex AI training control | **`Disallow: /`** | `ALLOW_GOOGLE_EXTENDED_TRAINING` (`"true"` only) | Full disallow unless enabled |
| `CCBot` | Common Crawl dataset ingestion | **`Disallow: /`** | `ALLOW_CCBOT_TRAINING` (`"true"` only) | Full disallow unless enabled |

> Note: Obsolete token `anthropic-ai` was removed from `robots[.]txt.ts`. Any string value other than exact `"true"` (such as `"false"`, `"0"`, or malformed strings) evaluates strictly to `false` via `parseBooleanEnvFlag()`.

### System Path Hardening
- `/admin` and `/admin/` — Blocked in `robots.txt` AND protected at runtime via `<meta name="robots" content="noindex, nofollow, noarchive">`, `X-Robots-Tag`, session cookies, and server-side RBAC. Remember: `robots.txt` is crawler guidance only, not security enforcement.
- `/preview/` — Draft & preview workspace strictly excluded from indexing (`noindex, nofollow`) and sitemaps.
- `/api/` — Internal backend REST/RPC endpoints excluded from crawling (public static assets live under `/assets/`, `/fonts/`, `/cms-media/`).

---

## 3. Content & Entity Signals Implemented for Human Readers and AI Retrieval

1. **Clear Semantic HTML & SSR Output:**
   - Every public page (`/` home, `/services/*`, `/saas/*`, `/ai`, `/living-tech`, `/industries`, `/case-studies/*`, `/blog/*`, `/videos/*`, `/resources/*`, `/about`, `/careers`, `/contact`, `/security`) renders complete semantic HTML (`<main id="main-content">`, structured `<nav>`, `<article>`, `<section>`, explicit `<h1>`–`<h3>` hierarchy) directly during TanStack Start SSR without waiting for client hydration.
2. **Author Attribution & Editorial Transparency (`/authors/<slug>`):**
   - Published editorial articles link to real author profiles (`AuthorSchema`) emitting `Person` + `ProfilePage` JSON-LD with verified organization relationship (`worksFor -> CoVision Infotech`) rather than anonymous copy.
3. **Video Transcripts (`VideoObject.transcript`):**
   - Video pages (`/videos/<slug>`) extract plain-text transcripts from CMS Lexical AST (`extractPlainTextFromLexical`) into structured `VideoObject` JSON-LD (`duration` in ISO 8601 `PT...` + `transcript`) and visible page sections so both accessibility users and search crawlers can index spoken technical walkthroughs accurately.
4. **Structured Service & Product Architecture:**
   - Services emit factual `Service` JSON-LD; SaaS platforms (`Multi-Tenant CRM`, `Enterprise HRMS & ATS`, `Wealthfound`) emit `SoftwareApplication` schemas matching visible capability specs, deployment architecture, and verified tech stacks (`Hono.js`, `PostgreSQL`, `Drizzle ORM`, `Redis`, `React`, `TypeScript`).
   - Strictly zero fabricated `AggregateRating`, unverified testimonials, or inflated company claims.
5. **Internal Linking & Contextual Cross-Navigation:**
   - Pillar-to-spoke cross-links across `/insights`, `/services/*`, `/saas/*`, `/categories/*`, `/blog/*`, and `<ContinueExploringStrip />` ensure crawlers reach deep technical pages within 1–2 hops from top-level hubs.
6. **Crawl Freshness via `IndexNow` (`apps/web/src/server/seo/indexnow.ts`):**
   - CMS publish/unpublish/global updates invoke `/api/webhooks/cms-revalidate`, which filters out non-indexable prefixes (`/admin`, `/preview`, `/api`, `/legal`) and internal drafts, then submits clean canonical URLs to `IndexNow` (`https://api.indexnow.org/indexnow`) with a 5-second timeout and full API-key verification at `/{$token}.txt` (`INDEXNOW_KEY`) once configured.

---

## 4. Governance & Verification Boundary

- AI training toggles (`ALLOW_AI_TRAINING_CRAWLERS`, `ALLOW_GPTBOT_TRAINING`, `ALLOW_CLAUDEBOT_TRAINING`, `ALLOW_APPLEBOT_EXTENDED_TRAINING`, `ALLOW_GOOGLE_EXTENDED_TRAINING`, `ALLOW_CCBOT_TRAINING`) require explicit leadership approval in environment configuration before switching to `"true"`. Any other value (including `"false"`) strictly keeps those bots blocked.
- Any CMS global `seo.robotsPolicy` containing a full staging block (`Disallow: /`) automatically overrides public allow rules until lifted for production launch.
