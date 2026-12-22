# Phase 8 — Enterprise Application, API & Container Security Audit

> **Audit Scope:** Authentication, sessions, RBAC, CSRF, XSS/injection, SSRF, file uploads, rate limiting, CORS/CSP, cookies, webhooks, idempotency, audit logs, secrets management, Docker runtime privileges, and PostgreSQL least privilege across `staging`.

---

## 1. Security Controls Verified Passing

| Control Domain | Verified Implementation | Test / Code Evidence |
| :--- | :--- | :--- |
| **Password Hashing & CLI Security** | `scrypt` (`16`-byte random salt, 64-byte key, `crypto.timingSafeEqual`); `admin-cli.mjs` enforces 12+ char complexity (`PASSWORD_COMPLEXITY_REGEX`), rejects CLI `--password`, supports `--password-env` / `--password-stdin`, revokes sessions on role/deactivation | `security-helpers.ts`, `admin-cli.mjs`, `phase6_1-operations.db.test.ts` (`3/3` pass) |
| **Admin Sessions & Expiry** | `crypto.randomBytes(32)` opaque token SHA-256 hashed in `admin_sessions`; 8-hour TTL (`ADMIN_SESSION_TTL_MS`); server-side revocation (`revokedAt`) checked on every API call | `auth-service.ts` lines 20, 74–156; `phase6-admin.db.test.ts` |
| **RBAC Enforcement** | Server-side `requireAdminPermission(request, permission)` + `requireAdminApiAuth()` validate session and role permissions (`super_admin`, `admin`, `sales_manager`, `marketing_admin`, `editor`, `viewer`); zero client-only auth reliance | `http-guard.ts`, `permissions.ts`, `phase6-admin.db.test.ts` |
| **CSRF Protection** | Admin mutating endpoints validate custom header `x-covision-csrf === '1'` AND strict `origin` / `referer` origin match against `request.url` (`403` on mismatch); admin cookies enforce `SameSite=Strict` + `HttpOnly` + conditional `Secure` | `http-guard.ts` lines 63–115, `auth-service.ts` lines 221–231 |
| **XSS, CSV Injection & JSON-LD Safety** | Safe JSON-LD escaping (`serializeJsonLdSafe` escapes `<`, `>`, `&`, U+2028/2029); email HTML uses `escapeMailHtml()`; newsletter CSV export neutralizes formula cells (`sanitizeCsvCell` prefixes `=`, `+`, `-`, `@`); RichText lexical sanitized (`sanitizeLinkUrl`) | `packages/shared/src/security.ts`, `newsletter-admin-service.ts`, `phase7` & `owasp` tests |
| **SSRF & Open Redirect Prevention** | `isSafeHttpOrRelativeUrl()` / `sanitizeLinkUrl()` block `javascript:`, `data:`, `//protocol-relative` URLs, and control characters; redirects & preview loaders validate collection/slug against strict allowlists | `security.ts` lines 23–40, `owasp-asvs-security.unit.test.ts` |
| **CMS Media Upload Security** | Payload `beforeOperation` hook validates magic bytes (`PNG`, `JPEG`, `WEBP`), blocks SVG/HTML/XML script payloads (`containsMarkupSignature`), limits file `<= 5 MiB`, envelope `<= 6 MiB`, max `8192px` / `67M` pixels, max 4 concurrent Sharp transforms | `apps/cms/src/collections/Media.ts`, `apps/cms/src/lib/upload-security.ts` |
| **Webhook Signature & Replay Window** | `verifyWebhookSignature` enforces `HMAC-SHA256` over `${timestamp}.${rawBody}`, constant-time `timingSafeEqual`, and `300s` replay timestamp tolerance | `cms-client.ts` lines 232–255 |
| **Preview Single-Use Grants & Isolation** | `verifyPreviewGrantSignature` validates HMAC + `iss`/`aud`/`exp` (`<= 120s` TTL) + atomic single-use `jti` consumption in PostgreSQL `preview-store.ts`; `/preview/**` sends `X-Robots-Tag: noindex, nofollow, noarchive` & `Referrer-Policy: no-referrer` | `preview-auth.ts`, `vite.config.ts` |
| **Idempotency & Dependency Audit** | Public `/api/leads` enforces SHA-256 request-hash idempotency keys (`idempotency_records`, `409` on key reuse with changed payload); `npm audit --omit=dev` on `apps/web` found **`0` vulnerabilities** | `idempotency.ts`, live `npm audit --omit=dev` |
| **Robots.txt Boundary Honored** | `robots.txt` blocks `/admin`, `/admin/`, `/api/`, `/preview/` as crawler guidance only; actual access control verified live (`/api/admin/leads` -> `401`, `/admin` -> login + `noindex`) | `robots[.]txt.ts`, live `verify_phase7_live.mjs` |

---

## 2. Prioritized Security Findings Register

### `P8-HIGH-03` — Hardcoded Fallback Secrets & PoC Passwords Must Fail Closed in Production
- **Severity:** High
- **Affected component:** `apps/cms/src/payload.config.ts` (line 52), `apps/web/src/server/db/security-helpers.ts` (line 3), `infra/postgres/init-databases.sql` (lines 4, 7).
- **Evidence:** `payload.config.ts` uses `process.env.PAYLOAD_SECRET || 'poc-dev-fallback-secret-must-be-replaced'`; `security-helpers.ts` defines `FALLBACK_PEPPER = 'covision-app-local-dev-hash-pepper'`; `init-databases.sql` contains plaintext PoC passwords (`cms_poc_dev_password_2026`, `app_poc_dev_password_2026`).
- **Recommended correction:** Fail startup immediately when `NODE_ENV === 'production'` if `PAYLOAD_SECRET`, `APP_HASH_PEPPER`, `CMS_WEBHOOK_SECRET`, or `CMS_PREVIEW_SECRET` are unset or shorter than 32 characters; initialize production PostgreSQL roles with freshly generated CSPRNG passwords at provisioning time instead of running `init-databases.sql` unmodified.
- **Verification status:** Open (verified via source read).
- **External approval / credentials required:** Yes — requires generating & storing production environment secrets at deployment.

### `P8-MED-01` — Client IP Spoofing Risk via `X-Forwarded-For` Precedence
- **Severity:** Medium
- **Affected component:** `apps/web/src/server/observability/correlation.ts` (`extractClientIp`, lines 12–21), consumed by `/api/leads`, `/api/newsletter`, `/api/admin/auth/login`, `/api/telemetry`.
- **Evidence:** `extractClientIp()` selects the leftmost IP from `x-forwarded-for` before checking `x-real-ip`. Caddy (`infra/docker/Caddyfile` line 23) injects `header_up X-Real-IP {remote_host}`, whereas a client-supplied `X-Forwarded-For` header can prepend spoofed IPs to bypass per-IP rate limiting in `rate_limit_buckets`.
- **Recommended correction:** Trust edge-overwritten `x-real-ip` first (or use rightmost untrusted hop from Caddy `trusted_proxies`) inside Caddy/Node deployments so attackers cannot rotate arbitrary `X-Forwarded-For` strings to evade login/lead throttling.
- **Verification status:** Open.
- **External approval / credentials required:** No.

### `P8-MED-02` — PostgreSQL `app_role` Owns Tables & Can Mutate/Truncate `audit_logs`
- **Severity:** Medium
- **Affected component:** PostgreSQL `covision_app` / `covision_app_staging` schema grants (`infra/postgres/init-databases.sql`, Drizzle migrations `0002` & `0003`).
- **Evidence:** Live database query reported `publicGrants: []` (good), non-superuser roles (`rolsuper: false`), **but** `app_role` is `datdba` database owner of `covision_app_staging` and holds `DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE` on `audit_logs`.
- **Recommended correction:** Introduce a separate schema-owner/migration role (`app_migrator`) to run `db-cli.mjs`, keep runtime `app_role` strictly non-owner with DML privileges only, and explicitly `REVOKE UPDATE, DELETE, TRUNCATE ON TABLE audit_logs FROM app_role` (or add a PostgreSQL `BEFORE UPDATE OR DELETE` trigger) to make audit logs database-enforced append-only.
- **Verification status:** Open (verified live on `covision_app_staging`).
- **External approval / credentials required:** No.

### `P8-MED-03` — Missing `apps/cms/package-lock.json` Blocks Lockfile Integrity & Vulnerability Audits
- **Severity:** Medium
- **Affected component:** `apps/cms/package.json`, `apps/cms/Dockerfile`, `.github/workflows/ci.yml`.
- **Evidence:** `Test-Path apps/cms/package-lock.json` returned `False`; `npm --prefix apps/cms audit --omit=dev --json` failed with `ENOLOCK`; Dockerfiles run unpinned `npm install`.
- **Recommended correction:** Generate and commit `apps/cms/package-lock.json`, switch `Dockerfile` `deps` stages to `npm ci --no-audit --no-fund`, and add `apps/cms` dependency audit to CI on Node `24`.
- **Verification status:** Open.
- **External approval / credentials required:** No.

### `P8-MED-05` — Unbounded `/api/telemetry` In-Memory Rate Limit & Missing Fetch Timeouts on Helper Paths
- **Severity:** Medium
- **Affected component:** `apps/web/src/routes/api/telemetry.ts` (line 55), `apps/web/src/server/cms-client.ts` (lines 125–218).
- **Evidence:** `/api/telemetry` uses process-local `consumeInMemoryRateLimit` (`2000` max buckets) instead of PostgreSQL-backed rate limiting; legacy `cms-client.ts` `fetch` calls omit `AbortController` timeouts (unlike `content-api.ts` which enforces `8500ms`).
- **Recommended correction:** Enforce payload size limits & uniform `AbortSignal.timeout(5000)` on all `cms-client.ts` fetches; keep `consumeRateLimit` DB-backed or Nginx/Caddy edge rate limiting on `/api/telemetry` when multi-instance scaling is introduced.
- **Verification status:** Open.
- **External approval / credentials required:** No.

### `P8-LOW-02` — Localhost Origins in `payload.config.ts` CORS/CSRF & Non-Root Container Tightening
- **Severity:** Low
- **Affected component:** `apps/cms/src/payload.config.ts` (lines 56–65), `infra/docker/docker-compose.yml`, `apps/web/Dockerfile`, `apps/cms/Dockerfile`.
- **Evidence:** Container inspection showed `covision_poc_web` (`webuser`), `covision_poc_cms` (`nextjs`), `covision_poc_worker` (`webuser`), and `covision_poc_minio` (`65532`) already run non-root; however `payload.config.ts` includes `http://localhost:3000/3001/8081` unconditionally in CORS/CSRF, and Compose services omit `cap_drop: [ALL]` / `security_opt: [no-new-privileges:true]`.
- **Recommended correction:** Guard localhost origins with `process.env.NODE_ENV !== 'production'` and add `no-new-privileges:true` + `cap_drop: [ALL]` to production Compose services.
- **Verification status:** Open.
- **External approval / credentials required:** No.
