# 09 — Security Architecture

**Status:** Phase 1 Security Design (Addressing Verified Phase 0 Risks)

---

## 1. Critical Risks Verified in Current Codebase (Phase 0)

| Severity | Verified Location | Issue | Target Remediation |
| :--- | :--- | :--- | :--- |
| **CRITICAL** | `src/services/resendService.ts:20, 108` | Reads `import.meta.env.VITE_RESEND_API_KEY` client-side. Any secret prefixed `VITE_` is embedded in browser JS bundles. | Delete `VITE_RESEND_API_KEY`; move Resend dispatch strictly to TanStack Start server (`RESEND_API_KEY` runtime env only). |
| **HIGH** | `src/services/resendService.ts:50-95` | Unescaped string interpolation (`${formData.fullName}`, `${formData.message}`) inside outbound HTML email allows HTML/phishing markup injection into corporate inbox emails. | Strict server-side `escapeHtml()` sanitizer + Zod schema length/character enforcement before rendering email template. |
| **HIGH** | `src/services/resendService.ts:137-154` & `ContactSection.tsx:126` | Silently catches email API failures and falls back to synthetic success (`isSimulation`) + confetti celebration, masking dropped customer leads. | Remove simulation fallback in production; show confirmation strictly after Postgres transaction commits; log & surface real errors cleanly. |
| **HIGH** | `ContactSection.tsx` & `GetInTouchBanner.tsx` | Zero rate limiting, zero bot/spam verification (Turnstile), zero server validation, zero persistence. | PostgreSQL IP-hash sliding-window rate limiter + Cloudflare Turnstile verification + Zod server validation. |
| **MEDIUM** | `public/sellix.html`, `public/senior_image_catalog.zip` | Unrelated third-party template (`Sellix`) and 12.24 MB zip archive publicly exposed at domain root. | Remove unused template artifacts before production cutover. |
| **MEDIUM** | Dynamic Rich Content Risk | Potential future XSS if CMS rich-text is stored or rendered as raw unverified HTML strings (`dangerouslySetInnerHTML`). | Render CMS Lexical / Blocks JSON natively as safe React components; reject `<script>` / event-handler payloads and disallow arbitrary HTML/JS blocks in CMS schemas. |

---

## 2. Target Security Controls

### 2.1 Secret Management & Runtime Isolation
- **Strict Prefix Rule:** Never name any API key, token, DSN, or signing key with `VITE_*`.
- **Docker Env Injection:** Secrets (`POSTGRES_PASSWORD`, `CMS_API_TOKEN`, `CMS_WEBHOOK_SECRET`, `CMS_PREVIEW_SECRET`, `RESEND_API_KEY`, `AUTH_SESSION_SECRET`, `TURNSTILE_SECRET_KEY`, `STORAGE_SECRET_KEY`) reside only in server `.env` (gitignored, mode `0600` on VPS) and Docker runtime `env_file`.
- **Separate DB Credentials:** `app_role` has privileges strictly on `covision_app`; `cms_role` has privileges strictly on `covision_cms`. Neither uses the `postgres` superuser in runtime containers.

### 2.2 Authentication, Sessions & RBAC
- **Editorial CMS Auth:** Managed natively by Payload 3 / Strapi 5 (`admin`, `editor`, `author` roles) behind HTTPS (`cms.covisioninfotech.com`) with minimum password length `>= 12`, login rate limiting, and optional TOTP/2FA or IP allowlist / VPN restriction via Caddy for `/admin` hardening.
- **Application Ops Auth (`/admin`):** Separate Argon2id (`node:crypto` or `@node-rs/argon2`) password hashing, cryptographically random 256-bit opaque session tokens stored as SHA-256 hashes in `admin_sessions`, `HttpOnly; Secure; SameSite=Lax; Path=/` cookies, idle/absolute TTL expiration, and CSRF origin/token checks on state-changing admin endpoints.

### 2.3 Media Upload Security
- Validate MIME magic bytes (not file extension alone) + enforce max size limits (`10 MB` images/docs, configurable video limit via pre-signed upload).
- Strip EXIF GPS metadata on uploaded photos where applicable.
- Reject executable uploads (`.html`, `.js`, `.php`, `.sh`, `.svg` unless sanitized/admin-restricted; note `.svg` can carry inline `<script>`, so serve untrusted SVG downloads with `Content-Disposition: attachment` or admin-only allowlist).

### 2.4 HTTP Security Headers (Caddy + SSR Middleware)
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN` (relaxed via CSP `frame-ancestors 'self' https://cms.covisioninfotech.com` only on preview routes so CMS Live Preview iframe functions securely)
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: geolocation=(), microphone=(), camera=()`
- Content-Security-Policy tailored for CoVision assets, CDN domain, Google Fonts (or self-hosted fonts), Turnstile, and video embeds.
