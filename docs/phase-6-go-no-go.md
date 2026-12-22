# Phase 6 — Go / No-Go Readiness & Remaining Limitations

**Evaluated Branch:** `staging`<br>
**Scope:** Part A (Phase 5.3 Post-Design Regression) + Part B (Phase 6 Enterprise CRM & Operations Console `/admin`)<br>
**Decision Status:** **CONDITIONAL GO FOR STAGING** / **HOLD FOR PRODUCTION DEPLOY UNTIL DEPLOYMENT APPROVAL & ENV PROVISIONING**

---

## 1. Completed Gate Checklist

| Criterion | Status | Notes |
| --- | :---: | --- |
| Phase 5.3 Public Website Regression (`18` routes desktop, `11` routes tablet/mobile, `26` nav/footer links) | **GO** | Documented in [phase-5.3-final-regression.md](file:///d:/office/days/covision_website/docs/phase-5.3-final-regression.md) |
| Database Schema Migration `0001_phase6_crm_operations` + Reversible `.down.sql` | **GO** | Verified up -> rollback `0001` -> rollback `0000` -> re-up on live Postgres (`11` tables) |
| Real PostgreSQL KPI Dashboard (`/admin` Overview + Date Filters + Conditional Lead Privacy) | **GO** | `0` fabricated analytics; respects `leads:read` boundary |
| Lead Management CRM (Search, Filters, Sorting, Pagination, Notes, Follow-Up, Assignee, Status History) | **GO** | Transactional row lock + mandatory history rows verified |
| Newsletter Compliance & CSV Export (Double opt-in & unsubscribe respected, formula-safe CSV) | **GO** | Role-gated (`newsletter:read`, `newsletter:export`); audited |
| Notification Outbox Monitor & Duplicate-Safe Retry (Verified vs Stub distinction) | **GO** | Never claims live delivery under `logging-stub`; blocks duplicate retries (`409`) |
| Server-Enforced RBAC (`super_admin`, `admin`, `sales_manager`, `marketing_admin`, `editor`, `viewer`) + CSRF + Audit Immutability | **GO** | `401`/`403`/`405` proven via Vitest + live Nitro HTTP tests |
| Production Branch (`main`), GitHub Remote & GoDaddy DNS Isolation | **GO** | Preserved untouched on local `staging` per strict instructions |

---

## 2. Documented Remaining Limitations & Pre-Production Conditions

1. **Live SMTP / Email Provider Verification in Target Environment:**
   - All Phase 6 automated tests executed with `logging-stub` and an in-memory verified relay mock transport.
   - Real outbound email delivery via Zoho (`smtp.zoho.in`) requires configuring `MAIL_PROVIDER=zoho-smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `LEADS_NOTIFICATION_EMAIL` in the target deployment secret manager and confirming one real test lead produces `delivery_status = 'sent'` (`verified_delivered`) in Notification Monitoring.
2. **Initial Operations Admin Bootstrapping per Environment:**
   - No default/hardcoded admin credentials exist in application source code. Before logging into `/admin` in a new environment, an operator must run `db:migrate` (`node apps/web/scripts/db-cli.mjs up`) and provision the initial `super_admin` via `node apps/web/scripts/admin-cli.mjs upsert-user`.
3. **Separate CMS vs Operations Identity Systems:**
   - Administrators manage `/admin` CRM operations via `covision_app.admin_users` (`covision_admin_sid`) and log into Payload CMS separately (`covision_cms.users`). SSO is intentionally not implemented.
4. **Local Docker CMS Volume Drift (Non-Blocking for Static-Fallback Deployment):**
   - As recorded in Phase 5.3, the local Docker `covision_poc_cms` Postgres/MinIO volume holds earlier Phase 4 SaaS slugs; target CMS deployments using Payload live mode must synchronize updated SaaS entries and `public/cms-media/` assets before disabling `CMS_STATIC_FALLBACK`.
5. **Non-Blocking Code/Build Advisories:**
   - `oxlint` reports `9` React Compiler `react(set-state-in-effect)` warnings (`0` errors) on async effect loaders.
   - `vite build` notes main client entry bundle size (`784.78 kB` minified, `240.77 kB` gzip) above Vite's default `500 kB` informational threshold.
6. **Scheduled / Background Outbox Worker Cadence:**
   - Currently `processNotificationOutboxBatch()` executes inline right after public form submissions and on demand via authorized `POST /api/admin/outbox` / retry triggers; high-volume production scale should also wire a periodic external worker/cron trigger to `POST /api/admin/outbox` or an outbox worker process so backlogged retries run automatically even without new incoming requests or admin clicks.

---

## 3. Recommended Promotion Steps (When Explicitly Approved Later)

1. Provision production/staging `DATABASE_URL`, SMTP env vars, and `PUBLIC_CMS_URL` in target host.
2. Apply migrations (`npm --prefix apps/web run db:migrate`) and create initial Super Admin via `apps/web/scripts/admin-cli.mjs`.
3. Verify `/admin` login, Lead status lifecycle, Notification retry against live SMTP, and Payload CMS cross-link in staging before promoting `staging` -> `main`.
