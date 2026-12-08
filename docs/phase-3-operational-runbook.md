# Phase 3 Operational Runbook — CoVision Platform

**Scope:** Local Docker verification stack and containerized deployment procedures for `covision_poc_web`, `covision_poc_cms`, `postgres`, `minio`, and `caddy`.

---

## 1. Environment & Secret Management

Never commit `.env.poc` (gitignored via `.gitignore`). Use `.env.poc.example` as the template for local or staging environments:

- **Databases:** Separate credentials and roles (`CMS_DATABASE_URL` with `cms_role` -> `covision_cms`; `APP_DATABASE_URL` with `app_role` -> `covision_app`).
- **Signing Keys (32+ bytes hex/random):**
  - `PAYLOAD_SECRET`
  - `CMS_PREVIEW_SECRET`
  - `CMS_WEBHOOK_SECRET`
  - `APP_HASH_PEPPER` (optional override; falls back cleanly to server secret)
- **Storage Configuration (S3-Compatible):**
  - `STORAGE_PROVIDER` (`minio-poc`, `s3`, or `r2-s3`)
  - `STORAGE_ENDPOINT` / `MINIO_ENDPOINT`
  - `STORAGE_BUCKET` / `MINIO_BUCKET`
  - `STORAGE_REGION`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY`, `STORAGE_PUBLIC_BASE_URL`

---

## 2. Database Operations (`covision_app` & `covision_cms`)

### Application DB (`poc/web`)
- **Generate new SQL migration after schema edit:**
  ```powershell
  Set-Location poc/web
  npx.cmd drizzle-kit generate --name <migration_name>
  ```
  Always author a matching down script in `poc/web/drizzle/down/<tag>.down.sql`.
- **Apply pending migrations:**
  ```powershell
  $env:DATABASE_URL="postgresql://app_role:...@127.0.0.1:54322/covision_app"
  npm.cmd --prefix poc/web run db:migrate
  ```
- **Rollback latest migration:**
  ```powershell
  $env:DATABASE_URL="postgresql://app_role:...@127.0.0.1:54322/covision_app"
  npm.cmd --prefix poc/web run db:rollback
  ```

### Payload CMS DB (`poc/cms`)
- **Create migration diff against PostgreSQL (`PAYLOAD_DB_PUSH=false`):**
  ```powershell
  docker run --rm -u 0 --env-file .env.poc -e PAYLOAD_DB_PUSH=false --network covision_website_covision_poc_net -v D:/office/days/covision_website/poc/cms/src:/app/src covision_website-cms:latest sh -c "npx payload migrate:create <name> --force-accept-warning && npm run generate:importmap && npm run generate:types && npm run typecheck"
  ```
- Production containers run `NODE_ENV=production` with `prodMigrations: migrations`, executing pending migrations automatically on boot.

---

## 3. Starting, Building & Monitoring the Stack

- **Start / rebuild containers:**
  ```powershell
  docker compose --env-file .env.poc -f docker-compose.poc.yml up --build -d
  ```
- **Inspect health & readiness endpoints:**
  - Public SSR Liveness: `GET http://localhost:8080/api/health`
  - Public SSR Deep Readiness (checks `>=10` PG tables + CMS + Storage): `GET http://localhost:8080/api/ready`
  - CMS DB + Storage Readiness: `GET http://localhost:8081/healthz`
  - Caddy validation: `docker exec covision_poc_caddy caddy validate --config /etc/caddy/Caddyfile`
- **Process Notification Outbox:** Trigger batch processing via authenticated `POST /api/admin/outbox` (`super_admin` or `admin` session) or check queue metrics via `GET /api/admin/outbox`.

---

## 4. Incident & Recovery Procedures

1. **Failed Notification / Mail Relay Outage:** Outbox jobs remain durable in `notification_outbox` with exponential backoff (`15s` base up to `1h`) and transition to `dead_letter` after `max_attempts`. Inspect `notification_logs` by `correlation_id`, restore relay config, and reset `status = 'pending', attempt_count = 0, next_attempt_at = NOW()` on affected rows.
2. **Stale Cache After CMS Update:** Trigger `POST /api/webhooks/cms-revalidate` with valid HMAC signature or restart `web` (bounded LRU TTL is `60s`).
3. **Preview Session Compromised / Stuck:** Call `POST /api/preview/exit` or truncate expired `preview_session` rows in `covision_app.idempotency_records`.
