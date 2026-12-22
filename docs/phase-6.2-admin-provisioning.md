# Phase 6.2 — Operations Admin Provisioning, RBAC & Session Security

**CLI Entrypoint:** [`apps/web/scripts/admin-cli.mjs`](../apps/web/scripts/admin-cli.mjs)<br>
**Web Operations Console Route:** `/admin` ([`apps/web/src/routes/admin.tsx`](../apps/web/src/routes/admin.tsx))<br>
**Identity Separation:** Operations console (`admin_users` / `admin_sessions` in `covision_app_staging`) remains cleanly separated from Payload CMS (`users` in `covision_cms`); navigation between `/admin` and Payload CMS (`http://localhost:8081/admin`) uses an explicit link without fabricating SSO.

---

## 1. CLI Provisioning & Secret Handling Verification

Executed against live `covision_app_staging`:

- **Raw CLI Secret Rejection:** `admin-cli.mjs create-admin ... --password <value>` rejected execution with `"Passing raw --password on the command line is disabled for security. Use --password-env=<ENV_VAR>, --password-stdin, or interactive prompt."`
- **Super Admin Creation:** Provisioned `ops-superadmin@covision.invalid` (`role=super_admin`) using `--password-env` with scrypt (`scrypt$<salt>$<64-byte-hash>`) and password complexity enforcement without printing credentials.
- **Duplicate Email Guard:** Repeated `create-admin` on the same email rejected with `DUPLICATE_EMAIL`.
- **Viewer Account Provisioning:** Provisioned `ops-viewer@covision.invalid` (`role=viewer`) via `--password-env` for least-privilege RBAC and revocation testing.

---

## 2. Live HTTP & Browser Auth / RBAC / Session Revocation Tests

All checks executed against live Docker container `covision_poc_web` via Caddy (`http://127.0.0.1:8080`):

| Verification Check | Observed HTTP / UI Outcome |
| --- | --- |
| Unauthenticated `/api/admin/auth/me` & `/api/admin/overview` | Rejected cleanly with `401 Unauthorized`; zero CRM records leaked. |
| Cross-Origin / Missing CSRF on `POST /api/admin/auth/login` | Rejected cleanly with `403 Forbidden` (`evil-attacker.invalid` origin). |
| `super_admin` Login, Persistence, Logout | `POST /api/admin/auth/login` issued `HttpOnly covision_admin_sid` cookie (`200`); `GET /api/admin/auth/me` persisted (`200`); `POST /api/admin/auth/logout` cleared session -> subsequent `GET /api/admin/auth/me` returned `401`. |
| `viewer` Least-Privilege RBAC | `GET /api/admin/overview` allowed (`200`); `GET /api/admin/newsletter/export` blocked (`403`); `POST /api/admin/outbox` blocked (`403`). |
| Immediate Session Revocation on Account Update | Running `admin-cli.mjs update-user --email ops-viewer@covision.invalid --active false` reported `sessionsRevoked=1` and logged `admin_user.cli_updated`; next request using previously active `viewer` session cookie immediately returned `401`. |
| CRM Workflow UI (`/admin` in Chromium) | Verified UI login, real PostgreSQL KPI cards, Lead CRM listing/detail drawer (`status='qualified'`, follow-up timestamp, status history, internal note), Newsletter subscriber listing + CSV export, live `covision_poc_worker` heartbeat visibility under Notifications, Audit Logs table, mobile `390x844` responsiveness (`<=1px` overflow), keyboard `Tab` focus movement, and UI sign-out. |
