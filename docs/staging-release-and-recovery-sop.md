# CoVision Website — Staging, Release, Rollback & Backup-Restore SOP

**Covers Roadmap Tracker Items:** `#110` (Staging & Documented Change Process), `#111` (Backup Restore Test & Rollback Procedure), `L15` (`Sec 18.15`: Staging approval, production deployment, rollback & post-launch ownership).

---

## 1. Environments & Branch Topology

| Environment | Git Branch / Source | Hosting Target | Purpose |
| :--- | :--- | :--- | :--- |
| **Staging / Preview** | `staging` | Vercel Preview (`*-abhaytiwari3003-1893s-projects.vercel.app`) | Integration check, responsive & copy QA before promoting to production |
| **Production** | `main` | `https://covisioninfotech.com/` (Vercel Production) | Live public website serving enterprise visitors & `/api/leads` -> Zoho SMTP |
| **Safety Backup Branch** | `backup/main-08dec2026` | GitHub immutable snapshot (`0a8943f`) | Recovery fallback snapshot prior to roadmap hardening |

---

## 2. Standard Release & Change Process

1. Implement & verify changes locally in `apps/web`:
   - `npm --prefix apps/web run typecheck`
   - `npm --prefix apps/web run lint`
   - `npm --prefix apps/web run test`
   - `node poc/scripts/audit-hardcoded-content.mjs`
   - `npm --prefix apps/web run build`
2. Commit and push to `staging`:
   - Confirm GitHub Actions workflow `.github/workflows/ci.yml` passes (`verify` job).
   - Inspect Vercel Preview deployment `state === "READY"` via Vercel dashboard / `list_deployments`.
3. Verify critical paths on Staging Preview URL (`HTTP 200`, `/api/health`, `/contact` validation, desktop & mobile viewport layout).
4. Promote to Production (`main`):
   - `git checkout main && git merge --ff-only staging && git push origin main`
   - Confirm Vercel Production deployment `READY` on `https://covisioninfotech.com/`.
5. Post-release production verification:
   - Verify `/api/health` (`HTTP 200`), security headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`), `/sitemap.xml`, and zero SSR error logs via Vercel Runtime Logs.

---

## 3. Production Rollback Procedure

### A. Instant Vercel UI / CLI Rollback (< 60 seconds)
1. Identify the last known-good production deployment marked `isRollbackCandidate: true` in Vercel Deployments (`list_deployments` or Vercel Dashboard -> Deployments).
2. Click **Instant Rollback** in Vercel Dashboard (or promote the previous `dpl_*` deployment), immediately restoring production traffic at the edge without waiting for a rebuild.

### B. Git Source Rollback
```bash
git checkout main
git revert --no-edit <bad_commit_sha>
git push origin main
git checkout staging
git merge --ff-only main
git push origin staging
```

### C. PostgreSQL Schema Migration Rollback (When Hosted DB Connected)
```powershell
$env:DATABASE_URL="postgresql://app_role:...@<host>:5432/covision_app"
npm.cmd --prefix apps/web run db:rollback
```
Always execute the corresponding down SQL script (`apps/web/drizzle/down/<tag>.down.sql`) BEFORE reverting application code if schema columns were removed.

---

## 4. Database Backup & Restore Verification Test (`#111`)

Before any major production release when hosted PostgreSQL (`DATABASE_URL` / `CMS_DATABASE_URL`) is attached:

```bash
# 1. Take compressed consistent backup
pg_dump "$DATABASE_URL" --format=custom --no-owner --file="backup_pre_release_$(date +%Y%m%d).dump"

# 2. Restore into an isolated temporary verification DB
createdb covision_restore_check
pg_restore --no-owner --dbname=covision_restore_check "backup_pre_release_$(date +%Y%m%d).dump"

# 3. Verify all 10 application tables & non-zero critical rows
psql covision_restore_check -c "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name;"

# 4. Run full PostgreSQL migration/rollback/outbox integration suite & automated table recovery drill
TEST_DATABASE_URL="postgresql://localhost:5432/postgres" npm --prefix apps/web run test
TEST_DATABASE_URL="postgresql://localhost:5432/postgres" npm --prefix apps/web run db:verify-recovery

# 5. Drop temporary DB cleanly after recording evidence
dropdb covision_restore_check
```

*Note:* Environment variable configuration is documented in [apps/web/.env.example](file:///d:/office/days/covision_website/apps/web/.env.example). The local containerized PostgreSQL migration up/rollback + outbox persistence integration suite ([phase3b-db.test.ts](file:///d:/office/days/covision_website/apps/web/tests/phase3b-db.test.ts), 4 Postgres tests) has already passed against Docker PostgreSQL during Phase 3 verification; run `db:verify-recovery` and the restore steps above against managed cloud Postgres before enabling live DB persistence on Vercel.

---

## 5. Post-Launch Ownership & Governance Cadence (Roadmap Sec 16 & 18.15)

| Area | Assigned Role | Review Cadence | Scope |
| :--- | :--- | :--- | :--- |
| Positioning, Testimonials & Client Logos | Business Owner | Quarterly (`docs/claim-register.md`) | Client approvals, SLA wording, office/phone disclosures |
| SaaS Pages & Maturity Labels | Product Owner | Monthly / Before release | Availability badges, demos, screenshots, connectors |
| Insights & SEO Hygiene | Content / SEO Owner | Bi-weekly / Monthly | 5-pillar articles, Search Console, `sitemap.xml` |
| Security, CWV, CI/CD & Uptime | Technical Owner (Dev) | Monthly / Per release | Security headers, `npm audit`, CWV vitals, backups & Zoho delivery |

---

## 6. Data Retention, Error Alerting & Automated Accessibility QA Schedule

- **Data Retention Schedule (`Privacy / Retention Rules`):**
  - **Browser Storage:** Functional `Recently Viewed` history expires after `24h`; opt-in analytics/marketing attribution entries expire after `30d`; consent preferences expire after `180d` (`cookie-consent.ts`, `recently-viewed.ts`).
  - **Server Database Records (when PostgreSQL active):** Enquiry records (`leads`) set `retentionExpiresAt = createdAt + 730 days` (`RETENTION_DAYS = 730` in `apps/web/src/server/leads/service.ts`); transient `rate_limit_buckets` and `idempotency_records` expire automatically by `window_end` / `expires_at` windows.
  - **Scheduled Purge Verification:** Monthly review of expired leads (`WHERE retention_expires_at < NOW()`) and telemetry aggregates prior to exporting anonymised funnel metrics.
- **Zero-PII Runtime Error & SMTP Alerting:**
  - `apps/web/src/server/observability/error-alerts.ts` dispatches sanitized alerts (correlation ID, route path, error code — zero visitor PII) to `ALERT_WEBHOOK_URL` and/or `SENTRY_DSN` on `client_error` telemetry events and `/api/leads` delivery failures, with SSRF URL validation and 60s burst deduplication.
- **Accessibility & Core Web Vitals Verification:**
  - Automated Deque `axe-core` WCAG 2.2 AA scan across Desktop Light (`1440x900`), Mobile Light (`375x812`), and Desktop Dark (`1440x900`), paired with Playwright lab CWV and keyboard-navigation regression runs prior to every release. Manual assistive-technology walkthroughs (NVDA/VoiceOver) remain scheduled separately by human QA.
