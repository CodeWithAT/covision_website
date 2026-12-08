# Phase 3 Go / No-Go Gate Assessment

**Project:** CoVision Dynamic Website & Platform Foundation  
**Branch:** `feat/tanstack-start-poc`  
**Decision:** **GO FOR PHASE 4 (Controlled Website Migration & Content Verification)**

---

## 1. Phase 3 Gate Checklist

| Subphase & Gate Criteria | Status | Evidence Reference |
|---|---|---|
| **3A — Security Hardening:** No `?secret=` query preview auth; one-time exchange + `HttpOnly` cookie; origin/replay/expiry guards; Lexical XSS & JSON-LD escaping; bounded LRU+TTL caches; upload magic-bytes + SVG block + size/pixel limits | **PASS** | [phase-3-security-hardening.md](file:///d:/office/days/covision_website/docs/phase-3-security-hardening.md), Vitest `6/6`, E2E `25/25`, Docker POC `10/10` |
| **3B — Application Database:** All `10` tables implemented in Drizzle (`covision_app`); version-controlled migrations + tested rollback; transactional lead+history+outbox+audit; idempotency & rate limiting; retry/dead-letter outbox worker; PG-backed preview replay store; salted `ip_hash` | **PASS** | [phase-3-database-implementation.md](file:///d:/office/days/covision_website/docs/phase-3-database-implementation.md), Vitest Postgres `6/6` |
| **3C — CMS Content Model:** All `19` collections, `13` Page Builder blocks, and `6` Globals modeled in Payload CMS 3; SQL migration generated (`20261202_125454_phase3c_content_model`); relational queries, draft isolation & webhook invalidation verified; unverified details flagged with `verificationStatus` | **PASS** | [phase-3-cms-content-model.md](file:///d:/office/days/covision_website/docs/phase-3-cms-content-model.md), `verify-phase3c-cms.mjs` `6/6` |
| **3D — API Boundaries & Observability:** Modular server layers (`cms`, `leads`, `newsletter`, `notifications`, `admin`, `observability`, `http`); `/api/leads`, `/api/newsletter`, `/api/admin/*`, `/api/redirects`, `/api/health`, `/api/ready`; correlation IDs, structured JSON logs, graceful shutdown; zero secrets in client bundles | **PASS** | [phase-3-api-boundaries.md](file:///d:/office/days/covision_website/docs/phase-3-api-boundaries.md), `verify-phase3d-api.mjs` `7/7` |
| **3E — Storage & Standalone Build:** Provider-independent S3 adapter (`minio-poc\|s3\|r2-s3`); `/healthz` verifies DB + S3; `/favicon.ico` added; Next.js `output: 'standalone'` reduces CMS image `1.79 GB -> 419 MB`; Sharp resize & container restart persistence verified | **PASS** | [phase-3-media-storage.md](file:///d:/office/days/covision_website/docs/phase-3-media-storage.md), `verify-phase3e-storage.mjs` `4/4` |
| **3F — Full Regression & Documentation:** Zero regressions; `src/` & `main` preserved untouched; zero Git pushes executed; all `8` Phase 3 documents completed | **PASS** | [phase-3-testing-results.md](file:///d:/office/days/covision_website/docs/phase-3-testing-results.md) |

---

## 2. Explicit Prerequisites Before Phase 4 Cutover

While all Phase 3 technical engineering gates are **GO**, the following non-engineering business prerequisites remain required during Phase 4 before public launch:

1. **Owner Content Verification Register:** Resolve all `NEEDS_OWNER_CONFIRMATION` fields (phone numbers, office addresses, social URLs, client logos, testimonials, statistics, SaaS product external URLs) before publishing them on the public site.
2. **Production Credentials & Mail Transport:** Provision real SMTP/HTTP mail relay credentials (`MAIL_HTTP_RELAY_URL` or SMTP adapter), rotate development `.env.poc` secrets, and set production S3/R2 bucket credentials (`STORAGE_PROVIDER`, `STORAGE_PUBLIC_BASE_URL`).
3. **Controlled Route-by-Route UI Migration:** Migrate routes from the preserved Vite SPA (`src/`) onto the TanStack Start SSR foundation (`poc/web`) and schedule an admin background worker / cron trigger for `processNotificationOutboxBatch` in deployment.

**Recommendation:** Approve transition to **Phase 4** while continuing to keep `main`, production DNS, and public site unchanged until Phase 4 acceptance and stakeholder sign-off.
