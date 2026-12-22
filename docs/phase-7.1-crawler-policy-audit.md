# Phase 7.1 — AI Crawler Policy Correction & SEO Verification Audit

> **Verification Date:** 2026-12-22<br>
> **Branch:** `staging` (Local Docker staging `http://localhost:8080`; `main`, GitHub remote, GoDaddy DNS, and production untouched)

---

## 1. Root Cause of Phase 7 Misclassification

During the post-Phase-7 review, inspecting `apps/web/src/routes/robots[.]txt.ts` revealed three vendor classification issues:
1. `ClaudeBot` (Anthropic's **model-training crawler**) was placed in the allowed search group instead of the blocked training group, while `Claude-SearchBot` and `Claude-User` were missing.
2. `Applebot-Extended` (Apple's generative AI training opt-out token) was placed in the allowed search group instead of `Applebot` (Apple's search crawler for Safari, Spotlight, and Siri).
3. Legacy token `anthropic-ai` was listed alongside modern bots despite Anthropic centering current crawler governance around `ClaudeBot`, `Claude-SearchBot`, and `Claude-User`.
4. `DISALLOWED_SYSTEM_PATHS` listed `/admin/` without exact `/admin` prefix matching (`apps/web/src/routes/admin.tsx` mounts at `/admin`), and global vs. per-bot boolean overrides lacked an explicit `"false"` precedence guard when global overrides were tested.

Additionally, `AnalyticsSearchSection.tsx`, `analytics.ts`, and `verify_phase7_live.mjs` were audited for Core Web Vitals INP reporting (`maxInteractionMs: 0 ms` bug described in Section 5).

---

## 2. Before vs. After Crawler Policy Matrix

| User-Agent | Phase 7 (Before) | Phase 7.1 (After) | Vendor Purpose & Notes | Env Control Flag (Default: `false`) |
| :--- | :--- | :--- | :--- | :--- |
| `*` | Allow (`/admin/`, `/api/`, `/preview/` disallowed) | **Allow** (`/admin`, `/admin/`, `/api/`, `/preview/` disallowed) | Baseline crawl guidance for standard bots | N/A (`robotsPolicy` override) |
| `Googlebot` | Allow | **Allow** | Google Search indexing & AI Overviews | Always public (unless global `Disallow: /`) |
| `Bingbot` | Allow | **Allow** | Bing Search & Copilot indexing | Always public |
| `OAI-SearchBot` | Allow | **Allow** | OpenAI ChatGPT Search indexing (non-training) | Always public |
| `ChatGPT-User` | Allow | **Allow** *(where robots rules apply)* | User-triggered on-demand browsing; OpenAI notes `robots.txt` may not restrict direct user actions the same way as automated crawlers, and it is **not** a guaranteed search-indexing crawler | Always public where robots apply |
| `PerplexityBot` | Allow | **Allow** | Perplexity Search indexing | Always public |
| `Claude-SearchBot` | *Omitted* | **Allow** | Anthropic search quality & citation indexing crawler | Always public |
| `Claude-User` | *Omitted* | **Allow** | Anthropic live user-prompt page retrieval (respects `robots.txt`) | Always public |
| `Applebot` | *Omitted* | **Allow** | Apple Search (Safari, Spotlight, Siri) discovery | Always public |
| `GPTBot` | Disallow `/` | **Disallow `/`** | OpenAI foundation-model training crawler | `ALLOW_GPTBOT_TRAINING` (`"true"` only) |
| `ClaudeBot` | **Allow** *(incorrect)* | **Disallow `/`** | Anthropic AI model-training crawler (does not remove `Claude-SearchBot` visibility) | `ALLOW_CLAUDEBOT_TRAINING` (`"true"` only) |
| `Applebot-Extended` | **Allow** *(incorrect)* | **Disallow `/`** | Apple foundation-model AI training opt-out token (does not remove `Applebot` discovery) | `ALLOW_APPLEBOT_EXTENDED_TRAINING` (`"true"` only) |
| `Google-Extended` | Disallow `/` | **Disallow `/`** | Google Gemini / Vertex AI model training token (does **not** block `Googlebot`) | `ALLOW_GOOGLE_EXTENDED_TRAINING` (`"true"` only) |
| `CCBot` | Disallow `/` | **Disallow `/`** | Common Crawl training corpus ingestion | `ALLOW_CCBOT_TRAINING` (`"true"` only) |
| `anthropic-ai` | Allow *(obsolete)* | **Removed** | Legacy historical token superseded by `ClaudeBot`, `Claude-SearchBot`, `Claude-User` | Removed |

---

## 3. Private Route Exclusions, Asset Crawlability & Security Boundary

- **Disallowed System Paths Across Every Allowed Group (and Any Training Bot If Enabled):**
  - `/admin` (exact operations entry route)
  - `/admin/` (nested admin paths)
  - `/api/` (server endpoints & webhooks)
  - `/preview/` (draft preview workspace)
- **Public CSS, JS & Media Crawlable:**
  - Built Vite assets live under `/assets/*.js` and `/assets/*.css`; webfonts live under `/fonts/`; CMS media snapshots live under `/cms-media/`. None are blocked by the disallowed path prefixes.
- **`robots.txt` Is Not Security Enforcement:**
  - `/admin/*` and `/api/admin/*` enforce session authentication, HTTP `401`/`403` RBAC, CSRF origin verification, `Cache-Control: no-store, private, max-age=0`, `X-Robots-Tag: noindex, nofollow, noarchive`, and `<meta name="robots" content="noindex, nofollow, noarchive">`.
  - `/preview/*` enforces HMAC preview token validation (`401` on unauthorized access), `noindex, nofollow, noarchive`, and `Referrer-Policy: no-referrer`.

---

## 4. Environment Flag Defaults & Boolean Safety (`parseBooleanEnvFlag`)

Documented in [apps/web/.env.example](file:///d:/office/days/covision_website/apps/web/.env.example):
- `ALLOW_AI_TRAINING_CRAWLERS=false`
- `ALLOW_GPTBOT_TRAINING=false`
- `ALLOW_CLAUDEBOT_TRAINING=false`
- `ALLOW_APPLEBOT_EXTENDED_TRAINING=false`
- `ALLOW_GOOGLE_EXTENDED_TRAINING=false`
- `ALLOW_CCBOT_TRAINING=false`

`parseBooleanEnvFlag(val)` strictly evaluates case-insensitive `"true"` to `true`. Any string `"false"`, `"FALSE"`, `"0"`, `"no"`, or arbitrary string returns `false` — never truthy. Unset values (`undefined` or `""`) inherit `ALLOW_AI_TRAINING_CRAWLERS`, whereas explicit per-bot `"false"` overrides keep that crawler blocked even if a global flag is toggled. Both **staging** and **production** default all training bots to `Disallow: /`.

---

## 5. Investigation of `maxInteractionMs: 0 ms` (INP Telemetry Audit)

- **Root Cause Identified:** In Phase 7 verification, Chromium's `PerformanceObserver({ type: 'event' })` used the browser's default **`durationThreshold: 104 ms`**. Fast UI clicks on the staging homepage completed in under 104 ms, so zero Event Timing entries fired; because `window.__p7Metrics.maxEventDuration` initialized to `0`, the reporting script emitted `0 ms` as if latency were measured at zero.
- **Fixes Applied:**
  1. `apps/web/src/lib/analytics.ts` (`initCoreWebVitalsObserver`): configures `durationThreshold: 16` inside `try/catch` and filters strictly on `entry.interactionId > 0 && entry.duration > 0` so non-interaction pointer events are ignored and only genuine discrete user interactions report to `/api/telemetry`.
  2. `apps/web/src/components/admin/AnalyticsSearchSection.tsx`: displays explicit **`Not measured`** (`0 samples`) cards for `LCP`, `INP`, or `CLS` whenever zero qualifying telemetry samples exist.
  3. Live Chromium verification harness initializes latency to `null`, captures `interactionCount`, emits **`Not measured`** if zero qualifying Event Timing entries were recorded, and observed **`72 ms (6 discrete interaction(s))`** on desktop (`1440x900`) and **`Not measured`** on passive mobile load. All local Chromium numbers remain strictly separated from public WAN CrUX / PageSpeed Insights field data.

---

## 6. Vendor Documentation References (Verified 2026-12-22)

1. **Anthropic Support / Claude Crawlers:** `ClaudeBot` (model training), `Claude-SearchBot` (search indexing), `Claude-User` (user-prompt retrieval respecting `robots.txt`); official crawler documentation & IP JSON list (`claude.com/crawling/bots.json`). Legacy `anthropic-ai` superseded.
2. **Apple Support ("About Applebot"):** `Applebot` (Safari/Spotlight/Siri web discovery) vs. `Applebot-Extended` (foundation model / Apple Intelligence training opt-out control).
3. **OpenAI Platform Documentation ("Overview of OpenAI Crawlers"):** `OAI-SearchBot` (ChatGPT Search visibility), `GPTBot` (model training), `ChatGPT-User` (on-demand user actions where `robots.txt` may not restrict direct prompts identically to search bots).
4. **Google Search Central:** `Googlebot` (Google Search indexing & AI Overviews) vs. `Google-Extended` (Gemini/Vertex AI model training token; independent from `Googlebot`).
5. **Perplexity & Common Crawl:** `PerplexityBot` (search indexing) vs. `CCBot` (Common Crawl model training corpus).

---

## 7. Changed Files in Phase 7.1

- [robots[.]txt.ts](file:///d:/office/days/covision_website/apps/web/src/routes/robots[.]txt.ts)
- [analytics.ts](file:///d:/office/days/covision_website/apps/web/src/lib/analytics.ts)
- [AnalyticsSearchSection.tsx](file:///d:/office/days/covision_website/apps/web/src/components/admin/AnalyticsSearchSection.tsx)
- [.env.example](file:///d:/office/days/covision_website/apps/web/.env.example)
- [phase7-seo-analytics.unit.test.ts](file:///d:/office/days/covision_website/apps/web/tests/phase7-seo-analytics.unit.test.ts)
- Updated historical Phase 7 records (`docs/phase-7-ai-search-strategy.md`, `docs/phase-7-technical-seo-audit.md`, `docs/phase-7-performance-audit.md`, `docs/phase-7-testing-results.md`, `docs/phase-7-go-no-go.md`) + added `docs/phase-7.1-*.md`.
