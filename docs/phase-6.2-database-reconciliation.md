# Phase 6.2 — Database Readiness & CMS Catalog Reconciliation

**PostgreSQL Instance:** `covision_poc_postgres` (`127.0.0.1:54325`, persistent `covision_website_poc_pg_data` volume preserved)<br>
**Isolated Staging App DB:** `covision_app_staging` (`app_role`, `12` tables, `42` indexes, `3` Drizzle migrations)<br>
**CMS Database:** `covision_cms` (`cms_role`, `payload_migrations` batches `1..4`)

---

## 1. Staging Application Database (`covision_app_staging`) & Role Isolation

- Created isolated database `covision_app_staging` owned by `app_role`, revoking `PUBLIC` privileges on database and `public` schema.
- Executed `apps/web/scripts/db-cli.mjs up`: applied all `3` Drizzle migrations (`0000`, `0001`, `0002`), verified all `12` application tables (`admin_sessions`, `admin_users`, `audit_logs`, `idempotency_records`, `lead_notes`, `lead_status_history`, `leads`, `newsletter_subscriptions`, `notification_logs`, `notification_outbox`, `rate_limit_buckets`, `worker_heartbeats`) and `42` indexes.
- Verified cross-database role isolation:
  - `app_role` -> `covision_cms`: `permission denied for database "covision_cms"`
  - `cms_role` -> `covision_app_staging`: `permission denied for database "covision_app_staging"`
- Executed `apps/web/scripts/db-recovery-drill.mjs` against disposable database `covision_recovery_drill_tmp`: `{"ok":true,"database":"covision_recovery_drill_tmp","verifiedTables":12}` (dropped disposable database cleanly after drill; no destructive rollback run against staging or historical databases).
- Confirmed original `covision_app` database remained preserved (`leads=77`, `newsletter_subscriptions=63`, `notification_outbox=140` [`pending=124`, `sent=16`], `notification_logs=46`).

---

## 2. CMS SaaS Slug Reconciliation Audit & Execution (`covision_cms`)

### Root Cause Comparison

- **Historical DB (`covision_cms.saas_products`):** Contained 5 legacy Phase 4 placeholder products (`id=1 cocommerce`, `id=2 cogniflow-ai`, `id=3 coedge-fabric`, `id=4 coui-studio`, `id=5 datapulse-bi`) created `2026-12-03`/`04` from legacy `src/components/SaaSProductsSection.tsx` via `poc/migration/source-catalog-offerings.mjs`.
- **Canonical Website & Routes (`apps/web/src/lib/saas-product-dossiers.ts`, `cms-snapshot.json`, `/saas/*`):** Updated on `2026-12-21` to CoVision's 3 production platforms (`multi-tenant-crm`, `enterprise-hrms-ats`, `wealthfound`) along with `10` additional technology entries (`react`, `tanstack-router`, `hono-js`, `drizzle-orm`, `elastic-search`, `tiptap`, `razorpay`, `vite`, `circleci`, `vercel`) and `3` editorial images (`product_crm_editorial.jpg`, `product_hrms_editorial.jpg`, `product_wealthfound_editorial.jpg`).

### Versioned Non-Destructive Resolution

1. **Payload CMS Migration:** Added [`apps/cms/src/migrations/20261221_120000_phase6_2_saas_slug_reconciliation.ts`](../apps/cms/src/migrations/20261221_120000_phase6_2_saas_slug_reconciliation.ts) and registered it in [`apps/cms/src/migrations/index.ts`](../apps/cms/src/migrations/index.ts); verified applied as batch `4` in `covision_cms.payload_migrations`.
2. **Auditable Reconciliation Script:** Created idempotent [`poc/migration/reconcile-saas-catalog.mjs`](../poc/migration/reconcile-saas-catalog.mjs) generating [`poc/migration/output/saas-reconciliation-report.json`](../poc/migration/output/saas-reconciliation-report.json):
   - Uploaded the `3` canonical editorial JPEG files into Payload `media` + MinIO `covision-media` (`id=121..123`, SHA-256 verified, HTTP `200` on original + generated `-1200x630` hero sizes).
   - Created the `10` missing canonical technology records (`technologies` total: `110`).
   - Archived legacy records `id=1..5` (`cocommerce`..`datapulse-bi`) **non-destructively** (`_status='draft'`, `verificationStatus='OBSOLETE'`, `sortOrder=91..95`) — preserving historical database rows and draft preview capability (`datapulse-bi`).
   - Upserted & published the `3` canonical SaaS platforms (`id=6 multi-tenant-crm`, `id=7 enterprise-hrms-ats`, `id=8 wealthfound`, `_status='published'`, `verificationStatus='VERIFIED'`).

### Live Parity Verification (`CMS_STATIC_FALLBACK=false`)

- Public unauthenticated `GET http://127.0.0.1:8081/api/saas-products?sort=sortOrder` returns strictly `["multi-tenant-crm","enterprise-hrms-ats","wealthfound"]`.
- `GET http://127.0.0.1:8080/saas`, `/saas/multi-tenant-crm`, `/saas/enterprise-hrms-ats`, `/saas/wealthfound` all return HTTP `200` rendering directly from live PostgreSQL/MinIO, while `/saas/cocommerce` and `/saas/datapulse-bi` return HTTP `404`.
- Authenticated draft preview flow (`/preview-auth/launch` -> `/api/preview/exchange` -> `/preview/saas-products/wealthfound` and `/preview/saas-products/datapulse-bi`) returns HTTP `200` with identical canonical data (`401` when unauthenticated).
