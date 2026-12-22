# Phase 6.1 — Database Readiness, Migrations & Least-Privilege Audit

**Schema Definition:** [schema.ts](file:///d:/office/days/covision_website/apps/web/src/server/db/schema.ts)<br>
**Migrations Directory:** `apps/web/drizzle/` (`0000`, `0001`, `0002`) + `apps/web/drizzle/down/`<br>
**Initialization Script:** [init-databases.sql](file:///d:/office/days/covision_website/infra/postgres/init-databases.sql)<br>
**Recovery Drill:** [db-recovery-drill.mjs](file:///d:/office/days/covision_website/apps/web/scripts/db-recovery-drill.mjs)<br>
**Readiness Check:** [ready.ts](file:///d:/office/days/covision_website/apps/web/src/routes/api/ready.ts)

---

## 1. Version-Controlled Migration Chain

| Order | Migration Tag | Scope | Reversible Down Script |
| :---: | --- | --- | --- |
| 1 | `0000_initial_covision_app_schema` | Core 10 operational tables, FK/check constraints, baseline indexes | [0000_initial_covision_app_schema.down.sql](file:///d:/office/days/covision_website/apps/web/drizzle/down/0000_initial_covision_app_schema.down.sql) |
| 2 | `0001_phase6_crm_operations` | `lead_notes` table, `leads.follow_up_at`, CRM lifecycle statuses (`proposal_sent`, `converted`, `lost`), `marketing_admin` role, lead indexes | [0001_phase6_crm_operations.down.sql](file:///d:/office/days/covision_website/apps/web/drizzle/down/0001_phase6_crm_operations.down.sql) |
| 3 | `0002_phase6_1_worker_and_grants` | `worker_heartbeats` table, `notification_outbox_processing_idx`, conditional least-privilege DML `GRANT` on all `12` tables (including `lead_notes` & `worker_heartbeats`) to `app_role` | [0002_phase6_1_worker_and_grants.down.sql](file:///d:/office/days/covision_website/apps/web/drizzle/down/0002_phase6_1_worker_and_grants.down.sql) |

Readiness probe `/api/ready` now requires `tableCount >= 12`, and `npm --prefix apps/web run db:verify-recovery` verifies fresh-database migration of all `12` expected tables inside `covision_recovery_drill_tmp` before dropping the temporary database.

---

## 2. Live Privilege Audit & Resolution (`covision_app`)

Inspecting `covision_poc_postgres` (`127.0.0.1:54325`) revealed an operational gap from `0001`: because `0001` was applied using superuser `POSTGRES_USER`, the new `lead_notes` table lacked `app_role` table grants (`APP_DATABASE_URL` runtime role).

Applying migration `0002` cleanly resolved this while preserving **100% of existing business records** (`leads: 77`, `newsletter_subscriptions: 63`, `notification_outbox: 140`, `notification_logs: 46`, `audit_logs: 1308` at inspection time):

- `app_role` Verified Role Flags: `rolsuper=false`, `rolcreatedb=false`, `rolcreaterole=false`, `rolbypassrls=false`, `can_connect_cms=false`.
- Attempting `CREATE DATABASE` as `app_role` fails with SQLSTATE `42501: permission denied to create database`.
- `app_role` holds `{DELETE, INSERT, SELECT, UPDATE}` on `lead_notes` and `worker_heartbeats` (no `TRUNCATE`, `TRIGGER`, or `PUBLIC` grants on new operational tables) alongside all core app tables.
- All `42` indexes across the `12` `public` tables (primary keys, unique constraints, poll/processing/follow-up/assignee/audit lookup B-trees) are present and verified in PostgreSQL `pg_indexes`.
