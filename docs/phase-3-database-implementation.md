# Phase 3 Application Database Implementation (`covision_app`)

**Engine:** PostgreSQL 17 (`postgres:17-alpine`)  
**ORM & Migration Tooling:** `drizzle-orm` + `drizzle-kit`  
**Role Model:** Dual isolated databases (`covision_cms` for `cms_role`, `covision_app` for `app_role`)

---

## 1. Schema Inventory (10 Production Tables)

Defined in [schema.ts](file:///d:/office/days/covision_website/poc/web/src/server/db/schema.ts) and versioned via [0000_initial_covision_app_schema.sql](file:///d:/office/days/covision_website/poc/web/drizzle/0000_initial_covision_app_schema.sql):

1. `admin_users` — Administrative accounts (`super_admin`, `admin`, `sales_manager`, `editor`, `viewer`), `scrypt` per-user salted password hashes, unique email index, active status flag.
2. `admin_sessions` — Server-tracked sessions (`token_hash` SHA-256 hex), FK cascade to `admin_users`, salted `ip_hash`, `revoked_at`, `expires_at`, `last_seen_at`.
3. `leads` — Enterprise enquiries (`COV-YYYY-XXXXXX` `reference_code`, contact fields, validated status & priority check constraints, FK `assigned_admin_id`, salted `ip_hash`, `user_agent_hash`, consent timestamp, unique `idempotency_key`, `retention_expires_at`).
4. `lead_status_history` — Immutable workflow audit trail (`previous_status`, `new_status`, FK `lead_id`, FK `changed_by_admin_id`, reviewer note).
5. `newsletter_subscriptions` — Consent-tracked subscriber store (`pending_verification`, `active`, `unsubscribed`, `bounced`), SHA-256 hashed confirmation/unsubscribe tokens (`confirmation_token_hash`, `unsubscribe_token_hash`), salted `consent_ip_hash`.
6. `notification_outbox` — Transactional outbox (`event_type`, `aggregate_type`, `aggregate_id`, JSON `payload`, `status`: `pending | processing | sent | failed | dead_letter`, `attempt_count`, `max_attempts`, `next_attempt_at`, `correlation_id`).
7. `notification_logs` — Immutable delivery log linked to `notification_outbox` (`channel`, `provider`, `attempt_number`, `delivery_status`: `sent | failed | simulated`, `provider_message_id`, `error_message`).
8. `audit_logs` — Unified structured audit stream across public mutations, admin logins/logouts, lead workflow changes, and CMS revalidation webhooks (`actor_type`, `actor_id`, `action`, `resource_type`, `resource_id`, `correlation_id`, salted `ip_hash`, `metadata` JSONB). Replaced the Phase 2 bootstrap `poc_audit_logs` table.
9. `idempotency_records` — Unique `(scope, idempotency_key)` deduplication and persistent replay store backing both lead submissions (`lead_submit`) and single-use preview auth (`preview_jti`, `preview_session`).
10. `rate_limit_buckets` — Fixed-window PostgreSQL rate limiter (`(bucket_key, window_start)` unique index with atomic increment `request_count >= 1` check constraint and automatic pruning of expired windows).

---

## 2. Migrations & Reversible Rollback

- Forward SQL migration generated with `drizzle-kit generate` at [0000_initial_covision_app_schema.sql](file:///d:/office/days/covision_website/poc/web/drizzle/0000_initial_covision_app_schema.sql).
- Reversible down migration stored at [0000_initial_covision_app_schema.down.sql](file:///d:/office/days/covision_website/poc/web/drizzle/down/0000_initial_covision_app_schema.down.sql).
- Programmatic runner ([migrate.ts](file:///d:/office/days/covision_website/poc/web/src/server/db/migrate.ts)) and CLI ([db-cli.mjs](file:///d:/office/days/covision_website/poc/web/scripts/db-cli.mjs)) execute `up` and transactional `down` (removing the corresponding `drizzle.__drizzle_migrations` entry atomically).
- Containerized `web` image copies `/app/drizzle` (`Dockerfile`), running `ensureAppSchemaReady()` cleanly under least-privilege `app_role`.

---

## 3. Transactional Outbox & Retry Guarantees

- `submitLeadWithOutbox()` ([leads/service.ts](file:///d:/office/days/covision_website/poc/web/src/server/leads/service.ts)) atomically checks idempotency (`idempotency_records`) and inserts into `leads`, `lead_status_history`, `notification_outbox`, and `audit_logs` inside a single PostgreSQL transaction.
- `processNotificationOutboxBatch()` ([outbox-worker.ts](file:///d:/office/days/covision_website/poc/web/src/server/notifications/outbox-worker.ts)) claims due rows using `SELECT ... FOR UPDATE SKIP LOCKED`, dispatches via pluggable `MailTransport` ([mailer.ts](file:///d:/office/days/covision_website/poc/web/src/server/notifications/mailer.ts)), logs every attempt to `notification_logs`, applies exponential backoff (`min(3600s, 15s * 2^(attempt-1))`), and transitions exhausted jobs to `dead_letter`.
- Verified end-to-end in [phase3b-db.test.ts](file:///d:/office/days/covision_website/poc/web/tests/phase3b-db.test.ts) against an isolated scratch PostgreSQL database: migration up, full rollback (`0` public tables), clean re-application, transactional lead+outbox commit, idempotency replay/conflict (`409`), rate limit (`429`), failed delivery backoff -> `dead_letter`, and multi-instance `PostgresPreviewReplayStore` persistence.
