# Phase 8 — Portable Production Deployment & Cutover Plan

> **Important Notice:** No GoDaddy VPS, DNS change, or production deployment has been executed. This plan documents the **exact sequence** required once all Phase 8 Critical/High blockers (`P8-CRIT-01`, `P8-HIGH-01`..`04`) are resolved and approved.

---

## 1. Mandatory Pre-Deployment Remediation Gates (Must Close Before Cutover)

| Gate ID | Blocking Issue | Required Action Prior to Cutover | Approval / Creds Needed |
| :--- | :--- | :--- | :--- |
| **`P8-CRIT-01`** | Zoho SMTP unconfigured in staging (`logging-stub`) | Configure approved production `SMTP_USER`, `SMTP_PASS`, `MAIL_PROVIDER=zoho-smtp`, `SMTP_HOST=smtp.zoho.in`, run `verify-smtp.mjs`, send 1 verified internal test email | **Yes (Zoho App Password)** |
| **`P8-HIGH-01`** | `infra/docker/docker-compose.yml` incomplete | Sync healthchecks (`web`, `cms`, `minio`, `caddy`), `.env.production` `env_file`, `minio-prep`, resource limits, and JSON log rotation | Compose edit (`No`), `.env` (`Yes`) |
| **`P8-HIGH-02`** | `apps/web/Dockerfile` runner omits CLI dependencies | Bundle `scripts/*.mjs` into `.output/cli/*.mjs` OR include pruned production `node_modules` so `db:migrate`, `admin-cli`, and `verify-smtp` run inside Docker | No |
| **`P8-HIGH-03`** | Fallback secret defaults & static PoC DB SQL | Enforce fail-closed startup in `NODE_ENV=production` when secrets are missing; generate unique 32+ char secrets (`PAYLOAD_SECRET`, `APP_HASH_PEPPER`, `CMS_WEBHOOK_SECRET`, `CMS_PREVIEW_SECRET`, DB roles) | **Yes (Prod secret gen)** |
| **`P8-HIGH-04`** | Target VPS, DNS & Search Console pending | Provision Linux VPS (`4 vCPU / 8 GB RAM / 80 GB NVMe`), configure firewall (`22`, `80`, `443` only), set approved DNS `A`/`TXT` records | **Yes (VPS & GoDaddy DNS)** |

Also strongly recommended alongside cutover (`P8-MED-01`..`05`): fix `extractClientIp()` `X-Real-IP` priority, separate `app_migrator` vs DML-only `app_role` w/ immutable `audit_logs`, commit `apps/cms/package-lock.json` on Node `24`, add `AbortSignal.timeout` on helper fetches, and fix `.github/workflows/uptime-monitor.yml`.

---

## 2. Production Provisioning Steps (Linux VPS Blueprint — GoDaddy VPS or Equivalent)

### Step A — Server Hardening & Firewall (SSH Key Auth Only)
1. Install Ubuntu 24.04 LTS, apply security updates, disable root password SSH login, enable Fail2ban.
2. Enable `ufw` allowing **only** `22/tcp` (preferably restricted IP), `80/tcp`, and `443/tcp`.
3. Install Docker Engine + Docker Compose v2; configure `/etc/docker/daemon.json` log rotation (`max-size: "25m"`, `max-file: "5"`).

### Step B — Database & Secret Initialization
1. Clone `main` (after approved merge of verified `staging` + Phase 8 fixes) into `/opt/covision`.
2. Create restricted `.env.production` (`chmod 600`) with CSPRNG-generated passwords/secrets (zero `.env.poc` defaults).
3. Start PostgreSQL first (`docker compose up -d postgres`), create `covision_cms` (`cms_role`) and `covision_app` (`app_migrator` owner + runtime `app_role` w/ revoked `audit_logs` mutate privileges).
4. **Clean-Slate Production Outbox Rule:** Do **not** restore historical `covision_app` PoC `140` outbox records into production; restore only curated CMS database (`covision_cms`) and `covision-media` MinIO objects after reconciliation check.

### Step C — Migrations, Container Startup & Super Admin Bootstrap
1. Run CMS migrations (`cms` startup `prodMigrations` / `payload migrate`) with `PAYLOAD_DB_PUSH=false`.
2. Run app DB migrations cleanly via bundled `db-cli` (`db:migrate` -> verify `13` tables + `/api/ready` `schemaMigrated: true`).
3. Bootstrap initial Super Admin cleanly via `admin-cli.mjs` (`--password-env=ADMIN_INIT_PASSWORD` inside container/VPS env, clearing env var immediately afterward).
4. Start MinIO (`minio-prep` + `minio`), `cms`, `web` (`OUTBOX_INLINE_DISPATCH=false`, `CMS_STATIC_FALLBACK=false`), `notification-worker`, and `caddy`.
5. Verify container health checks (`postgres`, `cms`, `web`, `notification-worker` `:3002/healthz`) over localhost before DNS cutover.

### Step D — Approved DNS Cutover, TLS & Search Activation
1. Update GoDaddy `A` records (`@`, optional `www`, optional `cms` — or IP-restricted CMS access) to VPS public IPv4 **with explicit approval**.
2. Wait for DNS propagation & confirm Caddy automatic Let's Encrypt TLS issuance (`https://covisioninfotech.com/api/health`, `/api/ready`).
3. Run `verify-smtp.mjs` + submit 1 internal controlled test enquiry via `/contact` -> confirm Zoho SMTP delivery (`verified_delivered`) + `/admin` audit log.
4. Apply approved GSC/Bing verification (`VITE_GSC_VERIFICATION` or DNS `TXT`), submit `https://covisioninfotech.com/sitemap.xml`, enable optional `INDEXNOW_KEY`, capture baseline public WAN PageSpeed Insights scores, and activate off-host encrypted backup cron (`pg_dump` + `mc mirror`).

---

## 3. Production Rollback Plan

| Scenario | Rollback Execution | Data Safety Rule |
| :--- | :--- | :--- |
| **Web/Worker Code Regression** | `git checkout main && git revert <sha>` or deploy previous pinned image tag (`docker compose up -d --no-build web notification-worker`) | Never drop DB volumes on rollback |
| **Schema Breaking App Deployment** | Stop `web` & `notification-worker`, execute matching Drizzle `down` script (`apps/web/drizzle/down/<tag>.down.sql`), restart previous app image | Pre-deploy `pg_dump` must exist before running any forward migration |
| **CMS Content/Schema Failure** | Restore verified pre-deploy `pg_dump` of `covision_cms` into verification DB first -> swap cleanly + sync `covision-media` | Never re-enable `PAYLOAD_DB_PUSH=true` in prod |
| **Unintended Mail Loop / Bad Provider State** | `docker compose stop notification-worker` (web continues queuing safely in `notification_outbox` without dropping leads!) -> inspect & fix -> restart worker | Outbox durable persistence ensures zero lost enquiries during worker pause |
