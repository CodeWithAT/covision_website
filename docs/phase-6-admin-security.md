# Phase 6 — Admin Security & Access Control

**Security Guard & RBAC Modules:**
- [permissions.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/permissions.ts)
- [http-guard.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/http-guard.ts)
- [auth-service.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/auth-service.ts)
- [user-service.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/user-service.ts)
- [audit-service.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/audit-service.ts)

---

## 1. Authentication & Session Lifecycle

- **Password Storage:** random 16-byte salt + 64-byte `crypto.scryptSync` digest (`scrypt$<saltHex>$<derivedHex>`), compared via `crypto.timingSafeEqual` in [security-helpers.ts](file:///d:/office/days/covision_website/apps/web/src/server/db/security-helpers.ts).
- **Sessions:** opaque 32-byte random tokens stored hashed (`SHA-256`) inside `admin_sessions`. Cookie `covision_admin_sid` uses `HttpOnly`, `SameSite=Strict`, `Path=/`, 8-hour expiry (`ADMIN_SESSION_TTL_MS`), and `Secure` when served over HTTPS.
- **Instant Revocation:** changing a user's `isActive` to `false`, changing their `role`, or resetting their password inside `updateAdminUserAccount()` atomically sets `admin_sessions.revokedAt = NOW()` so stale sessions fail validation immediately.
- **Identity Separation from Payload CMS:** `admin_users` (in `covision_app`) and Payload CMS `users` (in `covision_cms`) do **not** share cookies, JWTs, or SSO tokens.

---

## 2. Server-Enforced RBAC Matrix

Authorization is enforced server-side on every API handler via `requireAdminPermission()` / `requireAdminApiAuth()` + `validateAdminCsrf()`. Frontend tab hiding is purely UX convenience.

| Role | Dashboard (`dashboard:view`) | Leads Read (`leads:read`) | Leads Write (`leads:write`) | Newsletter Read / Write | Newsletter CSV Export | Notifications Read | Notifications Retry / Outbox Flush | Audit Logs Read (`audit:read`) | Users Read / Manage |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `super_admin` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes / Yes |
| `admin` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes / No |
| `sales_manager` | Yes | Yes | Yes | **No (`403`)** | **No (`403`)** | Yes | **No (`403`)** | **No (`403`)** | **No (`403`)** |
| `marketing_admin` | Yes | **No (`403`)** | **No (`403`)** | Yes | Yes | Yes | **No (`403`)** | **No (`403`)** | **No (`403`)** |
| `editor` (Legacy) | Yes | **No (`403`)** | **No (`403`)** | **No (`403`)** | **No (`403`)** | Yes | **No (`403`)** | **No (`403`)** | **No (`403`)** |
| `viewer` (Read-Only) | Yes | Yes | **No (`403`)** | **No (`403`)** | **No (`403`)** | Yes | **No (`403`)** | **No (`403`)** | **No (`403`)** |

---

## 3. CSRF, Rate Limiting, Input Validation & Caching Controls

- **Anti-CSRF Protection:** All mutating requests (`POST`, `PATCH`, `PUT`, `DELETE`) across `/api/admin/*` including `/api/admin/auth/login` and `/api/admin/auth/logout` pass `validateAdminCsrf()`, enforcing both the `x-covision-csrf: 1` custom request header and strict same-origin matching against `Origin` / `Referer`.
- **Rate Limiting:** `POST /api/admin/auth/login` enforces Postgres-backed rate limiting (`admin_login:<ipHash>`, limit `15` requests per `15` minutes).
- **Schema Validation:** All JSON inputs use strict Zod schemas (`AdminLoginSchema`, `UpdateLeadWorkflowSchema`, `AddLeadNoteSchema`, `AdminUpdateNewsletterSchema`, `RetrySchema`, `OutboxProcessSchema`, `CreateAdminUserSchema`, `UpdateAdminUserSchema`).
- **Response Cache & Robot Indexing Prevention:** Every `/api/admin/*` response emits `Cache-Control: no-store, private, max-age=0`, `Pragma: no-cache`, and `X-Content-Type-Options: nosniff`; Nitro route rules and `/admin` `<head>` metadata enforce `noindex, nofollow, noarchive`.

---

## 4. PII Protection, CSV Formula Sanitization & Audit Immutability

- **Dashboard PII Isolation:** Roles lacking `leads:read` (such as `marketing_admin`) receive aggregate counts on `/api/admin/overview`, while `recentEnquiries` returns `[]` with `recentEnquiriesRestricted: true`.
- **Subscriber Privacy:** `sales_manager`, `editor`, and `viewer` receive `403 FORBIDDEN` on `/api/admin/newsletter`, `/api/admin/newsletter/$id`, and `/api/admin/newsletter/export`. Double opt-in confirmation hashes and unsubscribe token hashes are never serialized in API responses.
- **CSV Formula Neutralization:** `sanitizeCsvCell()` prefixes any exported cell starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'` before RFC 4180 CSV quoting, and logs every export in `audit_logs` (`newsletter.csv_exported`).
- **Immutable Audit History:** `/api/admin/audit-logs` exposes `GET` only and returns HTTP `405 AUDIT_IMMUTABLE` for `POST`, `PATCH`, and `DELETE`. `sanitizeAuditMetadata()` recursively redacts `password`, `token`, `secret`, `apiKey`, `authorization`, `cookie`, `smtpPass`, `confirmUrl`, `unsubscribeUrl`, `workEmail`, `email`, `phone`, `message`, and `note`.
