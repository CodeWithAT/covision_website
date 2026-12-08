# Phase 4 — Idempotent Migration Engine & Execution Log

> Tooling Location: [poc/migration/](file:///d:/office/days/covision_website/poc/migration)
> Execution Output JSON: [migration-execution-report.json](file:///d:/office/days/covision_website/poc/migration/output/migration-execution-report.json)

---

## 1. Architecture & Capabilities Built

1. **HTML-Free Lexical Converter ([lexical-builder.mjs](file:///d:/office/days/covision_website/poc/migration/lexical-builder.mjs)):** Generates Payload CMS Lexical AST structures (`heading`, `paragraph`, `list`/`listitem`, `quote`, bold/italic/code marks, validated links) while rejecting `<script>`, embedded HTML, `javascript:`, and unsafe protocols.
2. **Resilient CMS Client ([cms-api-client.mjs](file:///d:/office/days/covision_website/poc/migration/cms-api-client.mjs)):** Handles CSRF `Origin` enforcement, cookie session auth, secret/token redaction (`redactSensitiveText`), and exponential-backoff retries on transient `5xx`/network errors.
3. **Deterministic Media Pipeline ([migrate-media.mjs](file:///d:/office/days/covision_website/poc/migration/migrate-media.mjs)):** Validates magic bytes, size `<= 5 MiB`, SHA-256 uniqueness across paths & aliases, uploads with `--dry-run` / `--mode=import` / `--mode=update`, and verifies HTTP `200` retrieval from MinIO.
4. **Two-Pass Content Engine ([migrate-content.mjs](file:///d:/office/days/covision_website/poc/migration/migrate-content.mjs)):**
   - Supports `--dry-run`, `--mode=import`, `--mode=update`, and `--batch-size=N`.
   - Orders ingestion deterministically: Taxonomy/Authors/Statistics/FAQs/Redirects/Industries -> Clients/Services/SaaS/CaseStudies/Testimonials/Solutions -> Bidirectional Services backfill -> Pages -> All `6` Globals.

---

## 2. Observed Execution Timeline & Results

1. **Schema Migration:** Created and deployed [20261203_053247_phase4_migration_fields.ts](file:///d:/office/days/covision_website/poc/cms/src/migrations/20261203_053247_phase4_migration_fields.ts) inside Docker (`covision_website-cms`); PostgreSQL columns migrated cleanly (`verify-phase3c-cms.mjs`: `6/6` pass).
2. **Media Migration Run #1 (`--mode=import`):** `created: 56`, `verifiedFetchCount: 56`, `deduplicatedByHash: 3`, `failedCount: 0`.
3. **Media Migration Repeat Run (`--mode=import`):** `created: 0`, `skippedExisting: 56`, `verifiedFetchCount: 56`, `failedCount: 0` (strict idempotency confirmed).
4. **Content Dry-Run (`--dry-run`):** Verified reference graph plan with `failed: 0`.
5. **Initial Content Run & Self-Detected Defects:**
   - Run #1 caught `33` service/SaaS/case-study `techStack` labels absent from raw `TECHNOLOGY_SPECTRUM` and `company-information.phones[0].label` exceeding `maxLength: 60` (`62` chars).
   - Updated catalog normalization (`TECH_ALIAS_MAP` + all `IT_SERVICES_DATA` / `SAAS_PRODUCTS` / `CASE_STUDIES` stack ingestion), trimmed phone label verbatim to `"North America & Global On-Call"`, and removed `1` superseded `tech-kafka` row (`tech-apache-kafka` canonical).
6. **Clean Import Completion + Repeat Idempotency Run (`--mode=import`):**
   - `planned: 207`, `created: 0`, `skippedExisting: 207`, `failed: 0`, `6/6` Globals `HTTP 200`.
7. **Reconciliation Update Run (`--mode=update --batch-size=10`):**
   - `planned: 207`, `updated: 207`, `created: 0`, `failed: 0`, `6/6` Globals `HTTP 200`.
   - Verified `data-analytics` `detailedModalBody` string/object formatting bug caught by [verify-parity.mjs](file:///d:/office/days/covision_website/poc/migration/verify-parity.mjs) (`analyticsArsenal.tools` array of strings vs `{ name, focus }` objects) and fixed across `207/207` records via `--mode=update`.
8. **Automated Test Verification:**
   - Unit Suite ([phase4-migration.unit.test.mjs](file:///d:/office/days/covision_website/poc/tests/phase4-migration.unit.test.mjs)): `6/6` passed (`node --test`).
   - Live E2E Suite ([verify-phase4-migration.mjs](file:///d:/office/days/covision_website/poc/tests/verify-phase4-migration.mjs)): `7/7` `[PASS]`.
   - Regression Suites: `verify-phase3c-cms.mjs` `6/6` `[PASS]`; `verify-phase3d-api.mjs` `7/7` `[PASS]`; `poc/web` Vitest (`8 passed, 4 skipped of 12` — DB integration specs skipped due to unpassed DB test env flag); `tsc --noEmit` passed; `oxlint` `0` warnings / `0` errors across `55` files; root SPA `vite build` passed in `3.79s`.
