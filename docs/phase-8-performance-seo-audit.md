# Phase 8 — Performance, Monitoring & SEO Readiness Audit

> **Measurement Boundary:** Live staging telemetry below reflects **local Docker staging (`http://localhost:8080`)** with cold/warm container caches on desktop (`1440x900`) and mobile (`390x844`). **Local Chromium metrics are strictly separate from public WAN PageSpeed Insights and Chrome User Experience Report (CrUX) field data.**

---

## 1. Audited Runtime Performance & Caching

- **SSR & Content Cache Health (`/api/health` observed live):**
  - `covision-web-poc` reported `status: "healthy"`, `content` bounded LRU cache at `70` entries (`maxEntries: 350`, `ttlMs: 60000`, `1290` cache hits vs `71` misses -> `94.8%` cache hit rate during staging crawl).
  - Payload CMS health probe returned `database: ok`, `storage: ok` (`minio:9000`, `covision-media`, latency `2 ms`).
- **Local Staging Chromium Measurements (Latest Post-Phase-7.1 Run):**
  - **Desktop (`1440x900`):** `LCP = 812 ms`, `CLS = 0`, `measuredInpMs = 112 ms` (`6` discrete interactions, `durationThreshold: 16ms`), `TTFB = 43 ms`, `DOMContentLoaded = 411 ms`, `jsTransferBytes = 293,059`, `cssTransferBytes = 23,381`, `0 px` horizontal overflow.
  - **Mobile (`390x844`):** `LCP = 748 ms`, `CLS = 0`, `INP = Not measured` (passive load without synthetic touch interactions), `TTFB = 39 ms`, `DOMContentLoaded = 412 ms`, `0 px` horizontal overflow.
- **Image Optimization, Lazy Loading & Accessibility Basics:**
  - `SafeMediaImage.tsx` renders `loading={priority ? 'eager' : 'lazy'}`; homepage Chromium inspection recorded `12` `<img>` nodes (`11` lazy-loaded, `0` missing `alt`, `0` broken images), zero `"undefined"` body text, skip-to-content link, reduced-motion respect (`MotionConfig reducedMotion="user"`), and zero WCAG paste-blocking (`onPaste` check passed across `roadmap-full-compliance.unit.test.ts`).

---

## 2. SEO & AI Search Integrity Verification

- `24/24` audited public routes served `HTTP 200` with unique `<title>`, descriptions, `https://covisioninfotech.com/...` canonicals, OG/X tags, and valid JSON-LD (`0` parse errors, `0` `AggregateRating`/`Review` claims).
- `/sitemap.xml`: `HTTP 200`, `35` unique URLs, `21` `<lastmod>`, zero `cocommerce` / `internal-*` drafts / `/admin` / `#` fragments.
- `/robots.txt`: `HTTP 200`, `14` unique crawler groups (`0` duplicates, obsolete `anthropic-ai` excluded); blocks `GPTBot`, `ClaudeBot`, `Applebot-Extended`, `Google-Extended`, `CCBot`; excludes `/admin`, `/admin/`, `/api/`, `/preview/`.
- `3` HTTP `301` redirects verified (`/living-technology -> /living-tech`, `/ecommerce -> /ai`, `/ecommerce-suite -> /ai`); `3` retired/missing paths returned `HTTP 404` with `noindex, nofollow`.

---

## 3. Monitoring & Performance Findings Register

### `P8-MED-04` — Production Uptime Workflow (`.github/workflows/uptime-monitor.yml`) Has Stale Assertions
- **Severity:** Medium
- **Affected component:** `.github/workflows/uptime-monitor.yml` (lines 22, 34), `apps/web/src/routes/api/health.ts`.
- **Evidence:** `uptime-monitor.yml` asserts `health.dependencies?.mail !== "zoho-smtp"` (whereas `/api/health` lines 55–57 return only `{ dependencies: { cms: "up" } }` when PostgreSQL is configured) and probes `/saas/cocommerce` (retired draft slug now returning HTTP `404` after Phase 6.2 reconciliation).
- **Recommended correction:** Update `uptime-monitor.yml` to probe `/saas/multi-tenant-crm`, `/saas/enterprise-hrms-ats`, `/saas/wealthfound`, `/api/ready`, and expose non-secret `dependencies.mail` cleanly in `/api/health` (or dedicated internal worker health check).
- **Verification status:** Open (verified by reading `uptime-monitor.yml` vs live `/api/health`).
- **External approval / credentials required:** No.

### `P8-MED-05` — CMS Helper Fetches Missing `AbortController` Timeouts (`cms-client.ts` & `/api/ready`)
- **Severity:** Medium
- **Affected component:** `apps/web/src/server/cms-client.ts` (lines 125–218), `apps/web/src/routes/api/health.ts` (line 42), `apps/web/src/routes/api/ready.ts` (line 42).
- **Evidence:** `content-api.ts` implements `8500ms` timeouts (`line 152`), whereas `cms-client.ts`, `/api/health`, and `/api/ready` invoke `fetch(...)` without timeout cancellation. If Payload CMS stalls under heavy load, Node worker sockets can queue up indefinitely.
- **Recommended correction:** Pass `signal: AbortSignal.timeout(5000)` to all CMS `fetch` calls in `cms-client.ts`, `api/health.ts`, and `api/ready.ts`.
- **Verification status:** Open.
- **External approval / credentials required:** No.

### `P8-LOW-01` — Client Shared JS Chunk Exceeds 500 kB Vite Threshold
- **Severity:** Low
- **Affected component:** `apps/web/vite.config.ts`, `.output/public/assets/index-*.js`.
- **Evidence:** Vite client production build emitted chunk size warning (`790.13 kB` raw / `242.53 kB` gzip for shared `index-*.js`), though gzipped transfer on desktop stayed at `293,059` bytes with `LCP = 812 ms` locally.
- **Recommended correction:** Split non-critical visualization/animation libraries (`framer-motion`, `d3`) into separate manual chunks via Vite/Rolldown `codeSplitting` before optimizing slow-3G mobile PageSpeed Insights post-launch.
- **Verification status:** Open.
- **External approval / credentials required:** No.

---

## 4. Recommended Zero-Cost Monitoring Architecture for Production VPS
1. **Liveness / Readiness:** Poll `/api/health` (`:3000`), `/api/ready` (checks `covision_app >= 12` tables + CMS + MinIO), and internal `worker:3002/healthz` via lightweight cron + GitHub Actions `uptime-monitor.yml` (once fixed per `P8-MED-04`).
2. **Database & Worker Heartbeat Alerting:** Query `worker_heartbeats.updated_at < NOW() - INTERVAL '2 minutes'` and `dead_letter` outbox counts hourly via simple shell health script + email/webhook alert (`zero extra SaaS cost`).
3. **Host Resource & Security Logging:** Cron script alerts if root disk `df -h /` exceeds `80%`, RAM swap spikes, or failed `/api/admin/auth/login` `401`/`429` counts exceed threshold in structured JSON stdout logs + `audit_logs`.
4. **Telemetry & Privacy:** Retain `first-party-only` PostgreSQL `analytics_events` + optional single external `Plausible` instance (no overlapping analytics SDKs; update CSP in `vite.config.ts`, `vercel.json`, and `infra/docker/Caddyfile` only if enabling external `plausible.io`).
