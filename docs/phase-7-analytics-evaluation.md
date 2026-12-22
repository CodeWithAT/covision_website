# Phase 7 — Analytics Platform Evaluation & Architecture Selection

> **Scope:** Structured comparison of **Google Analytics 4 (GA4)**, **Plausible Analytics**, and **Matomo** for CoVision Infotech, alongside our implemented single-provider + first-party zero-PII PostgreSQL architecture.

---

## 1. Platform Comparison Matrix

| Criterion | Google Analytics 4 (GA4) | Plausible Analytics (Cloud or Self-Hosted CE) | Matomo (Self-Hosted) |
| :--- | :--- | :--- | :--- |
| **Privacy & Compliance** | Sends behavioral payloads to Google servers; triggers cookie/cross-site profiling concerns; requires careful IP/retention governance | Cookieless by default; lightweight privacy-first architecture; no cross-site tracking or ad-tech profiling | High privacy when self-hosted with cookieless mode & IP anonymization configured; heavier UI/DB footprint |
| **Hosting Ownership** | Google Cloud / Google SaaS only (no self-hosting) | Available as managed EU Cloud OR self-hosted Docker (`plausible/community-edition`) on own VPS | Self-hosted PHP/MySQL infrastructure (or paid Cloud) |
| **Cost Profile** | Free standard tier (data-sharing tradeoffs); GA4 360 is enterprise-priced | Transparent usage tier (~USD 9+/mo Cloud, or free self-hosted Docker CE on existing server) | Free open-source self-hosted (`On-Premise`); paid add-ons/cloud plans scale per hits |
| **Event & Conversion Tracking** | Strong funnel/custom events via `gtag` / DataLayer (`lead_form_submitted`, `cta_clicked`) | Clean custom goal & property API (`window.plausible(event, { props })`); < 1 KB script | Full custom events, goals, heatmaps (paid plugin), heavier tracker (`matomo.js` ~20–30 KB) |
| **Data Retention** | Max 14 months event-level retention in free GA4 | Unlimited history in Cloud plan or full ownership in self-hosted PostgreSQL/ClickHouse | Full ownership in self-hosted MariaDB/MySQL |
| **Consent & Cookie Impact** | Requires explicit consent under GDPR/DPDP; must stay disabled when consent denied or GPC active | Still respects CoVision's consent & GPC gate by policy (`isAnalyticsAllowed()`), minimizing cookie overhead | Cookieless mode possible, though default session features use first-party cookies |
| **Integration Complexity** | Medium (manual event schema discipline needed to block PII leakage) | **Low** — tiny single `<script>` (`VITE_PLAUSIBLE_DOMAIN`) + declarative custom event API | Medium-High (requires maintaining PHP + MariaDB stack alongside CoVision's Node/Postgres stack) |

---

## 2. Final Architecture Decision

**Selected Architecture:** **Plausible Analytics (Recommended Primary External Analytics) + CoVision First-Party Zero-PII PostgreSQL `analytics_events` Ledger**

### Why Not Multiple Overlapping Analytics SDKs?
- Loading GA4 + Plausible + Matomo simultaneously wastes JS payload budget, causes conflicting session/conversion counts, and increases privacy compliance risk.
- `apps/web/src/lib/analytics.ts` (`initExternalAnalyticsSdks()`) enforces a **strict single-provider policy**:
  1. When `VITE_PLAUSIBLE_DOMAIN` is configured and consent is granted (with GPC/DNT inactive), **only** Plausible loads.
  2. `VITE_GA_MEASUREMENT_ID` acts **strictly as an exclusive fallback** only if `VITE_PLAUSIBLE_DOMAIN` is absent — both scripts can never execute simultaneously.
  3. Even without any external SaaS subscription purchased yet (`first-party-only` mode in staging), consented non-PII conversions, page views, service/product engagements, and real-device Core Web Vitals persist reliably into CoVision's existing PostgreSQL database (`analytics_events` table via `/api/telemetry`) and surface in `/admin` -> **Search & Analytics**.

### Why Not Matomo Right Now?
- CoVision's infrastructure is standardized on **Node.js, TanStack Start, Payload CMS, and PostgreSQL (`pgvector`/Docker)**. Operating Matomo's PHP + MySQL/MariaDB stack purely for web analytics introduces unnecessary ops overhead when Plausible + first-party Postgres already deliver exact business metrics without extra database engines.

---

## 3. Compliance & Privacy Enforcement

1. **Consent-Gated Execution:** `isAnalyticsAllowed()` checks BOTH `detectBrowserPrivacySignal()` (`navigator.globalPrivacyControl` / `navigator.doNotTrack === '1'`) AND `hasCategoryConsent('analytics')`.
2. **Strict PII Prevention:**
   - Client sanitizer (`sanitizeAnalyticsProperties`) drops all non-allowlisted keys and any key matching `/email|name|phone|mobile|address|message|token|secret|password|ip|cookie|user_id/i`.
   - Server `/api/telemetry` validates payloads using `TelemetryEventSchema` with `.strict()` objects — any unknown or PII key immediately returns `HTTP 400` (`piiStrictRejectStatus = 400` verified live).
   - PostgreSQL table `analytics_events` contains **zero email, phone, IP, cookie ID, or message columns**.
3. **No Analytics Plan Purchased Unprompted:** Staging operates cleanly in `first-party-only` mode until leadership chooses to provision a Plausible Cloud workspace or self-hosted Plausible CE container. If enabling hosted Plausible (`https://plausible.io/js/script.js`), update the Content-Security-Policy (`script-src` and `connect-src`) in `apps/web/vite.config.ts` / Caddy to allow the configured analytics origin (or proxy self-hosted Plausible CE on the same origin).
