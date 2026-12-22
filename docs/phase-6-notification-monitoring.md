# Phase 6 — Notification Outbox & Delivery Verification Monitoring

**Worker & Mailer Modules:**
- [outbox-worker.ts](file:///d:/office/days/covision_website/apps/web/src/server/notifications/outbox-worker.ts)
- [mailer.ts](file:///d:/office/days/covision_website/apps/web/src/server/notifications/mailer.ts)
- [notifications-admin-service.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/notifications-admin-service.ts)
- [NotificationsSection.tsx](file:///d:/office/days/covision_website/apps/web/src/components/admin/NotificationsSection.tsx)

---

## 1. Outbox Execution Architecture

CoVision uses a PostgreSQL transactional outbox (`notification_outbox` + `notification_logs`) rather than unqueued fire-and-forget SMTP calls:

1. Public lead creation (`submitLeadWithOutbox`) and newsletter opt-in (`subscribeNewsletter`) write `notification_outbox` rows atomically inside the same PostgreSQL transaction as the primary record.
2. Public API handlers invoke `processNotificationOutboxBatch()` immediately after committing, and administrators with `notifications:retry` permission (`super_admin`, `admin`) can also trigger `POST /api/admin/outbox` (`Process Pending Outbox`) or per-job retries (`POST /api/admin/notifications/retry`).
3. Worker concurrency uses `SELECT ... FOR UPDATE SKIP LOCKED` in `outbox-worker.ts`, incrementing `attempt_count`, recording immutable attempt logs in `notification_logs`, and scheduling exponential backoff retries capped at 3600s (`failed` -> `dead_letter` once `attemptCount >= maxAttempts`).

---

## 2. Truthful Delivery Verification (`verified_delivered` vs `simulated_only`)

`getMailTransport()` in `mailer.ts` resolves one of three runtime transports:
- `zoho-smtp`: when `MAIL_PROVIDER=zoho-smtp` (or SMTP credentials `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` are configured).
- `http-relay`: when `MAIL_PROVIDER=http-relay` (or `MAIL_WEBHOOK_URL` is configured).
- `logging-stub`: default safe fallback in local/test environments without SMTP/relay secrets; emits `deliveryStatus: 'simulated'`.

In Phase 6, `computeDeliveryVerificationState()` refuses to report simulated stub logs as real email delivery:
- **`verified_delivered`**: `outbox.status === 'sent'` **and** `notification_logs` contains `deliveryStatus = 'sent'` from a live provider (`provider !== 'logging-stub'`) with a provider message ID.
- **`simulated_only`**: `outbox.status === 'sent'` backed only by `logging-stub` (`deliveryStatus = 'simulated'`). The UI and retry API explicitly surface a warning banner stating external delivery is unverified.
- **`pending` / `processing` / `failed` / `dead_letter`**: surfaced with `attemptCount`, `maxAttempts`, `lastAttemptAt`, and `lastError`.

---

## 3. Duplicate Prevention & Credential Safety

1. **Duplicate Email Prevention:** `retryOutboxJobAdmin()` locks the target `notification_outbox` row with `SELECT ... FOR UPDATE`, inspects all `notification_logs` rows for that `outboxId`, and rejects (`409 CONFLICT`) if:
   - Any prior `notification_logs` entry already has `deliveryStatus = 'sent'` from a non-stub provider (`DUPLICATE_DELIVERY_PREVENTED`),
   - Or the job status is already `'sent'` or `'processing'`,
   - Or the job status is `'pending'` (`RETRY_NOT_ELIGIBLE`).
   Only `'failed'` or `'dead_letter'` jobs without prior confirmed delivery are eligible for manual retry.
2. **Secret Redaction:** `getTransportRuntimeStatus()` returns only boolean configuration flags (`smtpConfigured`, `webhookConfigured`, `isLiveTransportConfigured`) and mode name — never SMTP passwords, API keys, host credentials, or webhook secrets. `redactOutboxPayload()` scrubs `confirmUrl`, `unsubscribeUrl`, `token`, `apiKey`, `secret`, and `password` before returning payload inspection data to the browser.
