# Phase 6.2 — Staging Environment Architecture & Docker Verification

**Branch:** `staging` (unpushed; `main` untouched at `76bcb1c`; zero GoDaddy DNS or Vercel/production changes)<br>
**Active Staging Compose Topology:** [`docker-compose.poc.yml`](../docker-compose.poc.yml) paired with local gitignored override `docker-compose.staging.override.yml` and gitignored environment file `.env.staging`<br>
**Production Blueprint Reference:** [`infra/docker/docker-compose.yml`](../infra/docker/docker-compose.yml) + [`infra/docker/Caddyfile`](../infra/docker/Caddyfile)

---

## 1. Git & Secret Isolation Verification

- Updated [`.gitignore`](../.gitignore) to ignore `.env`, `.env.*` (excluding `.env.example` and `.env.poc.example`), `apps/**/.env*`, `.env.poc`, `.env.poc.local`, and `docker-compose.staging.override.yml`.
- Verified via `git check-ignore -v .env.staging docker-compose.staging.override.yml` that both local staging configuration files are ignored by Git and never committed.
- Preserved existing `.env.poc` untouched (`covision_app` database target retained intact).

---

## 2. Rebuilt & Verified 6-Service Staging Stack

Rebuilt `cms`, `web`, and `notification-worker` Docker images cleanly from workspace sources (`Node 24` runner) and started all 6 services without deleting or recreating persistent Docker volumes:

| Compose Service | Container Name | Port Mapping | Operational Role & Verified Target | Health Status |
| --- | --- | --- | --- | :---: |
| `postgres` | `covision_poc_postgres` | `127.0.0.1:54325 -> 5432` | Hosts isolated `covision_cms`, `covision_app`, and `covision_app_staging` on existing `covision_website_poc_pg_data` volume | Healthy |
| `minio` | `covision_poc_minio` | `127.0.0.1:9000-9001` | Object storage (`covision-media` bucket) on persistent `covision_website_poc_minio_data` volume | Healthy |
| `cms` | `covision_poc_cms` | `127.0.0.1:3001 -> 3001` | Payload CMS 3 + Next.js standalone (`covision_cms`, migration batch 4 applied) | Healthy |
| `web` | `covision_poc_web` | `127.0.0.1:3000 -> 3000` | TanStack Start SSR + `/admin` console (`APP_DATABASE_URL` -> `/covision_app_staging`, `CMS_STATIC_FALLBACK=false`, `OUTBOX_INLINE_DISPATCH=false`) | Healthy |
| `notification-worker` | `covision_poc_worker` | Internal `3000` / health `3002` | Standalone `.output/worker/index.mjs` (`APP_DATABASE_URL` -> `/covision_app_staging`, `MAIL_PROVIDER=logging-stub`, `OUTBOX_POLL_INTERVAL_MS=5000`, `OUTBOX_BATCH_SIZE=10`, `OUTBOX_LOCK_TIMEOUT_SECONDS=120`) | Healthy |
| `caddy` | `covision_poc_caddy` | `127.0.0.1:8080-8081` | Edge proxy routing `:8080` -> `web:3000` and `:8081` -> `cms:3001` with persistent `covision_website_poc_caddy_data` / `config` volumes | Running |

---

## 3. Environment & Security Checks

- **Redacted Compose Resolution:** Inspected `docker-compose --env-file .env.staging -f docker-compose.poc.yml -f docker-compose.staging.override.yml config --format json` and runtime `covision_poc_web` / `covision_poc_worker` environment variables confirming both services connect exclusively to `/covision_app_staging`, while `cms` connects exclusively to `/covision_cms`.
- **Health & Readiness Endpoints:**
  - `GET http://127.0.0.1:8080/api/health` -> `200` (`covision_app: "up"`, `cms: "up"`)
  - `GET http://127.0.0.1:8080/api/ready` -> `200` (`schemaMigrated: true`, `tableCount: 12`, `storage.ok: true`, `bucket: "covision-media"`)
  - `docker exec covision_poc_worker` -> `GET http://127.0.0.1:3002/healthz` -> `200` (`status: "healthy"`, `dbHealthy: true`, `provider: "logging-stub"`)
- **Client Bundle Secret Scan:** Scanned all `71` compiled browser assets inside `covision_poc_web` (`/app/apps/web/.output/public`); confirmed `0` secret matches for database credentials, salts, `PAYLOAD_SECRET`, CMS credentials, or SMTP variables.
- **Single-Owner Edge CSP Fix:** Live browser regression uncovered intersecting duplicate `Content-Security-Policy` headers from Nitro (`vite.config.ts`) and Edge Caddy (`Caddyfile.poc`), which blocked `http://localhost:8081/api/media/file/...` images in Chromium. Added `header_down -Content-Security-Policy` (plus `blob:` and `object-src 'none'`) in [`Caddyfile.poc`](../Caddyfile.poc) and [`infra/docker/Caddyfile`](../infra/docker/Caddyfile), restored single `Content-Security-Policy` emission (`count = 1`), and verified `0` CSP console errors across all tested browser routes.
