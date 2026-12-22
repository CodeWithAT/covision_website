# Phase 8 — Enterprise System Inventory & Topology

> **Audit Branch:** `staging` | **Date:** 2026-12-22<br>
> **Scope:** Complete monorepo inventory of `covision_website` across application runtimes, databases, containers, reverse proxies, object storage, background worker, CRM, authentication, mail, analytics, and SEO/crawler configuration.

---

## 1. Platform Component Inventory

| Component | Path / Artifact | Technology & Version | Primary Role | Port / Network Boundary |
| :--- | :--- | :--- | :--- | :--- |
| **Public Web & Operations SSR App (`web`)** | `apps/web/` | Node.js `v24.23.0`, TanStack Start (`@tanstack/react-start` `1.170.0`), React `19.3.1`, Vite `8.4.x`, Nitro `node-server`, Drizzle ORM `0.45.4` | Public SSR website, `/admin` CRM UI, `/api/*` endpoints, `/sitemap.xml`, `/robots.txt`, `/preview/*`, IndexNow webhook | Container `:3000` (`127.0.0.1:3000` staging, Docker bridge only in prod behind Caddy) |
| **Headless CMS (`cms`)** | `apps/cms/` | Next.js standalone + Payload CMS `3.x`, Lexical Editor, Sharp, S3 storage adapter | Editorial authoring, draft workflows, live preview token minting, media uploads, webhooks | Container `:3001` (`127.0.0.1:3001` staging, TLS behind Caddy in prod) |
| **Shared Contracts Package** | `packages/shared/` (`@covision/shared`) | TypeScript + Zod schemas (`contracts.ts`, `security.ts`, `routing.ts`) | Schema validation, XSS-safe JSON-LD serialization, URL sanitization, slug normalization | Workspace source import into `apps/web` |
| **Notification Worker (`notification-worker`)** | `apps/web/.output/worker/index.mjs` (`worker-runner.ts`, `outbox-worker.ts`) | Node.js `24` standalone daemon + `pg` + `nodemailer` | Polls `notification_outbox` (`FOR UPDATE SKIP LOCKED`), sends Zoho SMTP mail, retries w/ exponential backoff, records heartbeats | Internal worker; `:3002/healthz` HTTP health probe (`covision_poc_net` / `covision_net` internal only) |
| **PostgreSQL Cluster (`postgres`)** | `infra/postgres/init-databases.sql`, `drizzle/` | `postgres:17-alpine` | Hosts isolated `covision_cms` (`185` tables, `cms_role`), `covision_app_staging` (`13` tables, `app_role`), legacy `covision_app` (`140` outbox records) | Container `:5432` (`127.0.0.1:54325` staging host loopback; Docker-internal only in prod) |
| **Object Media Storage (`minio`)** | `cgr.dev/chainguard/minio:latest` | S3-compatible object store (`bucket: covision-media`) | Stores Payload CMS uploaded media & generated responsive thumbnails (`400x250`, `1200x630`) | Container `:9000` (API) & `:9001` (Console); loopback in staging |
| **Reverse Proxy (`caddy`)** | `Caddyfile.poc` / `infra/docker/Caddyfile` | `caddy:2-alpine` | Public TLS termination, gzip/zstd compression, security headers, reverse proxy to `web:3000` & `cms:3001` | `:8080`/`:8081` staging loopback; `:80`/`:443` public in prod |
| **Admin Operations CRM (`/admin`)** | `apps/web/src/routes/admin.tsx`, `server/admin/*` | React + REST API endpoints (`requireAdminPermission`) | Lead pipeline, internal notes, follow-ups, newsletter export, outbox monitoring, RBAC users, Search & Analytics, audit logs | Same web runtime (`/admin` + `/api/admin/*`) |
| **Analytics & Telemetry** | `apps/web/src/lib/analytics.ts`, `api/telemetry.ts`, `0003` | Consent + GPC/DNT-gated first-party PostgreSQL (`analytics_events`) + optional single Plausible SDK | Zero-PII conversion tracking, deduplication, RUM Core Web Vitals, optional Plausible analytics | `/api/telemetry` -> `covision_app` (`analytics_events`) |
| **SEO & AI Crawler Controls** | `seo.ts`, `sitemap[.]xml.ts`, `robots[.]txt.ts`, `indexnow.ts` | SSR `<head>`, Schema.org JSON-LD, XML sitemap, `IndexNow`, Phase 7.1 `robots.txt` | Canonical/OG/Twitter tags, `301` redirects (`$.tsx`), `404` `noindex`, `14` crawler groups, IndexNow ping on publish | Public SSR routes + `api.indexnow.org` outbound HTTPS |
| **Legacy Static Root App (Preserved)** | `src/`, `index.html`, `public/` | Legacy Vite static SPA | Untouched baseline code preserved per repo rules (`main` untouched) | Not served in Phase 5–8 Docker stack |

---

## 2. Database & Persistent Volume Topology

### Live Staging Databases Inspected (`postgres:17-alpine`)
- **`covision_cms`** (Owner: `cms_role`, size `~33.3 MB`, `185` tables, `4` applied Payload migrations ending `20261221_120000_phase6_2_saas_slug_reconciliation`): Payload CMS collections, globals, versions, media metadata, users.
- **`covision_app_staging`** (Owner: `app_role`, size `~9.3 MB`, `13` tables, `4` Drizzle migrations `0000`–`0003`): `leads`, `lead_status_history`, `lead_notes`, `newsletter_subscriptions`, `notification_outbox`, `notification_logs`, `worker_heartbeats`, `admin_users`, `admin_sessions`, `audit_logs`, `idempotency_records`, `rate_limit_buckets`, `analytics_events`.
- **`covision_app`** (Owner: `app_role`, size `~10.1 MB`): Preserved historical snapshot database (`140` outbox records: `124` pending, `16` sent) — strictly isolated from staging/prod worker traffic.

### Persistent Docker Volumes
- `poc_pg_data` (staging) / `pg_data` (prod blueprint) -> `/var/lib/postgresql/data`
- `poc_minio_data` (staging) / `minio_data` (prod blueprint) -> `/data`
- `poc_caddy_data`, `poc_caddy_config` / `caddy_data`, `caddy_config` -> ACME certificates & Caddy state

---

## 3. Environment Variable Contract Inventory

| Category | Variables Required / Supported | Notes & Exposure |
| :--- | :--- | :--- |
| **PostgreSQL** | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `CMS_DATABASE_URL`, `APP_DATABASE_URL`, `PG_POOL_MAX` | Separate databases & roles (`cms_role` vs `app_role`) |
| **CMS Auth & Storage** | `PAYLOAD_SECRET`, `PAYLOAD_DB_PUSH` (`false` in prod), `CMS_INTERNAL_URL`, `PUBLIC_CMS_URL`, `CMS_SERVICE_EMAIL`, `CMS_SERVICE_PASSWORD`, `MINIO_*` | `PAYLOAD_SECRET` must never fall back in prod (`P8-HIGH-03`) |
| **Web Security & Webhooks** | `APP_HASH_PEPPER`, `CMS_WEBHOOK_SECRET`, `CMS_PREVIEW_SECRET`, `PUBLIC_WEB_URL`, `CMS_STATIC_FALLBACK` (`false` in VPS prod) | All server-only secrets; never bundled into `.output/public` |
| **Mail & Worker** | `MAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_REQUIRE_TLS`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `LEADS_NOTIFICATION_EMAIL`, `OUTBOX_INLINE_DISPATCH`, `OUTBOX_POLL_INTERVAL_MS`, `OUTBOX_BATCH_SIZE`, `OUTBOX_LOCK_TIMEOUT_SECONDS`, `WORKER_HEALTH_PORT` | Staging runs `logging-stub`; prod requires verified Zoho credentials (`P8-CRIT-01`) |
| **SEO, Crawlers & Analytics** | `CANONICAL_BASE_URL`, `INDEXNOW_KEY`, `INDEXNOW_ENABLED`, `ALLOW_AI_TRAINING_CRAWLERS`, `ALLOW_GPTBOT_TRAINING`, `ALLOW_CLAUDEBOT_TRAINING`, `ALLOW_APPLEBOT_EXTENDED_TRAINING`, `ALLOW_GOOGLE_EXTENDED_TRAINING`, `ALLOW_CCBOT_TRAINING`, `VITE_GSC_VERIFICATION`, `VITE_PLAUSIBLE_DOMAIN`, `VITE_GA_MEASUREMENT_ID` | Training toggles default `false`; build-time `VITE_*` variables require container rebuild when changed |

---

## 4. Inventory Findings Summary

| ID | Severity | Component | Finding Summary | External Dependency |
| :--- | :--- | :--- | :--- | :--- |
| `P8-MED-03` | Medium | `apps/cms/`, `.github/workflows/ci.yml` | `apps/cms` lacks `package-lock.json` (`npm audit` returns `ENOLOCK`); CI specifies Node `22` while `apps/web` requires `>=24.22.3`. Recommended: commit lockfile, use `npm ci`, align CI Node `24`. Status: Open. | No |
| `P8-INFO-01` | Informational | `covision_app`, `docs/staging-release-and-recovery-sop.md` | Legacy `covision_app` (`140` outbox records) remains isolated; pre-Phase-6 Vercel SOP references `10` tables instead of current `13`-table VPS topology (superseded by Phase 8 docs). Status: Verified. | No |
