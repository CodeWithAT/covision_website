# 01 — Current Architecture Audit

**Status:** Phase 0 Evidence-Based Audit  
**Baseline:** Commit `0a8943f` (`main`)

---

## 1. Installed Dependency & Runtime Audit

| Package / Binary | Requested / Range | Lockfile / Actual Installed | Purpose & Audit Observation |
| :--- | :--- | :--- | :--- |
| `react` / `react-dom` | `^19.2.8` | `19.3.1` | Current React 19 concurrent runtime |
| `vite` | `^8.3.0` | `8.3.4` | Vite 8 (Rolldown bundler) |
| `@vitejs/plugin-react` | `^6.1.1` | `6.1.2` | React Oxc/Babel transform plugin |
| `typescript` | `~6.0.2` | `6.0.3` | TS 6 compiler (`strict` flag absent in `tsconfig.app.json`) |
| `@tailwindcss/vite` / `tailwindcss` | `^4.3.3` | `4.3.3` | Tailwind v4 CSS `@theme` tokens in `src/index.css` |
| `@tanstack/react-query` | `^5.104.3` | `5.104.3` | Provider mounted in `src/App.tsx`; unused for data fetching |
| `@tanstack/react-start` | **Not in `package.json`** | **Not installed** | Verified absent from `package.json` and `package-lock.json` |
| `@tanstack/react-router` | **Not in `package.json`** | **Not installed** | Client navigation uses `window.location.hash` |
| `framer-motion` | `^14.3.0` | `14.3.0` | Peer deps `^18 || ^19`; scroll hooks require SSR safety |
| `d3` / `topojson-client` | `^7.9.0` / `^3.1.0` | `7.9.0` / `3.1.0` | Used in `src/components/GlobeWireframe.tsx` (DOM mutation in `useEffect`) |
| `lenis` | `^1.3.27` | `1.3.27` | Used in `src/lib/lenis.ts` (`window.matchMedia` inside `useEffect`) |
| `gsap` | `^3.15.0` | `3.15.0` | Listed in `package.json` (verify whether actively imported before keeping) |
| `vercel` | `^65.0.0` (devDep) | `65.0.0` | Deployment CLI devDependency; must be removed in target provider-independent architecture |
| `oxlint` | `^1.81.0` | `1.88.0` | Passes with 0 errors/warnings across 37 files |

---

## 2. Architectural Findings (Evidence-Driven)

### Finding 1 — Static Client-Side SPA with Hash Routing (`src/App.tsx`, `src/main.tsx`)
- **Observed implementation:** `src/main.tsx:6` mounts `<App />` via `createRoot`. `src/App.tsx:31-46` parses `window.location.hash` into 8 virtual views (`home`, `services`, `saas`, `ai`, `living-tech`, `clients`, `about`, `contact`).
- **Technical problem:**
  1. All routes resolve to the exact same `index.html` document from `/` with identical `<title>`, meta description, and canonical tag.
  2. Hash fragments (`/#services`, `/#saas`, `/#ai`) are not crawled as distinct canonical pages by Googlebot, Bingbot, or AI search crawlers (`OAI-SearchBot`).
  3. Direct render-time reference `parseRoute(window.location.hash)` in `App.tsx:288` breaks Node SSR (`ReferenceError: window is not defined`).
- **Recommended correction:** Migrate to `@tanstack/react-start` with file-based clean path routes (`/`, `/services`, `/services/$slug`, `/saas`, `/ai`, `/living-tech`, `/clients`, `/about`, `/contact`, `/insights`, `/blog`, `/blog/$slug`, `/videos`, `/videos/$slug`, `/authors/$slug`, `/categories/$slug`, `/resources`, `/resources/$slug`) using SSR route loaders (`loader`) and per-route `head()`.
- **Verification method:** Inspect curl response HTML on every route for HTTP status `200`/`404`, route-specific `<title>`, `<link rel="canonical">`, and full server-rendered DOM body with JavaScript disabled.

### Finding 2 — Hardcoded Business Content Dispersed Across 16+ Components & `mockData.ts`
- **Observed implementation:** Only part of the copy resides in `src/data/mockData.ts` (`COVISION_PHILOSOPHY`, `IT_SERVICES_DATA`, `ECOMMERCE_SUITE_DATA`, `TECHNOLOGY_SPECTRUM`, `PILLAR_CLIENTS`, `ABOUT_US_DETAILS`, `CASE_STUDIES`, `TESTIMONIALS`, `FAQ_DATA`). Massive amounts of business content live directly inside TSX components (`HeroEditorialLight.tsx`, `Navbar.tsx`, `Footer.tsx`, `PracticePortfoliosSection.tsx`, `EngineeringSynergySection.tsx`, `LivingTechnologySection.tsx`, `PillarClientsSection.tsx`, `WhyChooseUsSection.tsx`, `ServicesSection.tsx`, `SaaSProductsSection.tsx`, `IndustryFootprintSection.tsx`, `TechStackMatrix.tsx`, `AIAutomationSection.tsx`, `TestimonialsAndProof.tsx`, `GetInTouchBanner.tsx`, `ContactSection.tsx`, `App.tsx`).
- **Specific data drift observed:**
  - `Navbar.tsx:18` and `ServicesSection.tsx:38` use service ID `application-development`, whereas `mockData.ts:103` and `Footer.tsx:101` use `app-development` (masked by `getNormalizedServiceId` in `ServicesSection.tsx:270-275`).
  - `ServicesSection.tsx:27-254` duplicates `SERVICE_GRID_CARDS`, `SERVICE_SHOWCASES`, and `TAB_NAV` separately from `IT_SERVICES_DATA` in `mockData.ts`, and `ServiceDetailModal` opens via brittle index mapping (`IT_SERVICES_DATA[service.dataIndex]`).
  - `CaseStudiesSection.tsx:256-288` hardcodes identical 3-tier topology nodes and highlight bullets for every case study instead of per-study architecture fields.
  - `Footer.tsx:59` links to a Vercel preview URL (`https://cogni-media-web.vercel.app/`).
  - `Footer.tsx:9` evaluates `new Date().getFullYear()` at module load time, risking year hydration mismatch across midnight UTC boundaries if pre-built/long-lived SSR workers cross Dec 31.
- **Technical problem:** Every edit requires code changes, rebuilds, and redeployments; duplicated constants create content drift.
- **Recommended correction:** Consolidate all business entities into canonical Headless CMS schemas (Section `docs/06-content-model.md`) fetched via SSR loaders and validated with Zod schemas; eliminate duplicate static arrays after verified migration.
- **Verification method:** Repository grep confirms zero remaining business copy constants in components and parity checklist passes 100% against migrated CMS entries.

### Finding 3 — Simulated & Insecure Contact / Email Path (`src/services/resendService.ts`, `src/components/ContactSection.tsx`, `src/components/GetInTouchBanner.tsx`)
- **Observed implementation:**
  - `resendService.ts:20` reads `import.meta.env.VITE_RESEND_API_KEY`.
  - Lines `108-121` attempt a direct browser `fetch('https://api.resend.com/emails')` using that key.
  - Lines `137-154` swallow failures and return `success: true` with a synthetic `re_*` ID (`isSimulation: !apiKey`), while `ContactSection.tsx:126-135` triggers celebratory confetti and renders `"Inquiry Received & Priority Routed"` even on simulation or API failure.
  - `GetInTouchBanner.tsx:12-18` does not persist the email or send anything; it merely toggles `submitted` state for 4 seconds and redirects to the Contact view.
  - No database persistence, rate limiting, CAPTCHA/Turnstile, server-side input validation, HTML XSS escaping inside email templates (`formData.fullName`, `formData.message` interpolated raw in `resendService.ts:50-94`), or duplicate suppression exists.
- **Technical problem:** Critical security flaw if `VITE_RESEND_API_KEY` is populated (secret exposed in browser JS bundle + Resend CORS blocking browser calls), HTML injection in outbound email template, zero lead persistence, false-positive UX on failure.
- **Recommended correction:** Implement TanStack Start Server Function / Server Route (`POST /api/contact` & `POST /api/newsletter`) backed by PostgreSQL (`leads`, `lead_status_history`, `newsletter_subscriptions`), Zod validation, Turnstile + rate limiting, HTML entity escaping, and server-only `RESEND_API_KEY`. Display confirmation strictly when HTTP 201 + DB commit + notification enqueue succeed.
- **Verification method:** Integration tests verifying DB row creation, server rejection on invalid/rate-limited requests, secret absence in client bundle, and failure UI when mail/DB fails.

### Finding 4 — Simulated Bunny CDN Service & Overweight Local `public/` Assets (`src/services/bunnyCdnService.ts`, `public/`)
- **Observed implementation:** `bunnyCdnService.ts` hardcodes `https://covision-assets.b-cdn.net` and simulates edge pings with `Math.random()`. Meanwhile all images actually serve locally from `public/` (**340 files, 109.9 MB**, including `senior_image_catalog.zip` at 12.24 MB, duplicate 4K banners in both `.jpg` and `.webp`, and leftover `public/sellix.html` with title `Sellix — Cross-border finance`).
- **Recommended correction:** Remove unused `sellix.html`, archive/remove `senior_image_catalog.zip` from web root, deduplicate banner assets, and adopt a portable `MediaStorageAdapter` interface supporting S3-compatible object storage (Cloudflare R2 / AWS S3 / MinIO) or Bunny Storage + CDN with real metadata stored in CMS.
- **Verification method:** Audit web root payload size & confirm HTTP 404/removal for `sellix.html` and zip archives.

### Finding 5 — SEO & Structured Data Integrity Gaps (`index.html`, `public/sitemap.xml`, `public/robots.txt`)
- **Observed implementation:**
  - `index.html:100-185` embeds hardcoded `AggregateRating` (`ratingValue: "4.9"`, `ratingCount: 120/98/145/84/112`) and `Offer price: "0"` on five `SoftwareApplication` entities that lack corresponding visible rating counts or self-serve free SaaS offers on the page.
  - `index.html:285` puts hidden `.sr-only-seo` content inside `<div id="root">` which React wipes on mount (`createRoot`).
  - `public/sitemap.xml` lists hash URLs (`https://covisioninfotech.com/#ai`), which search engines ignore as distinct URLs, and lists `/llms.txt`.
  - `public/robots.txt` lacks explicit `OAI-SearchBot` directives (contains `GPTBot` and `ChatGPT-User` only).
- **Recommended correction:** Replace client-only `#seo-prerender` hack with genuine SSR HTML per route via TanStack Start, strip unsupported `AggregateRating` fields from JSON-LD until backed by authentic page content, generate dynamic `/sitemap.xml` from published CMS routes, and separate `OAI-SearchBot` vs `GPTBot` policies in `robots.txt`.
- **Verification method:** Google Rich Results Test, curl/Playwright non-JS DOM audit, and XML schema validation on `/sitemap.xml`.

### Finding 6 — Existing CSS & Unused Artifact Notes
- **Observed implementation:** `src/App.css` contains default Vite starter styles (`.counter`, `.logo`, `#next-steps`, `.ticks`) unused by the current Tailwind v4 `src/index.css` app.
- **Observed implementation:** `src/data/imageCatalogData.ts` (2,227 lines, 200 items) is only read by `generate_simple_html_catalog.py` to generate `public/catalog.html` / `public/image-catalog.html`, not imported by the React bundle.

---

## 3. Complete Hardcoded Business Content Inventory

| Source File | Symbols / Sections | Count / Scope | Dynamic Target Owner |
| :--- | :--- | :--- | :--- |
| `src/data/mockData.ts` | `COVISION_PHILOSOPHY`, `IT_SERVICES_DATA`, `ECOMMERCE_SUITE_DATA`, `TECHNOLOGY_SPECTRUM`, `PILLAR_CLIENTS`, `ABOUT_US_DETAILS`, `CASE_STUDIES`, `TESTIMONIALS`, `FAQ_DATA` | 9 structured exports covering philosophy, 6 services (+ HRMS/payroll/analytics/cloud/design sub-models), 5 eCommerce suites, 60+ tech tags, 14 clients, 6 values, 3 case studies, 3 testimonials, 5 FAQs | **CMS** (`site_settings`, `services`, `solutions`, `technologies`, `clients`, `case_studies`, `testimonials`, `faqs`, `about_page`) |
| `src/components/HeroEditorialLight.tsx` | Eyebrow pill, H1, subtitle, 2 CTAs, 3 assurances, 3 telemetry stats (`99.99%`, `10x`, `100%`), `FEATURED_CLIENTS` (6 items), backdrop image | Homepage Hero copy, metrics & partner strip | **CMS** (`pages.sections[hero]`, `statistics`, `clients`) |
| `src/components/Hero.tsx` | Backup video hero copy (`/globe.mp4`) | Legacy hero variant | **Deprecate / Optional CMS toggle** |
| `src/components/Navbar.tsx` | Brand name, `navItems` (4), `serviceSubItems` (6), 2 action buttons | Global header navigation | **CMS** (`navigation`) |
| `src/components/Footer.tsx` | Sister banner (`CogniVision Group`, `cogni-media-web.vercel.app`), brand bio, email, 3 link columns (18 links), watermark tagline, legal copyright (`COVISION INFOTECH PRIVATE LIMITED`), Privacy & Terms modal content (`Last reviewed: October 2026`) | Global footer & legal pages | **CMS** (`footer`, `site_settings`, `pages[/privacy]`, `pages[/terms]`) |
| `src/components/LivingTechnologySection.tsx` | Two-column narrative, 3 value pills, commented-out `DEFINING_PILLARS` (5 pillars) | Living Technology editorial section | **CMS** (`pages.sections[living_tech]`) |
| `src/components/PracticePortfoliosSection.tsx` | Section heading, `CORE_SOLUTIONS` (4 cards), `AI_FEATURED_SOLUTION` (1 card) | Homepage practices showcase | **CMS** (`services` / `pages.sections[practice_grid]`) |
| `src/components/EngineeringSynergySection.tsx` | Eyebrow, title, paragraph, lifecycle diagram image | SDLC synergy showcase | **CMS** (`pages.sections[synergy]`) |
| `src/components/PillarClientsSection.tsx` | Header, `BRAND_PARTNERS_ROW1` (6), `BRAND_PARTNERS_ROW2` (6), commented `STRATEGIC_SPOTLIGHTS` (3), closing CTA | Clients marquee & spotlights | **CMS** (`clients`, `pages.sections[cta]`) |
| `src/components/WhyChooseUsSection.tsx` | `VALUE_PROPS` (6 items), eyebrow, headline, subhead, CTA | Value propositions showcase | **CMS** (`value_propositions`, `pages.sections[why_choose_us]`) |
| `src/components/TestimonialsAndProof.tsx` | Section header + 4 SLA/Compliance Guarantee metrics (`100% IP`, `15 Mins P1`, `SOC 2 & ISO`, `0 Lock-In`) | Proof & guarantees strip | **CMS** (`testimonials`, `guarantees`) |
| `src/components/GetInTouchBanner.tsx` | Heading, copy, SLA badges (`4-Hour Response`, `MNDA`), quick email CTA copy | Conversion banner | **CMS** (`cta_banners`) + **App** (`POST /api/newsletter` / quick inquiry) |
| `src/components/ContactSection.tsx` | Header, SLA badges, `GLOBAL_CHANNELS` (email, phone, 3 hub cities), globe cities list, social links (`linkedin.com`, `instagram.com`), 12 inquiry options, 4 timeline options, budget default, confirmation labels | Contact config + Lead Form | **CMS** (`contact_channels`, `hubs`, `inquiry_options`) + **App** (`leads`) |
| `src/components/ServicesSection.tsx` | `SERVICE_GRID_CARDS` (6), `SERVICE_SHOWCASES` (6), `TAB_NAV` (6), section headers | Services sub-page showcase | **CMS** (`services`) — unify duplicate models |
| `src/components/TechStackMatrix.tsx` | `DELIVERY_PILLARS` (3 pillars, 12 highlights, 6 metrics), `ENGAGEMENT_MODELS` (3), compliance ribbon & 5 badges | Governance & engagement framework | **CMS** (`delivery_pillars`, `engagement_models`, `compliance_badges`) |
| `src/components/SaaSProductsSection.tsx` | `SAAS_PRODUCTS` (5 products: `CoCommerce™`, `CogniFlow AI™`, `CoEdge Fabric™`, `CoVision Lattice Studio™`, `DataPulse BI™` + subdomains/docs URLs + features/metrics) | SaaS products catalog | **CMS** (`products`) |
| `src/components/IndustryFootprintSection.tsx` | `INDUSTRIES` (6 vertical blueprints with specs & 18 metrics) | Industry solutions | **CMS** (`industries`) |
| `src/components/AIAutomationSection.tsx` | Strategic overview, 3 GenAI cards, 2 Agentic cards, 3 flow cards, 6 capability cards, Marketing card, AI SE card, closing CTA banner | AI & Automation page | **CMS** (`pages[/ai].sections`, `solutions`) |
| `src/components/CaseStudiesSection.tsx` | Header + generic blueprint modal copy (`Global Anycast PoPs`, `Kubernetes Ingress`, `Kafka Event Bus & DB`) | Case studies showcase | **CMS** (`case_studies` with per-study topology JSON) |
| `src/App.tsx` | `PageHeaderBanner` titles, subtitles, banner images, actions for 7 routes (`services`, `saas`, `ai`, `living-tech`, `clients`, `about`, `contact`) | Page headers & metadata | **CMS** (`pages`) |
| `src/components/MarqueeDivider.tsx` | `pillars` (7 marquee items) | Currently unused in `App.tsx` | **CMS** (`pages.sections`) or remove |
| `index.html` & `public/*.txt/*.xml` | Meta tags, JSON-LD entities (with 4 FAQs), `<noscript>`, `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt` | SEO & crawler metadata | **CMS** + **App Dynamic SSR Routes** |
