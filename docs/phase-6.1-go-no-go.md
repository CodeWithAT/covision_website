# Phase 6.1 — Production Readiness Go / No-Go Assessment

**Evaluated Branch:** `staging`<br>
**Production Branch (`main`) & Remote (`origin`) Status:** Untouched (no commit pushed, no DNS or production deploy performed)

---

## 1. Operational Hardening Scorecard

| Area | Implemented & Verified Locally | External / Environment Verification Still Needed |
| --- | :---: | --- |
| **Git & Workspace Safety** | **PASS** (`staging` preserved, `main` untouched, `poc/` migration assets intact) | N/A |
| **Zoho SMTP Mailer (`mailer.ts`, `verify-smtp.mjs`)** | **PASS** against controlled local TCP mock SMTP server (`nodemailer` handshake, timeouts, auth failure redaction, `ZOHO_MAIL_*` + `SMTP_*` alignment, tracked `lead.auto_reply` outbox queue) | **PENDING:** Live `verify` & test delivery against authorized real Zoho account (`SMTP_*` not populated in `.env.poc`; external sends disallowed without approval) |
| **Automatic Background Worker (`outbox-worker.ts`, `worker-runner.ts`)** | **PASS** (`FOR UPDATE SKIP LOCKED`, stale-lock recovery, duplicate pre-send log guard, `worker_heartbeats` table, HTTP `/healthz`, `SIGTERM` shutdown, compiled `.output/worker/index.mjs`, Docker Compose `notification-worker`) | **PENDING:** Rebuild & run `docker-compose.poc.yml` / production compose containers (`covision_poc_web` currently running in Docker was built prior to Phase 6/6.1) |
| **Admin Provisioning (`admin-cli.mjs`)** | **PASS** (`create-admin` duplicate rejection, no hardcoded password, CLI `--password` disabled, `scrypt` + complexity check, session revocation on `update-user`, zero public signup routes) | Operator must provision initial staging/prod `super_admin` via CLI per deployment |
| **Database Migrations & Least Privilege** | **PASS** (`0000`–`0002` + reversible `.down.sql` verified; existing `covision_app` rows preserved; `app_role` fixed on `lead_notes` & `worker_heartbeats`; `rolsuper=false`, `rolcreatedb=false`, `can_connect_cms=false`; `42` indexes verified) | Run `npm --prefix apps/web run db:migrate` against target staging/prod DB |
| **Admin Dashboard Real Data & Security (`/admin`)** | **PASS** (empty states, error retry banners, real DB KPIs, CRM workflow + follow-up + notes + history, newsletter CSV export, worker heartbeat monitor, RBAC/CSRF `401`/`403`/`405`) | None at code level |

---

## 2. Production Readiness Decision

> **DECISION: READY FOR STAGING DEPLOYMENT VALIDATION — NO-GO FOR DIRECT PRODUCTION CUTOVER UNTIL EXTERNAL VERIFICATIONS COMPLETE**

In strict accordance with verification standards, **production readiness cannot be claimed while external Zoho SMTP authentication/delivery and updated container orchestration remain unverified against live credentials and running staging containers**:

1. **External Zoho SMTP Credentials Unverified Locally:** `.env.poc` currently uses `MAIL_PROVIDER=logging-stub` with blank `SMTP_USER`/`SMTP_PASS`. Live TLS/AUTH compatibility (`smtp.zoho.in` vs `smtp.zoho.com`, port `465`/`587`) and real recipient inbox delivery must be proven using an authorized Zoho app password and controlled test mailbox (`npm --prefix apps/web run smtp:verify`) before switching production traffic.
2. **Active Docker Containers Need Rebuild:** Currently running `covision_poc_web` does not yet include Phase 6 `/admin`, migration `0002` fixes, or the `notification-worker` service declared in `docker-compose.poc.yml`.
3. **CMS Database Sync (If Disabling Static Fallback):** As documented since Phase 5.3, local Docker `covision_cms` holds legacy Phase 4 SaaS slugs; target CMS instances must run Phase 5 catalog sync if `CMS_STATIC_FALLBACK` is turned off.

---

## 3. Exact Next Recommended Action

Provision authorized staging Zoho SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `LEADS_NOTIFICATION_EMAIL`) outside Git, rebuild and boot the staging Compose stack (`web` with `OUTBOX_INLINE_DISPATCH=false` + `notification-worker`), execute `npm --prefix apps/web run db:migrate`, provision the initial `super_admin` via `scripts/admin-cli.mjs create-admin --password-env ...`, and verify `npm --prefix apps/web run smtp:verify` plus one controlled mailbox end-to-end delivery before scheduling production promotion.
