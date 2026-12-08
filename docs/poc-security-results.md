# Phase 2 & 2.1 POC Security Verification Report

**Branch:** `feat/tanstack-start-poc`  
**Audit Scope:** Authentication, role enforcement, cross-DB privilege isolation, preview token safety, HMAC/anti-replay webhook verification, environment variables, client JS bundle secret audit, image upload validation, rich-text XSS rendering safety, and HTTP response security headers.

---

## 1. Security Verification Matrix (Every Control Directly Tested)

| Security Control | Direct Test Executed | Expected Outcome | Observed Result | Status |
| :--- | :--- | :--- | :--- | :---: |
| **CMS Authentication** | Admin UI form login (`#field-email`, `#field-password`) + `POST :8081/api/users/login` | Valid credentials return JWT & admin session; invalid/unauthenticated denied | Admin login `HTTP 200`; Admin UI redirects cleanly to `/admin` | **PASS** |
| **Unauthorized Preview Access** | Incognito Chromium & fetch to `/preview/articles/<slug>` with missing or invalid `?secret=` | `HTTP 401`, no draft content leaked | `HTTP 401` (`Preview Authorization Required`), draft body absent | **PASS** |
| **Server-Side Role Enforcement (RBAC)** | Authenticated as read-only `ssr-service@covisioninfotech.local` -> `POST :8081/api/articles` | `HTTP 403 Forbidden` (blocked by `isAdminOrEditor`) | Login `200`, `POST /api/articles` -> **`HTTP 403`** | **PASS** |
| **Cross-Database Permission Isolation** | `psql -U app_role -d covision_cms` & `psql -U cms_role -d covision_app` inside `covision_poc_postgres` | Connection rejected at DB boundary (`PUBLIC` revoked) | Both returned `FATAL: permission denied for database ... (User does not have CONNECT privilege)` | **PASS** |
| **Unauthenticated Draft Isolation (API & SSR & Sitemap)** | `GET :8081/api/articles?draft=true`, `GET :8080/blog/internal-zero-trust-draft`, `GET :8080/sitemap.xml` | `0` leaked drafts in API, `HTTP 404` publicly, excluded from sitemap | Public API `1` doc (`0` drafts), SSR `HTTP 404`, sitemap `leakedDraft=false` | **PASS** |
| **HMAC Webhook Signature Verification** | `POST :8080/api/webhooks/cms-revalidate` with bad `x-covision-signature` + Vitest unit suite | `HTTP 401`, cache untouched | Live endpoint returned `HTTP 401`; Vitest verified `crypto.timingSafeEqual` rejects tampered payload/signature | **PASS** |
| **Webhook Replay Attack Rejection** | Signed webhook payload with timestamp aged `-600s` (`> 300s` window) -> `POST :8080/api/webhooks/cms-revalidate` + Vitest `-450s` test | `HTTP 401`, rejected cleanly | Live endpoint returned `HTTP 401`; Vitest rejected `-450s` expired timestamp | **PASS** |
| **Environment Variable Handling** | Inspected `.gitignore`, `.env.poc.example`, `cms-client.ts`, `db.ts` | Real secrets never committed; `.env.poc` gitignored; secrets read only in server runtime | `.env.poc` gitignored; `.env.poc.example` holds placeholder tokens only; browser `LivePreviewCanvas` receives public origin string (`publicCmsUrl`), never secret tokens | **PASS** |
| **Public JS/CSS/HTML Bundle Secret Audit** | Scanned `/app/.output/public/` inside rebuilt `covision_poc_web` container + local `.output/public` via `verify-docker-poc.mjs` | Zero occurrences of `CMS_PREVIEW_SECRET`, `CMS_WEBHOOK_SECRET`, DB passwords, MinIO keys, or service credentials | `NO_SECRETS_IN_REBUILT_WEB_PUBLIC` (`6` built client files checked, `0` leaks) | **PASS** |
| **Image Upload Security (MIME Enforcement)** | Authenticated `POST :8081/api/media` uploading disguised `xss.svg` (`image/svg+xml` containing `<script>`) and `bad.html` (`text/html`) | Rejected with `HTTP 400 ValidationError` | `xss.svg` -> `400 ("Invalid MIME type: application/xml.")`; `bad.html` -> `400 ("File type text/html (from extension html) is not allowed.")`; valid PNG -> `201` | **PASS** |
| **Rich-Text Rendering XSS Safety** | Code audit of [LexicalRenderer.tsx](file:///d:/office/days/covision_website/poc/web/src/components/LexicalRenderer.tsx) (`1–86`) + Chromium test | Plain text JSX-escaped (no `dangerouslySetInnerHTML`); links restricted to `https://`, `http://`, or single-slash `/` relative paths | React renders `{node.text ?? ''}` safely; `^https?:\/\/|^\/(?!\/)` blocks `javascript:`, `data:`, `vbscript:`, and `//` protocol-relative URLs | **PASS (Audit)** |
| **HTTP Security Headers** | Inspected headers on `:8080/`, `:8080/preview/articles/...`, and `:8080/assets/*` | Safe framing, `nosniff`, strict preview `noindex` & `no-store` | `/` -> `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`; Preview -> `Cache-Control: no-store, no-cache, must-revalidate`, `X-Robots-Tag: noindex, nofollow`, `CSP: frame-ancestors 'self' http://localhost:8081 http://localhost:3001` | **PASS** |

---

## 2. Security Limitations & What Remains Unverified Before Production

These limitations were directly observed in Phase 2 / 2.1 and MUST be addressed during Phase 3–4 before opening to the public internet:

1. **Preview Secret Transmitted via URL Query String (`?secret=...`):**
   - *Limitation:* Current iframe URL carries `CMS_PREVIEW_SECRET` as a query parameter (`http://localhost:8080/preview/articles/<slug>?secret=...`), which risks logging in reverse-proxy access logs and browser history/Referrer headers on production domains.
   - *Required Fix:* Replace static `?secret=` with short-lived per-session signed HMAC tokens (expiring e.g. in 5–15 minutes) or authenticated Payload user session cookie validation, plus `Referrer-Policy: no-referrer` on `/preview/*`.
2. **Cross-Domain Cookie Behavior in Live Preview Merge (`MERGE_NO_COOKIE`):**
   - *Observed Behavior:* Direct test of `POST :8081/api/articles/2` with `X-Payload-HTTP-Method-Override: GET` **without** the Admin session cookie returned only incoming payload keys (`title`, empty `seo`) without persisted DB draft fields/relations.
   - *Required Fix:* In production HTTPS, host CMS on a same-site subdomain (`cms.covisioninfotech.com`) or proxy the Live Preview `requestHandler` server-side through TanStack Start so draft relations remain protected and functional even under third-party cookie restrictions.
3. **Missing Explicit Upload `fileSize` Limit on `Media` Collection:**
   - *Limitation:* [Media.ts](file:///d:/office/days/covision_website/poc/cms/src/collections/Media.ts) validates MIME types (`png`, `jpeg`, `webp`) via magic bytes, which blocked SVG/HTML cleanly, **but does not yet set an explicit max upload byte cap** to prevent memory exhaustion on large image uploads via `sharp`.
   - *Required Fix:* Add upload `limits: { fileSize: 10 * 1024 * 1024 }` (or desired limit) + Caddy `request_body { max_size ... }`.
4. **JSON-LD `<script>` Inline Escaping (`blog.$slug.tsx:79`):**
   - *Limitation:* `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />` does not escape `<` characters inside CMS strings (`</script>` injection possibility by compromised CMS editors).
   - *Required Fix:* Replace `<` with `\\u003c` after `JSON.stringify(jsonLd)`.
5. **Untested Production Edge Controls (Out of Phase 2 Scope):**
   - **Rate Limiting & Bot Protection:** Contact/lead forms (`Turnstile` token validation per Decision 6) and login brute-force throttling at Caddy/WAF are **not yet implemented** (deferred to Phase 3).
   - **TLS / HTTPS & Admin Network Restriction:** Local Caddy runs with `auto_https off` over `http://localhost`; public TLS, Cloudflare WAF/Access gating on `/admin`, and firewall port blocking (`5432`, `9000`, `3000`, `3001`) are **unverified** until staging VPS deployment (Phase 5).
   - **Non-Root Container Hardening (`minio-prep` & Volume ACLs) / Automated `pg_dump` Encryption:** Backup encryption and S3 per-prefix embargoed draft privacy remain unimplemented until Phase 3/5.
   - **Automated Lexical XSS Unit Test:** Rich-text escaping was verified by static code inspection of `LexicalRenderer.tsx` rather than a dedicated runtime Vitest DOM injection test.
