# Phase 8.1 — Live Production Deployment & Zoho SMTP Verification

> **Audit Date:** 2026-12-22 | **Target Production URL:** `https://covisioninfotech.com` | **Local Workspace Branch:** `staging`<br>
> **Inspection Mode:** Strictly read-only (`GET` / `HEAD` HTTPS probes, DNS queries, TLS handshake inspection, and read-only Git `origin/main` inspection). **Zero deployments, zero restarts, zero database writes, zero test emails, zero form submissions, and zero DNS/secret edits were executed.**

---

## 1. Access & Visibility Boundary

| Verification Channel | Access Status | Scope Observed |
| :--- | :--- | :--- |
| **Public DNS & TLS (`covisioninfotech.com`)** | **Verified Live** | Authoritative GoDaddy NS, `A`/`CNAME`/`MX`/`TXT`/`DMARC`/`DKIM` lookups, TLSv1.3 handshake & certificate expiry |
| **Public HTTPS (`GET` / `HEAD` Read-Only)** | **Verified Live** | `29` HTTP route/redirect/404 probes (`26` HTML/SEO routes + `3` static/media assets), live headers, HTML SSR markers, JSON-LD, `robots.txt`, `sitemap.xml`, `/api/health`, `/api/ready`, unauthenticated `/api/admin/leads` |
| **Git `origin/main` Source Tree** | **Verified Locally** | Local tracking ref `origin/main` at commit `8e20e7d` (`8e20e7dee2dd8e61c68df05ef3fdfdd04367bf51`) |
| **Vercel Dashboard / CLI / MCP** | **Blocked / Not Signed In** | `list_plugin_accounts` reports `vercel-plugin` not signed in; `vercel.cmd whoami` returned `Logged out`. Internal Vercel env var values, deployment dashboard logs, and runtime error logs are **`Unable to Verify`** |
| **Server SSH / Host Containers** | **Not Applicable / Unavailable** | Production runs on managed Vercel serverless (`server: Vercel`), not a self-hosted Linux VPS; no SSH host access (`~/.ssh/config` restricted/unavailable) |

---

## 2. Actual Deployed Production Architecture

Direct live evidence proves that actual production (`https://covisioninfotech.com`) is **NOT** a Linux VPS Docker Compose stack and is **NOT** un-deployed:

1. **Hosting Platform & Runtime:**
   - **Vercel Managed Edge + Serverless Functions (`nodejs24.x`, observed `"nodeVersion": "v24.24.0"` in `/api/health`)**, routed via Vercel Mumbai Edge (`bom1`) to US-East Serverless origin (`iad1`).
   - `.vercel/project.json` in workspace links `projectName: "covision_website"`, `projectId: "prj_hjJnreR8WOzEv5MPQ1GhInBcX3lW"`, `orgId: "team_TEXVazX8Cs4BDuZL8UNonxai"`.
2. **Authoritative DNS (`GoDaddy`):**
   - Nameservers: `ns67.domaincontrol.com`, `ns68.domaincontrol.com`.
   - Apex `covisioninfotech.com` `A`: `76.76.21.21` (Vercel Anycast).
   - `www.covisioninfotech.com` `CNAME`: `cname.vercel-dns.com` (`76.76.21.61`, `66.33.60.130`).
   - `cms.covisioninfotech.com`, `staging.covisioninfotech.com`, `admin.covisioninfotech.com`: all `ENOTFOUND` (no dedicated subdomains provisioned).
3. **Exact Live Release Proof (`origin/main` commit `8e20e7d`):**
   - **HTML/SSR Engine:** `apps/web` TanStack Start + Nitro (`vercel` preset) — all tested public pages return full server-rendered HTML with `$_TSR` router markers (`hasRootDiv: false`, `hasEmptyRootDiv: false`, `hasSeoPrerender: false`).
   - **Commit `8e20e7d` CSS Signature:** Live `/assets/app-D6wdtRfh.css` (`200 OK`, `125,494` bytes) contains `#0B132B` (`hasDarkBg: true`) and `#7CD5C7` (`hasTeal7cd5c7: true`) with `#5BC0BE` removed (`has5bc0be: false`) — matching commits `84f8829` -> `8e20e7d` on `origin/main`.
   - **Editorial Product Media:** `/cms-media/product_crm_editorial.jpg` returns `HTTP 200` (`image/jpeg`), introduced in `606eedf`.
   - **Snapshot & DB Mode:** `/api/health` (`HTTP 200`) returns `"mode": "static-snapshot"`, `"databases": { "covision_app": "unconfigured" }`, `"dependencies": { "cms": "snapshot", "mail": "zoho-smtp" }`.
   - **Readiness Endpoint (`/api/ready`):** Returns **`HTTP 503`** (`"status": "not_ready"`, `"covision_app": { "up": false, "schemaMigrated": false, "tableCount": 0 }`, `"cms": { "up": false }`) because neither PostgreSQL nor Payload CMS HTTP service is wired to Vercel serverless runtime.
   - **Unmerged `staging` Features Absent in Live Production:** `/admin` returns `HTTP 404` (`admin.tsx` CRM UI lives only on local `staging`), legacy redirect paths `/living-technology`, `/services/ai-automation`, `/ecommerce` return `HTTP 404` (`$.tsx` is not in `origin/main`), and live `/robots.txt` (`877` bytes) still runs pre-Phase-7.1 rules.

---

## 3. Live Website HTTP, TLS, SEO & Security Headers Verification

### 3.1 TLS & Redirect Enforcement
- **`covisioninfotech.com:443`:** `TLSv1.3` (`TLS_AES_128_GCM_SHA256`), Let's Encrypt `CN=YR2`, `CN=covisioninfotech.com`, valid `Nov 16 11:48:00 2026 GMT` through `Feb 14 11:47:59 2027 GMT` (**`54` days remaining**), `authorized: true`.
- **`www.covisioninfotech.com:443`:** `TLSv1.3`, Let's Encrypt `CN=YR1`, returns `HTTP 308` -> `https://covisioninfotech.com/`.
- **`http://covisioninfotech.com/`:** Returns `HTTP 308` -> `https://covisioninfotech.com/`.

### 3.2 Edge Security Headers Observed Globally (`apps/web/vercel.json`)
Observed on live `200`, `404`, and API responses:
- `strict-transport-security: max-age=63072000; includeSubDomains; preload`
- `content-security-policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: blob:; font-src 'self' data:; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'`
- `x-frame-options: SAMEORIGIN`
- `x-content-type-options: nosniff`
- `referrer-policy: strict-origin-when-cross-origin`
- `permissions-policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`

### 3.3 Public Routes, API & Asset Probe Summary

| Path | HTTP Status | Bytes | Observations & SEO / JSON-LD Status |
| :--- | :--- | :--- | :--- |
| `/` | `200` | `763,113` | SSR OK; `Organization` + `WebSite` JSON-LD (`0` errors, no `AggregateRating`); `0` analytics tags (`gtag`/`plausible`/`matomo`/`vercel`: false); `gscMeta: []` |
| `/services` | `200` | `407,204` | Canonical `https://covisioninfotech.com/services`, `BreadcrumbList` JSON-LD |
| `/services/software-engineering` | `200` | `372,287` | Canonical set, `Service` + `BreadcrumbList` JSON-LD |
| `/saas` | `200` | `380,083` | Canonical set, `BreadcrumbList` JSON-LD |
| `/saas/multi-tenant-crm` | `200` | `127,377` | Canonical set, `SoftwareApplication` + `FAQPage` + `BreadcrumbList` JSON-LD |
| `/saas/enterprise-hrms-ats` | `200` | `125,266` | Canonical & title verified |
| `/saas/wealthfound` | `200` | `120,668` | Canonical set, `SoftwareApplication` + `FAQPage` + `BreadcrumbList` JSON-LD |
| `/ai` | `200` | `571,652` | Canonical set, `BreadcrumbList` JSON-LD |
| `/living-tech` | `200` | `662,441` | Canonical `https://covisioninfotech.com/living-tech` |
| `/clients`, `/case-studies`, `/case-studies/{novapay-global,puma-omnichannel,aura-health-ai}` | `200` | `148k–473k` | Canonical & snapshot CMS content rendered cleanly |
| `/about`, `/careers`, `/industries`, `/security`, `/contact`, `/legal/privacy-policy` | `200` | `296k–570k` | `/contact` serves `ContactPage` + `BreadcrumbList` JSON-LD; `/about` serves `FAQPage` |
| `/insights`, `/blog`, `/blog/living-technology-tanstack-start-poc`, `/videos`, `/resources` | `200` | `61k–89k` | Canonical & snapshot CMS articles/lists rendered cleanly |
| `/sitemap.xml` | `200` | `5,032` | `application/xml`; **`34` `<loc>` URLs** (staging Phase 7/7.1 has `35`) |
| `/robots.txt` | `200` | `877` | `text/plain`; **`12` pre-Phase-7.1 groups** allowing `GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `CCBot`, listing `anthropic-ai`, omitting `/admin/` disallow |
| `/.well-known/security.txt` | `200` | — | `text/plain; charset=utf-8` |
| `/assets/index-CRF3QL-f.js` | `200` | `784,052` | `application/javascript`, `immutable`, `x-vercel-cache: HIT` |
| `/fonts/fonts.css` | `200` | `22,795` | `text/css; charset=utf-8`, `immutable` |
| `/cms-media/images_hero_architectural_light_backdrop_2k.webp` | `200` | `72,568` | `image/webp` served from static assets |
| `/cms-media/product_crm_editorial.jpg` | `200` | — | `image/jpeg` served from static assets |
| `/api/health` | `200` | `551` | `static-snapshot`, `covision_app: unconfigured`, `cms: snapshot`, **`mail: zoho-smtp`** |
| `/api/ready` | `503` | `184` | `not_ready` (`covision_app.up: false`, `tableCount: 0`, `cms.up: false`) |
| `/api/admin/leads` (unauth GET) | `401` | — | JSON `{"ok":false,"error":{"code":"UNAUTHORIZED"}}` — fails closed before DB query |
| `/admin`, `/saas/cocommerce`, `/services/ai-automation`, `/living-technology`, `/ecommerce`, `/llms.txt`, `/google2b2e9f12f4167f19.html`, `/nonexistent-phase81-audit-probe` | `404` | `52,700` | HTTP `404` returned; `<meta name="robots">` is `null` on HTML 404 (pre-Phase-7) |

---

## 4. Zoho SMTP Verification & Production Mail Architecture

| Attribute | Local Staging (`.env.staging` + `covision_poc_worker`) | Actual Production (`https://covisioninfotech.com`) | Verification / Classification |
| :--- | :--- | :--- | :--- |
| **Provider Mode Reported** | `logging-stub` (`MAIL_PROVIDER=logging-stub`) | **`zoho-smtp`** (`GET /api/health` -> `"dependencies":{"mail":"zoho-smtp"}`) | Verified on live `/api/health` |
| **Credential Presence (`SMTP_USER`, `SMTP_PASS`)** | Empty (`SMTP_USER=`, `SMTP_PASS=[EMPTY]`) | **Present & Non-Empty** (`origin/main` `getMailTransport()` only returns `SmtpMailTransport` when `readSmtpEnvConfig()` finds both `SMTP_USER` and `SMTP_PASS`) | Verified indirectly via `/api/health` + `origin/main` code |
| **SMTP Host / Port / TLS Settings** | `smtp.zoho.in`, `465`, `secure: true`, `requireTLS: true`, `10s/10s/15s` timeouts | **Unknown exact env values** (code defaults to `smtp.zoho.in` if `@zohomail.in` else `smtp.zoho.com`, `port: 465`, `secure: true`, `10s/10s/15s` timeouts; `origin/main` lacks Phase 6.1 `requireTLS` & retry helper) | **`Unable to Verify`** internal Vercel env overrides without auth |
| **Delivery Execution Path** | `PostgreSQL notification_outbox` + `notification-worker` (`FOR UPDATE SKIP LOCKED`, exponential backoff, dead-letter, `notification_logs`) | **Inline synchronous HTTP request path** inside `POST /api/leads` and `POST /api/newsletter` (because `DATABASE_URL` / `APP_DATABASE_URL` are unset) with process-local rate limit | Verified in `origin/main:apps/web/src/routes/api/{leads,newsletter}.ts` |
| **Live SMTP Auth & Inbox Delivery** | Blocked (mock SMTP unit tests pass cleanly; no real creds in `.env.staging`) | **Not Executed / Unverified** (Zero test emails permitted during Phase 8.1 audit; no Vercel runtime logs accessible) | **`Configured — Delivery Not Independently Verified`** |
| **Domain Email Auth DNS (`covisioninfotech.com`)** | Local `.invalid` / `no-reply@covisioninfotech.com` staging placeholders | `MX`: `0 smtp.secureserver.net`, `10 mailstore1.secureserver.net`; `TXT`: `"v=spf1 include:secureserver.net -all"`; `_dmarc`: `p=quarantine`; `zoho._domainkey` & `zmail._domainkey`: `ENOTFOUND` | **Verified DNS Observation** — If Zoho sends `From: ...@covisioninfotech.com`, strict `-all` SPF without `include:zoho.in` / DKIM risks quarantine; if sending as `@zohomail.in`, SPF resolves against `zohomail.in` |

---

## 5. Production Security Configuration Assessment

- **Runtime Mode:** Vercel serverless deployment builds and serves optimized Nitro production artifacts (`apps/web/vercel.json` headers + Node `v24.24.0`). Exact `NODE_ENV` value inside Vercel runtime cannot be directly printed without Vercel Dashboard access (`Unable to Verify`), though optimized `.output` bundling and headers match production mode.
- **Fail-Closed & RBAC Checks:**
  - Unauthenticated `GET /api/admin/leads` cleanly fails closed with `HTTP 401` (`UNAUTHORIZED`) before hitting PostgreSQL.
  - `/admin` UI returns `HTTP 404` because Phase 6 Admin CRM (`admin.tsx`) is not deployed on `origin/main`.
  - Unauthenticated/DB-less hazard in `origin/main`: `apps/web/src/server/db/security-helpers.ts` retains `FALLBACK_PEPPER = 'covision-app-local-dev-hash-pepper'` without fail-closed startup enforcement (`POST /api/leads` and `POST /api/newsletter` invoke `hashIpAddress(rawIp)` directly in production without PostgreSQL). Exact `APP_HASH_PEPPER` presence in Vercel env is `Unable to Verify`.
- **HTTPS, Cookies & Headers:** HTTPS/TLSv1.3 (`YR2`), HSTS preload (`max-age=63072000; includeSubDomains; preload`), CSP, `X-Frame-Options: SAMEORIGIN`, and `nosniff` are active in production (`http://` & `www.` issue `308` permanent redirects). Cookie flags (`HttpOnly; SameSite=Strict; Secure`) in `origin/main` `auth-service.ts` are bypassed while no database/admin session backend is connected.
- **Ports, Databases, MinIO, Worker, Backups & Container Privileges:** Managed Vercel serverless runtime exposes no Postgres (`covision_app: unconfigured`), no MinIO (`covision-media` served as static assets from Vercel CDN), no Docker daemon containers, and no background notification worker. Consequently, PostgreSQL access restrictions, MinIO ACLs, container non-root privileges, and VPS backup jobs do **not** run in the active Vercel deployment, **leaving production without database persistence or automated database backups**.
