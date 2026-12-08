# Phase 2 POC Architecture Report

**Branch:** `feat/tanstack-start-poc`  
**Status:** Verified Local Docker Compose Stack (`5` long-running services + `1` init job)  
**Scope:** Local Proof of Concept only (Zero changes to `src/`, `main`, Vercel, or GoDaddy DNS)

---

## 1. Verified Topology Overview

The Phase 2 POC isolates the public **TanStack Start SSR** web application from the **Payload CMS 3** administrative plane, enforcing strict PostgreSQL database separation, S3-compatible object media storage via MinIO, and single-origin/reverse-proxy routing through Caddy.

```mermaid
flowchart LR
  User["Browser / Crawler"] -->|":8080"| Caddy["Caddy 2 Reverse Proxy"]
  Admin["CMS Editor Browser"] -->|":8081"| Caddy

  Caddy -->|"http://web:3000"| Web["TanStack Start SSR (Node 24)"]
  Caddy -->|"http://cms:3001"| CMS["Payload CMS 3 + Next.js 16 (Node 24)"]

  Web -->|"app_role -> covision_app"| PG[("PostgreSQL 17 Alpine")]
  CMS -->|"cms_role -> covision_cms"| PG

  Web -->|"Internal REST + JWT"| CMS
  CMS -->|"HMAC-SHA256 Webhook"| Web
  CMS -->|"S3 SDK (covision-media)"| MinIO["Chainguard MinIO S3"]
  BrowserMedia["Media Requests"] -->|":9000 Direct / :8081 Proxy"| MinIO
```

---

## 2. Deployed Service Matrix (Verified in [docker-compose.poc.yml](file:///d:/office/days/covision_website/docker-compose.poc.yml))

| Container | Image / Base | Runtime | Internal / Host Ports | Persistent Storage | Non-Root User |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `covision_poc_postgres` | `postgres:17-alpine` | PostgreSQL 17 | `5432` -> `127.0.0.1:54322` | `poc_pg_data` | `postgres` (official alpine) |
| `covision_poc_minio_prep` | `alpine:3.21` | One-shot chown helper (`UID 65532`) | None | `poc_minio_data` | Init exits cleanly (`0`) |
| `covision_poc_minio` | `cgr.dev/chainguard/minio:latest` | Distroless MinIO S3 | `9000` (S3), `9001` (Console) | `poc_minio_data` | `65532` (distroless) |
| `covision_poc_cms` | `./poc/cms` (`node:24-bookworm-slim`) | Node `v24.23.0` / Next `16.4.6` / Payload `3.94.2` | `3001` (`127.0.0.1:3001`) | None (stateless) | `nextjs` (`uid=1001`) |
| `covision_poc_web` | `./poc/web` (`node:24-bookworm-slim`) | Node `v24.23.0` / TanStack Start `1.170.0` / Nitro `3.0.261103-rc` | `3000` (`127.0.0.1:3000`) | None (stateless) | `webuser` (`uid=1001`) |
| `covision_poc_caddy` | `caddy:2-alpine` | Caddy v2 (`auto_https off` locally) | `8080` (`web`), `8081` (`cms`) | `poc_caddy_data`, `poc_caddy_config` | Caddy process |

---

## 3. Framework & Runtime Findings Verified During Implementation

### 3.1 Decoupled TanStack Start (`poc/web`)
- **Framework Confirmation:** Runs genuine **TanStack Start `1.170.0`** + **TanStack Router `1.170.46`** + **Nitro `3.0.261103-rc`** (`preset: node-server`), bundled cleanly for production `.output/server/index.mjs`.
- **Route & Server Architecture:**
  - [__root.tsx](file:///d:/office/days/covision_website/poc/web/src/routes/__root.tsx) renders complete SSR shell (`<!DOCTYPE html>`, meta tags, stylesheet `/assets/app-*.css`).
  - [index.tsx](file:///d:/office/days/covision_website/poc/web/src/routes/index.tsx) executes `getHomePocDataFn` server-side via `createServerFn({ method: 'GET' })`, querying published CMS articles and `covision_app` DB health.
  - [blog.$slug.tsx](file:///d:/office/days/covision_website/poc/web/src/routes/blog.$slug.tsx) renders full article HTML server-side via [LexicalRenderer.tsx](file:///d:/office/days/covision_website/poc/web/src/components/LexicalRenderer.tsx), injects per-article `<title>`, `<meta name="description">`, OpenGraph, canonical URL, and `BlogPosting` JSON-LD, and sets HTTP `404` + `throw notFound()` on missing or draft slugs.
  - [preview.articles.$slug.tsx](file:///d:/office/days/covision_website/poc/web/src/routes/preview.articles.$slug.tsx) validates `CMS_PREVIEW_SECRET` via timing-safe comparison before authenticating with the internal `service` account to load draft records (`401` on invalid secret), integrating `@payloadcms/live-preview-react` `useLivePreview`.
  - [cms-revalidate.ts](file:///d:/office/days/covision_website/poc/web/src/routes/api/webhooks/cms-revalidate.ts) verifies `HMAC-SHA256` + 300s timestamp window, invalidates server cache in [cms-client.ts](file:///d:/office/days/covision_website/poc/web/src/server/cms-client.ts), and writes audit entries to `covision_app.poc_audit_logs`.
  - [sitemap[.]xml.ts](file:///d:/office/days/covision_website/poc/web/src/routes/sitemap%5B.%5Dxml.ts) streams dynamic XML strictly for `_status === 'published'` articles.

### 3.2 Payload CMS 3 (`poc/cms`)
- **Production Schema Migrations Required:** Verified inside `/app/node_modules/@payloadcms/db-postgres/dist/connect.js` (lines 115–125) that Payload `3.94.2` explicitly skips `pushDevSchema` whenever `NODE_ENV === 'production'`. We generated an initial migration ([20261202_101520_initial_schema.ts](file:///d:/office/days/covision_website/poc/cms/src/migrations/20261202_101520_initial_schema.ts)) and wired `prodMigrations: migrations` inside [payload.config.ts](file:///d:/office/days/covision_website/poc/cms/src/payload.config.ts), enabling automatic clean boot migrations (`Migrated in 311ms`).
- **Next.js 16 vs Payload Type Bridge:** Next.js `16.4.6` optional catch-all route `[[...segments]]` expects `segments?: string[]` and `undefined`-allowing `searchParams`, whereas `@payloadcms/next/views` requires `segments: string[]`. Resolved without type assertions via [payload-route-args.ts](file:///d:/office/days/covision_website/poc/cms/src/lib/payload-route-args.ts).
- **Object Storage & Distroless MinIO Adaptation:** Because upstream `minio/minio` and `minio/mc` Docker Hub tags returned `pull access denied`, the POC switched to `cgr.dev/chainguard/minio:latest` (distroless, no shell, UID `65532`) paired with `minio-prep` volume permission initialization and automated S3 bucket + public-read bucket policy provisioning (`ensureMinioBucket()` in [payload.config.ts](file:///d:/office/days/covision_website/poc/cms/src/payload.config.ts)) via `@aws-sdk/client-s3`.

---

## 4. Database & Data Isolation Architecture

Configured in [init-databases.sql](file:///d:/office/days/covision_website/infra/postgres/init-databases.sql) and [db.ts](file:///d:/office/days/covision_website/poc/web/src/server/db.ts):

1. **`covision_cms` (Owned by `cms_role`):** Holds all 11 Payload tables (`users`, `users_sessions`, `media`, `articles`, `_articles_v`, `payload_migrations`, `payload_locked_documents`, `payload_locked_documents_rels`, `payload_preferences`, `payload_preferences_rels`, `payload_kv`).
2. **`covision_app` (Owned by `app_role`):** Holds application-owned transactional tables (`poc_audit_logs`, Drizzle ORM schema). Future lead submissions (`enquiries`) and newsletter/telemetry data live strictly here.
3. **`PUBLIC` CONNECT Revoked:** Neither role can connect to the other's database (`FATAL: permission denied for database ...`), preventing accidental cross-domain joins or shared credentials.

---

## 5. Known Architectural Limitations & Environment Observations

| Observation | Status | Phase 3 Action |
| :--- | :--- | :--- |
| Local host Node `v22.13.1` fails `payload@3.94.2` engine constraint (`^22.23.5 \|\| ^24.22.3`); containers run Node `v24.23.0` (`node:24-bookworm-slim`). | **Verified Fact** | Standardize CI and developer `.nvmrc` on Node 24 LTS (`24.22.3+`). |
| Initial BuildKit metadata lookup hit transient `x509` TLS failure on Windows Docker Desktop until `node:24-bookworm-slim` was pre-pulled via `docker pull`. | **Verified Fact** | Pre-pull / cache base images in CI runners or pin digest in internal registry. |
| `@payloadcms/live-preview` client `mergeData()` issues browser `POST` (`credentials: 'include'`) with `X-Payload-HTTP-Method-Override: GET` to `serverURL`. When cross-site cookies are blocked on separate domains, draft fields are omitted in client merges unless proxied or same-site HTTPS cookies are configured. | **Verified Fact** | Use same-site subdomain (`cms.covisioninfotech.com` / `covisioninfotech.com`) or proxy merge handler through TanStack Start `serverFn` in Phase 3. |
| `Caddyfile.poc` + `preview.articles.$slug.tsx` both append `X-Robots-Tag: noindex, nofollow`, producing a duplicated header value (`noindex, nofollow, noindex, nofollow`). | **Minor Defect** | Keep `X-Robots-Tag` in Caddy or TanStack handler only (prefer app handler + Caddy fallback conditional). |
| `poc/cms` currently copies full `node_modules` (`1.76 GB` image size). | **Optimization Opportunity** | Enable Next.js `output: 'standalone'` in Phase 3 to cut CMS image size below `350 MB`. |
