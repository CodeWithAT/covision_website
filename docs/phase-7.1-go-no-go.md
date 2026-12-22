# Phase 7.1 — Go / No-Go Assessment

> **Date:** 2026-12-22<br>
> **Scope:** AI Crawler Policy Correction (`robots.txt`), Private Path Protection, INP Measurement Honesty, & End-to-End SEO Regression on `staging` (`http://localhost:8080`)<br>
> **Decision:** **GO FOR STAGING SIGN-OFF** — **NO-GO FOR PUBLIC PRODUCTION ORGANIC LAUNCH UNTIL APPROVED EXTERNAL DEPENDENCIES ARE EXECUTED**

---

## 1. Acceptance Criteria Scorecard

| Acceptance Criterion | Verification Status | Verified Evidence |
| :--- | :--- | :--- |
| **`ClaudeBot` blocked** (`Disallow: /`) | **PASS** | Live `GET /robots.txt` + `phase7-seo-analytics.unit.test.ts` |
| **`Claude-SearchBot` & `Claude-User` explicitly allowed** (excluding private paths) | **PASS** | Live `GET /robots.txt` + `phase7-seo-analytics.unit.test.ts` |
| **Obsolete `anthropic-ai` removed** | **PASS** | `excludesObsoleteAnthropicAi: true` live & unit-tested |
| **`Applebot` allowed** (excluding private paths) | **PASS** | Live `GET /robots.txt` + unit test |
| **`Applebot-Extended` blocked** (`Disallow: /`) | **PASS** | Live `GET /robots.txt` + unit test |
| **`Googlebot` & `Bingbot` remain allowed** | **PASS** | Live `GET /robots.txt` + unit test |
| **`GPTBot`, `Google-Extended`, `CCBot` remain blocked** | **PASS** | Live `GET /robots.txt` + unit test |
| **`OAI-SearchBot` & `ChatGPT-User` explicitly allowed** (with accurate `ChatGPT-User` caveats) | **PASS** | Live `GET /robots.txt` + documented distinction |
| **Safe env parsing (`"false"` never treated as true)** | **PASS** | `parseBooleanEnvFlag()` strictly checks `=== 'true'` |
| **No unintended private route exposure (`/admin`, `/admin/`, `/api/`, `/preview/`)** | **PASS** | `/robots.txt` blocks across all allowed groups & overridden training groups; live `/api/admin/leads -> 401`, `/admin` includes `noindex`, `/preview/... -> 404` |
| **No duplicate or conflicting `User-agent` groups** | **PASS** | `14` unique groups (`noDuplicateUserAgents: true`) |
| **INP zero-ms bug fixed (`Not measured` state)** | **PASS** | `durationThreshold: 16`, `interactionId > 0`, `Not measured` when `0` samples; `72 ms` desktop / `Not measured` passive mobile |
| **Existing UI design, routes & tests preserved cleanly** | **PASS** | `oxlint` `0` errors, `tsc` `0` errors, `24/24` Vitest (`125/125`), `7/7` Phase 4, `24/24` public routes HTTP `200` |
| **`main`, GitHub remote, GoDaddy DNS & production untouched** | **PASS** | Verified working on local `staging` branch only |

---

## 2. Environment Status & Remaining External Dependencies

- **Local Staging Status (`http://localhost:8080`):** **GO / Verified Healthy.** Docker `web`, `cms`, `postgres`, `minio`, `caddy`, and `notification-worker` all running on staging with updated Phase 7.1 code and clean schema/sitemap/robots outputs.
- **Production Status:** **Not Deployed (Conditional Hold Pending External Sign-Off):**
  1. **Search Console / Bing Ownership Verification:** GoDaddy DNS `TXT` record (`google-site-verification=...`) or `VITE_GSC_VERIFICATION` token awaits explicit approval before production launch.
  2. **Production Secrets (`Zoho SMTP`, `INDEXNOW_KEY`):** Configure approved production credentials and optional 32-char `INDEXNOW_KEY` before production cutover.
  3. **Optional Analytics Provider (`Plausible`):** Staging runs cleanly in `first-party-only` PostgreSQL mode without purchasing external analytics plans. If hosted Plausible is enabled at launch (`VITE_PLAUSIBLE_DOMAIN`), add `https://plausible.io` to CSP headers in `vite.config.ts`, `vercel.json`, and Caddy.
  4. **Public Field Core Web Vitals:** Supplement local Chromium measurements (`LCP 928 ms` desktop / `752 ms` mobile) with public WAN Lighthouse/PSI & CrUX field measurements after DNS cutover.
