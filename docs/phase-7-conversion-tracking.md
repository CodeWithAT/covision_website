# Phase 7 — Business Conversion Tracking, Privacy & Deduplication

> **Scope:** Client + server conversion architecture (`apps/web/src/lib/analytics.ts`, `apps/web/src/routes/api/telemetry.ts`, `analytics_events` PostgreSQL table, and `/admin` reporting in `apps/web/src/server/admin/analytics-service.ts`).

---

## 1. Tracked Business Conversion & Engagement Events

| Event Name | Trigger Location | Deduplication Strategy | PII Protection |
| :--- | :--- | :--- | :--- |
| `lead_form_submitted` | `EnterpriseLeadForm.tsx` **only** on non-replayed HTTP `201` lead creation | `dedupeKey: lead:<idempotencyKey>` + `replayed !== true` guard + DB partial unique index `(event_name, dedupe_key)` | Only `intent`, `page_path`, `dedupe_key` stored; zero name, email, phone, company, or message |
| `consultation_requested` | `EnterpriseLeadForm.tsx` when submitted intent targets consultation/architecture walkthrough | `dedupeKey: consult:<idempotencyKey>` | Zero PII |
| `newsletter_subscribed` | `NewsletterSignupCard.tsx` **only** on HTTP `201`/`202` success (never on validation/network error) | `dedupeKey: sub:<page_path>:<timestamp_or_nonce>` + DB unique index | Zero email or subscriber fields |
| `service_engaged` | `apps/web/src/routes/services.$slug.tsx` | `dedupeKey: svc:<slug>` (1 per session + DB dedupe) | Only `service_slug`, `page_path` |
| `product_engaged` | `apps/web/src/routes/saas.$slug.tsx` | `dedupeKey: prod:<slug>` | Only `product_slug`, `page_path` |
| `article_read` | `apps/web/src/routes/blog.$slug.tsx` | `dedupeKey: article:<slug>` | Only `category`, `page_path` |
| `cta_clicked` | `apps/web/src/components/ui/CtaPill.tsx` when `ctaLocation` prop is supplied | Client-side throttling/allowlist | Only `cta_location`, `page_path` |
| `web_vital_reported` | `initCoreWebVitalsObserver()` (`LCP`, `INP`, `CLS`, `FCP`, `TTFB`) | Page unload / `visibilitychange` single flush | Numeric metric + rating + `page_path` only |

---

## 2. Safeguards Against False & Duplicate Conversions

1. **Failed Submissions Never Counted:**
   - Form validation errors emit only `lead_form_validation_error` (never `lead_form_submitted`).
   - API failures or network errors abort before `trackAnalyticsEvent('lead_form_submitted', ...)`.
   - Verified live on `http://localhost:8080/contact`: submitting an empty invalid form left `analytics_events` `lead_form_submitted` count unchanged.
2. **Idempotent Replay Suppression:**
   - When `/api/leads` returns `{ replayed: true }` from PostgreSQL `idempotency_records`, `EnterpriseLeadForm.tsx` suppresses conversion tracking (`properties?.replayed === true -> return false`).
3. **Three-Layer Deduplication:**
   - **Memory Set:** `inMemoryDedupeKeys` blocks duplicate emissions in the same page runtime.
   - **Session Storage:** `covision_analytics_dedupe_v1` persists dedupe keys across soft client navigations.
   - **PostgreSQL Unique Partial Index:** `analytics_events_name_dedupe_uidx` on `(event_name, dedupe_key) WHERE dedupe_key IS NOT NULL` + `.onConflictDoNothing()` in `/api/telemetry` ensures network retries or repeated beacons still produce at most 1 persisted DB conversion row.

---

## 3. Privacy, Consent & Least-Privilege Storage (`0003` Migration)

- **Browser Privacy Signals:** `isAnalyticsAllowed()` blocks both external SDK scripts and first-party telemetry when `navigator.globalPrivacyControl === true` or `navigator.doNotTrack === '1'`, or when cookie consent (`analytics`) is absent/rejected.
- **Database Schema Isolation (`analytics_events`):** Columns are strictly typed non-PII scalars (`event_name`, `page_path`, `category`, `intent`, `service_slug`, `product_slug`, `cta_location`, `metric_name`, `metric_value`, `metric_rating`, `replayed`, `dedupe_key`, `created_at`).
- **API Strictness:** `POST /api/telemetry` uses `.strict()` Zod schemas — supplying `{ email: '...' }` or any disallowed key returns `HTTP 400` without database writes.
- **Least-Privilege Permissions:** Migration `0003_phase7_analytics_events.sql` executes `REVOKE ALL ON TABLE "analytics_events" FROM PUBLIC` and grants `SELECT, INSERT, UPDATE, DELETE` solely to `app_role`.

---

## 4. `/admin` Search & Analytics Reporting Integration

The new **Search & Analytics** view (`/admin` -> `AnalyticsSearchSection.tsx` + `GET /api/admin/analytics`) enforces `dashboard:view` RBAC and reports:
1. Actual PostgreSQL counts (`totalLeads`, `totalNewsletterSubscribers`, `activeConfirmedSubscribers`, deduplicated conversion events, engagement counts).
2. Real top landing pages combining PostgreSQL `leads.source_path` and `analytics_events.page_path`.
3. Consented field RUM Core Web Vitals averages (`LCP`, `INP`, `CLS`).
4. Explicit honest status for external Search Console metrics (`Organic Traffic`, `Search Impressions`, `Search Clicks`, `CTR`, `Average Position`, `Top Queries`, `Indexing Issues`): **Not Connected — Pending domain TXT verification and Search Console API credentials (zero fabricated metrics).**
