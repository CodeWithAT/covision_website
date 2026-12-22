# Phase 6.1 — Security Verification Report

**Assessed Subsystems:** `/admin` Console, `/api/admin/*`, `scripts/admin-cli.mjs`, `mailer.ts`, `outbox-worker.ts`, Public Lead & Newsletter Ingestion

---

## 1. Authentication, Session Expiry & Revocation

- Sessions use opaque 32-byte tokens stored SHA-256 hashed in `admin_sessions` with `covision_admin_sid` (`HttpOnly; SameSite=Strict; Max-Age=28800`; `Secure` on `https://`).
- Expired or revoked sessions are rejected atomically by `validateAdminSessionFromRequest()`.
- Role updates, password resets, or `isActive=false` through either `POST/PATCH /api/admin/users` or `scripts/admin-cli.mjs update-user` execute `UPDATE admin_sessions SET revoked_at = NOW()` inside the same transaction so stale privileges cannot persist.

---

## 2. CSRF, RBAC, Rate Limiting & Data Boundary Verification

| Threat / Control | Verification Evidence |
| --- | --- |
| **CSRF on Auth & Mutations** | `validateAdminCsrf()` requires `x-covision-csrf: 1` AND strict `Origin`/`Referer` matching on `/api/admin/auth/login`, `/api/admin/auth/logout`, and every mutating `/api/admin/*` route (`403` confirmed in unit + live Nitro E2E tests). |
| **Server-Side RBAC Enforcement** | Tested `viewer`, `sales_manager`, `marketing_admin`, and `super_admin` across live HTTP handlers: unauthorized role calls return `403`, unauthenticated calls return `401`. `sales_manager` and `viewer` cannot read subscriber PII or export CSV; `marketing_admin` sees `recentEnquiriesRestricted: true` and `[]` in overview; `audit_logs` returns `405 AUDIT_IMMUTABLE` on `POST`/`PATCH`/`DELETE`. |
| **Login Rate Limiting** | `POST /api/admin/auth/login` limits requests to `15` attempts per `15` minutes keyed by `admin_login:<ipHash>` in PostgreSQL `rate_limit_buckets`. |
| **Credential & PII Leakage Defense** | `sanitizeMailError()` scrubs SMTP passwords, base64 auth strings, AUTH commands, and bearer tokens before persistence/response. `redactOutboxPayload()` scrubs `confirmUrl`, `unsubscribeUrl`, `token`, `secret`, `password`, `message`, `phone`. `sanitizeAuditMetadata()` redacts sensitive keys recursively. CSV export applies `sanitizeCsvCell()` against formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`). |
| **Admin Isolation from Crawlers & Caches** | Nitro routes emit `Cache-Control: no-store, private, max-age=0`, `X-Content-Type-Options: nosniff`, and `/admin/**` sets `X-Robots-Tag: noindex, nofollow, noarchive`. |
| **Public Registration Surface** | Verified all files in `apps/web/src/routes/api/`: zero registration/signup routes exist for admin accounts; all user provisioning APIs require `users:manage` (`super_admin`). |
