# Phase 6.2 — Zoho SMTP Verification & External Dependency Status

**Branch:** `staging`<br>
**Active Staging Mail Provider:** `MAIL_PROVIDER=logging-stub` (in gitignored `.env.staging`)<br>
**Target Zoho Configuration Contract:** `SMTP_HOST=smtp.zoho.in`, `SMTP_PORT=465`, `SMTP_SECURE=true`, `SMTP_REQUIRE_TLS=true`, `SMTP_CONNECTION_TIMEOUT_MS=10000`, `SMTP_GREETING_TIMEOUT_MS=10000`, `SMTP_SOCKET_TIMEOUT_MS=15000`

---

## 1. Credential Audit & Strict Safety Compliance

- Audited workspace `.env.poc` and `apps/web/.env.example`: **no live Zoho SMTP credentials (`SMTP_USER`, `SMTP_PASS`, `ZOHO_MAIL_USER`, `ZOHO_MAIL_APP_PASSWORD`) are configured in workspace environment files.**
- In strict adherence to Phase 6.2 security rules:
  - No credentials were invented, guessed, reused from unrelated HRMS deployments, logged, or requested via interactive prompts.
  - None of the `140` historical `covision_app.notification_outbox` records (`124` pending, `16` sent across synthetic `.local` / `.example` addresses) were transmitted or touched.
- Executed `node apps/web/scripts/verify-smtp.mjs --dotenv=.env.staging`:
  - Observed exit code `0`:
    `{"ok":false,"configured":false,"message":"SMTP credentials are not configured (set SMTP_USER/SMTP_PASS or ZOHO_MAIL_USER/ZOHO_MAIL_APP_PASSWORD). No external connection attempted."}`

---

## 2. Protocol & Transport Verification (Controlled Loopback Mock SMTP)

While external live Zoho authentication/delivery remains **UNVERIFIED / EXTERNAL BLOCKER**, the exact `SmtpMailTransport` implementation ([`apps/web/src/server/notifications/mailer.ts`](../apps/web/src/server/notifications/mailer.ts)) was verified end-to-end against a controlled local TCP mock SMTP server inside [`apps/web/tests/phase6_1-operations.db.test.ts`](../apps/web/tests/phase6_1-operations.db.test.ts):

- `SmtpMailTransport.verifyConnection()` handshake success against live SMTP server (`250 OK`).
- Authentication rejection (`535`) handling verifying `sanitizeMailError()` scrubs raw credentials, base64 auth tokens, URLs, and bearer tokens into `[REDACTED]`.
- Socket timeout enforcement (`400ms` stall simulation).
- Rich HTML + plain-text `lead.created` / `lead.auto_reply` message transmission (`250 OK`) without throwing or duplicating delivery logs.

---

## 3. Outbox State Semantics Enforced in Staging

- In staging with `MAIL_PROVIDER=logging-stub`, processed outbox items transition to outbox `status = 'sent'` ONLY with `notification_logs.provider = 'logging-stub'` and `notification_logs.delivery_status = 'simulated'`.
- Dashboard metrics ([`apps/web/src/server/admin/notifications-admin-service.ts`](../apps/web/src/server/admin/notifications-admin-service.ts)) explicitly distinguish `simulatedLogs` from `verifiedDeliveredLogs`, ensuring simulated staging executions never falsely report live SMTP inbox delivery (`verifiedDelivered: false` until `zoho-smtp` returns a real `250 OK` provider message ID).

---

## 4. Remaining External Dependency to Unlock Live Zoho Verification

To execute the live Zoho SMTP gate in staging without code changes:

1. Inject authorized staging values into gitignored `.env.staging` (`MAIL_PROVIDER=zoho-smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `LEADS_NOTIFICATION_EMAIL`).
2. Run `node apps/web/scripts/verify-smtp.mjs --dotenv=.env.staging` and confirm `{"ok":true,"configured":true,"provider":"zoho-smtp",...}`.
3. Restart `web` and `notification-worker` with updated `.env.staging` and run one controlled lead submission targeting a single authorized internal test mailbox, confirming both SMTP `250 OK` provider acceptance and actual recipient inbox arrival.
