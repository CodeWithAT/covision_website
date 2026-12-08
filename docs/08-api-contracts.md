# 08 — API Contracts & Server Boundary Specification

**Status:** Phase 1 Design

All application-facing APIs run inside the **TanStack Start Node server** (`createServerFn` / TanStack Router Server Routes). **The browser never connects directly to PostgreSQL, Resend API, Turnstile secret endpoints, or private CMS admin mutation tokens.**

---

## 1. Public Lead & Subscription APIs

### `POST /api/contact` (or typed Server Function `submitLeadBrief`)
- **Purpose:** Validate, rate-limit, anti-bot verify, persist lead to `covision_app.leads` + `lead_status_history`, and dispatch notifications via Resend.
- **Request Schema (Zod):**
  ```ts
  {
    fullName: string (2..120),
    email: email,
    phoneNumber: string (5..30),
    company: string (1..150),
    inquiryType: string (1..100),
    budgetRange: string (1..80),
    timeline: string (1..80),
    message: string (10..5000),
    ndaRequired: boolean,
    estimatedBudget?: string (0..100),
    sourcePage?: string,
    turnstileToken: string (min 1)
  }
  ```
- **Server Processing Order:**
  1. Verify rate limit (`rate_limit_buckets`: e.g., max 5 requests / 15 min / IP hash). Return `429 Retry-After` if exceeded.
  2. Verify `turnstileToken` against `https://challenges.cloudflare.com/turnstile/v0/siteverify` using server-only `TURNSTILE_SECRET_KEY`. Return `400` on failure.
  3. Check 24-hour duplicate (`email` + `inquiryType` hash) -> flag `is_duplicate = true` (persist safely rather than silently dropping genuine updates).
  4. Begin Drizzle DB transaction -> generate unique `reference_code` (`CV-YYYY-NNNNN`), insert into `leads` (`status: 'new'`) and `lead_status_history`.
  5. Escape all HTML entities in user fields before building Resend HTML body (`escapeHtml`), send team notification + optional client receipt via `RESEND_API_KEY`. Record delivery status in `notification_logs`.
  6. **Strict Success Guarantee:** Return `201 Created` only after PostgreSQL commit succeeds; if email dispatch fails transiently, keep persisted lead (`delivery_status: 'failed'`), log alert for retry, and return accurate message (never fabricate a fake `re_*` ID or mask total server failure).
- **Response (`201`):** `{ ok: true, referenceCode: string, receivedAt: string, emailDelivered: boolean }`
- **Errors:** `400` Validation Error (field map), `429` Rate Limited, `500` Internal Error.

### `POST /api/newsletter` (Quick Architect Email Banner Capture)
- **Request:** `{ email: email, sourceSection?: string, turnstileToken: string }`
- **Behavior:** Upsert idempotently into `newsletter_subscriptions` (`status: 'subscribed'`, generate `unsubscribe_token`) and optionally create a lightweight `quick_banner` inquiry/notification.
- **Response (`201`/`200`):** `{ ok: true, status: 'subscribed' }`

### `GET /api/newsletter/unsubscribe?token=<token>`
- Updates `status = 'unsubscribed'` matching unique `unsubscribe_token` and renders confirmation view.

---

## 2. Dynamic SEO, Sitemap, Preview & Revalidation Routes

### `GET /sitemap.xml` (`Content-Type: application/xml; charset=utf-8`)
- Queries published CMS records (`pages`, `services`, `products`, `case_studies`, `blog_posts`, `videos`, `authors`, `categories`, `resources`) with `seo.noindex !== true`.
- Emits canonical `https://covisioninfotech.com/<path>` `<loc>` + `<lastmod>` (zero `#hash` URLs!). Cache-Control `public, max-age=300`.

### `GET /robots.txt` (`Content-Type: text/plain; charset=utf-8`)
- Reads `seo_and_crawler_policy` from CMS cache; always disallows `/api/` and `/admin/`. Emits explicit `Allow`/`Disallow` blocks for `Googlebot`, `Google-Extended`, `Bingbot`, `OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`.

### `POST /api/webhooks/cms-revalidate`
- **Auth:** `X-CoVision-Signature` HMAC-SHA256 verification against `CMS_WEBHOOK_SECRET` + timestamp anti-replay window (`<= 300s`).
- **Payload:** `{ event: 'publish' | 'unpublish' | 'delete', collection: string, slug?: string, urlPaths?: string[] }`
- **Behavior:** Invalidates affected server cache keys immediately, logs `cms.revalidated` in `audit_logs`, and (if `event === 'publish'` in production with `INDEXNOW_KEY` configured) submits changed public URLs asynchronously to `https://api.indexnow.org/indexnow`.

### `GET /api/preview?secret=...&collection=...&slug=...`
- **Auth:** Constant-time check against `CMS_PREVIEW_SECRET`.
- **Behavior:** Redirects cleanly to `/blog/$slug?preview=true` (setting `HttpOnly`, `SameSite=Lax` signed short-lived preview cookie) so SSR loader fetches draft version and sets `X-Robots-Tag: noindex, nofollow`.

### `GET /api/health`
- Executes lightweight `SELECT 1` against `covision_app` and optional ping to `cms` health route; returns `200 OK` `{ status: 'healthy', db: 'up', cms: 'up' }` or `503 Service Unavailable`.

---

## 3. Authenticated Application Admin APIs (`/admin` + `/api/admin/*`)

Protected by `HttpOnly; Secure; SameSite=Lax` signed session cookie backed by `admin_sessions` + Argon2id user credentials (`admin_users`) and RBAC middleware:
- `POST /api/admin/login` & `POST /api/admin/logout` (rate limited)
- `GET /api/admin/leads?status=&search=&page=` (paginated inquiry inbox)
- `PATCH /api/admin/leads/:id/status` (updates `status`, writes immutable row in `lead_status_history` + `audit_logs`)
- `GET /api/admin/leads/export.csv` (`super_admin` / `ops_manager` only; formula-injection safe CSV escaping; logged to `audit_logs`)
- `GET /api/admin/newsletter` & `GET /api/admin/audit-logs`
