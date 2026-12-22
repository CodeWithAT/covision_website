# Phase 8 — Database Architecture, Backup & Disaster Recovery Plan

> **Scope:** Independent audit of `covision_cms` & `covision_app_staging` / `covision_app` PostgreSQL 17 databases, migration integrity, connection pooling, automated off-host backup/retention strategy, MinIO media recovery, outbox recovery, and verified disposable recovery drills.

---

## 1. Audited Database State & Isolation Verification

Observed directly against live PostgreSQL `17-alpine` (`covision_poc_postgres`):

| Database | Owner | Live Size | Tables / Indexes | Applied Migrations | Purpose & Safety Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`covision_cms`** | `cms_role` (`rolsuper=false`) | `33.3 MB` | `185` tables | `4` Payload migrations ending `20261221_120000_phase6_2_saas_slug_reconciliation` | Authoring content, versions, globals, media metadata (`cms_role` isolated from app DB) |
| **`covision_app_staging`** | `app_role` (`rolsuper=false`) | `9.3 MB` | `13` tables / `49` indexes across tables | `4` Drizzle migrations (`0000`–`0003_phase7_analytics_events`) | Clean staging CRM, outbox, worker heartbeats, audit logs, telemetry |
| **`covision_app`** *(Historical PoC)* | `app_role` (`rolsuper=false`) | `10.1 MB` | Original pre-staging dataset | Archived isolation | Holds `140` historical `notification_outbox` rows (`124` pending, `16` sent); strictly preserved untouched |

### Verified Database Properties
- **Transaction Safety & Idempotency:** Lead creation (`leads` + `lead_status_history` + `notification_outbox` + `audit_logs` + `idempotency_records`), outbox claiming (`FOR UPDATE SKIP LOCKED`), and admin workflow transitions execute inside explicit PostgreSQL transactions (`db.transaction(...)`).
- **Indexes & Constraints:** `analytics_events` includes `(event_name, dedupe_key)` partial unique index; `notification_outbox` includes `(status, updated_at)` processing recovery index; `leads`, `newsletter_subscriptions`, `admin_sessions`, and `rate_limit_buckets` carry verified primary/unique/check constraints.
- **Connection Pooling (`apps/web/src/server/db/client.ts`):** Singleton `pg.Pool` defaults `max: 20` (`PG_POOL_MAX`), `idleTimeoutMillis: 10000`, `connectionTimeoutMillis: 5000`; `covision_app` and `covision_cms` pools remain completely separate. *(In production VPS with `web` + `notification-worker` + `cms`, verify total `max` connections stay comfortably under PostgreSQL `max_connections` default `100`: `20 web + 10 worker + 20 cms = 50 < 100`.)*

---

## 2. Database Findings Register

| ID | Severity | Component | Finding | Recommended Correction |
| :--- | :--- | :--- | :--- | :--- |
| `P8-MED-02` | Medium | PostgreSQL `app_role` & `audit_logs` | `PUBLIC` grants are cleanly empty (`publicGrants: []`), **however** `app_role` owns `covision_app_staging` & holds `DELETE`/`TRUNCATE` privileges on `audit_logs`. | Use separate `app_migrator` owner for `db:migrate`; strip `UPDATE, DELETE, TRUNCATE` on `audit_logs` for runtime `app_role` (or add immutability trigger). External creds needed only during VPS provisioning. |
| `P8-HIGH-03` (DB init) | High | `infra/postgres/init-databases.sql` | Script embeds fixed dev passwords `cms_poc_dev_password_2026` / `app_poc_dev_password_2026`. | Never reuse hardcoded PoC SQL passwords on production VPS; provision unique 32+ char passwords per role. |

---

## 3. Production Backup, Retention & Media Strategy

Because VPS local disks can fail cleanly alongside Docker host corruption, backups **must leave the VPS (off-host object storage or encrypted remote bucket)** before launch.

### Schedule & Retention Policy
- **PostgreSQL (`covision_cms` + `covision_app` independently):**
  - **Daily Automated Dump (02:00 UTC):** Compressed `pg_dump --format=custom --no-owner` for BOTH `covision_cms` and `covision_app`, checksummed (`sha256sum`), encrypted with `age` / GPG using an offline public key, and pushed to off-host storage.
  - **Pre-Deploy Snapshot:** Mandatory `pg_dump` before running any schema migration (`db-cli.mjs up` or `payload migrate`).
  - **Retention:** `14` daily backups + `8` weekly backups + `6` monthly backups.
- **MinIO Media (`covision-media` bucket):**
  - Run `mc mirror --overwrite --remove` (or `rclone sync` to encrypted external S3/B2/Object Storage) hourly/daily for `covision-media` alongside CMS DB dumps so database media URLs stay consistent with stored blobs.
- **Target Recovery Objectives:**
  - **RPO:** `<= 24 hours` daily DB (`<= 1 hour` if WAL archiving / hourly delta enabled post-launch).
  - **RTO:** `< 30 minutes` full container + database + media restore on clean Linux VPS.

---

## 4. Verified Recovery Drill Evidence (Disposable DB Only)

Executed safely against isolated temporary databases (`covision_app` and `covision_app_staging` remained completely untouched):
- **`node scripts/db-recovery-drill.mjs`:** Passed cleanly -> `{"ok":true,"database":"covision_recovery_drill_tmp","verifiedTables":13}` (`0000` through `0003` Drizzle migrations cleanly applied and dropped).
- **`tests/phase3b-db.test.ts`:** Passed reversible rollback & re-apply across all 4 migrations (`0003 -> 0002 -> 0001 -> 0000 -> 0003`) on ephemeral `covision_app_poc_test`.

### Production Disaster Recovery Restore Procedure (Operator Runbook)
1. Stop `web`, `notification-worker`, and `cms` before DB restore to avoid stale connection locks (`docker compose stop web notification-worker cms`).
2. Verify SHA-256 checksum and decrypt latest off-host dump files (`covision_cms_*.dump` & `covision_app_*.dump`).
3. **Never restore directly onto an unverified database first:** test `pg_restore` into temporary verification DB, confirm table counts (`13` tables app / Payload tables CMS), then swap cleanly or restore target database (`--clean --if-exists`).
4. Restore MinIO `covision-media` objects cleanly (`mc mirror`), start `cms` (`payload migrate:status`) -> `web` -> `notification-worker`.
5. **Notification Outbox Post-Restore Rule:** Before starting `notification-worker` after restoring an older snapshot, audit `SELECT status, COUNT(*) FROM notification_outbox GROUP BY status;` — mark stale test/obsolete pending rows if re-delivery would email historical visitors unintentionally!
