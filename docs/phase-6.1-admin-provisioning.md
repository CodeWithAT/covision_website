# Phase 6.1 — Hardened Admin Provisioning & Account Lifecycle

**CLI Tool:** [admin-cli.mjs](file:///d:/office/days/covision_website/apps/web/scripts/admin-cli.mjs)<br>
**Admin User Service:** [user-service.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/user-service.ts)<br>
**Auth Service:** [auth-service.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/auth-service.ts)

---

## 1. Security Controls Implemented

| Control | Implementation Details |
| --- | --- |
| **No Hardcoded Default Admin / Password** | Source code, migrations, and compose templates never insert or default any `admin_users` account or password. `create-admin` fails without an explicit password. |
| **Safe CLI Secret Handling** | Passing `--password` directly as a CLI argument is **rejected** to protect process lists (`ps`) and shell histories. Operators must supply `--password-env=<VAR>`, `--password-stdin`, or an interactive masked TTY prompt (`--interactive`). |
| **Strong Hashing & Complexity** | Passwords must be 12–128 chars containing uppercase, lowercase, and at least one digit/symbol. Hashed using 16-byte random salt + 64-byte `crypto.scryptSync` (`scrypt$<salt>$<hex>`), verified via `crypto.timingSafeEqual`. |
| **Duplicate Email Protection** | `create-admin` runs strict `INSERT` after email uniqueness check and aborts cleanly with `DUPLICATE_EMAIL` if an admin already exists (removing silent overwrite risk). |
| **Role Validation** | Strict check against `super_admin`, `admin`, `sales_manager`, `marketing_admin`, `editor`, `viewer`, reinforced by PostgreSQL `admin_users_role_chk`. |
| **Immediate Session Revocation on Privilege/State Changes** | Both `admin-cli.mjs update-user` and `/api/admin/users` (`updateAdminUserAccount`) run in a transaction with `FOR UPDATE` locking and execute `UPDATE admin_sessions SET revoked_at = NOW()` whenever `role` changes, `is_active` is set to `false`, or password resets. |
| **Zero Public Admin Registration** | Audited `apps/web/src/routes/api/`: zero public signup/register routes exist. Creating/modifying admins over HTTP strictly requires an active `super_admin` session (`users:manage` + CSRF). |
| **Audit Logging** | CLI creates/updates insert sanitized records (`admin_user.cli_created`, `admin_user.cli_updated`) with `sessionsRevoked` count and zero password/secret fields. |

---

## 2. Initial Super Admin Setup Instructions

```powershell
# 1) Ensure PostgreSQL migrations 0000..0002 are applied
npm --prefix apps/web run db:migrate

# 2) Provision the first Super Admin safely via environment variable (PowerShell example)
$env:INITIAL_SUPER_ADMIN_PASS = "Replace-With-Strong-Unique-Secret!"
node apps/web/scripts/admin-cli.mjs create-admin `
  --email "ops-lead@covisioninfotech.com" `
  --name "CoVision Operations Lead" `
  --role super_admin `
  --password-env INITIAL_SUPER_ADMIN_PASS
Remove-Item Env:INITIAL_SUPER_ADMIN_PASS

# 3) Or use masked interactive prompt in a terminal TTY
node apps/web/scripts/admin-cli.mjs create-admin --email "ops-lead@covisioninfotech.com" --name "CoVision Operations Lead" --role super_admin --interactive

# 4) Safely update role or suspend user (automatically revokes active sessions)
node apps/web/scripts/admin-cli.mjs update-user --email "ops-lead@covisioninfotech.com" --role viewer
node apps/web/scripts/admin-cli.mjs list-users
```
