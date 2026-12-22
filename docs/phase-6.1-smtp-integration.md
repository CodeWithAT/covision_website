# Phase 6.1 — Zoho SMTP Integration & Verification Guide

**Mailer Implementation:** [mailer.ts](file:///d:/office/days/covision_website/apps/web/src/server/notifications/mailer.ts)<br>
**Outbox Dispatcher:** [outbox-worker.ts](file:///d:/office/days/covision_website/apps/web/src/server/notifications/outbox-worker.ts)<br>
**CLI Connectivity Check:** [verify-smtp.mjs](file:///d:/office/days/covision_website/apps/web/scripts/verify-smtp.mjs)<br>
**Admin API Handshake Endpoint:** `POST /api/admin/notifications/verify-smtp` ([notifications_.verify-smtp.ts](file:///d:/office/days/covision_website/apps/web/src/routes/api/admin/notifications_.verify-smtp.ts))

---

## 1. Environment Configuration & Aliases

Both `.env.example` (`ZOHO_MAIL_*` keys) and standard `SMTP_*` variables are now unified cleanly in `readSmtpEnvConfig()` and `readSmtpTransportRuntimeOptions()` without hardcoding any credentials or reusing third-party HRMS credentials:

| Variable | Purpose | Default / Behavior |
| --- | --- | --- |
| `MAIL_PROVIDER` | Explicit transport override | `'zoho-smtp'`, `'http-relay'`, or `'logging-stub'` (stub overrides SMTP cleanly for dry runs) |
| `SMTP_USER` / `ZOHO_MAIL_USER` | Zoho mailbox account | Required to activate SMTP; never defaulted in code |
| `SMTP_PASS` / `ZOHO_MAIL_APP_PASSWORD` | Zoho app-specific password | Required; injected only via server env / secret manager |
| `SMTP_HOST` / `ZOHO_SMTP_HOST` | Explicit SMTP relay hostname | Only uses `smtp.zoho.in` if `SMTP_REGION=in` or `@zohomail.in` domain when explicitly selected |
| `SMTP_REGION` | Region host selector (`in`, `com`/`us`, `eu`, `au`, `jp`) | Maps cleanly when `SMTP_HOST` is omitted |
| `SMTP_PORT` | SMTP port (`465` SMTPS or `587` STARTTLS) | Default `465` |
| `SMTP_SECURE` | Direct TLS (`true` for 465, `false` for STARTTLS 587) | Derived from `port === 465` unless overridden |
| `SMTP_REQUIRE_TLS` | Force STARTTLS upgrade on port `587` | `true` on port `587` when `secure=false` |
| `SMTP_CONNECTION_TIMEOUT_MS` | TCP handshake timeout | `10000` ms (clamped `1000..60000`) |
| `SMTP_GREETING_TIMEOUT_MS` | SMTP greeting timeout | `10000` ms (clamped `1000..60000`) |
| `SMTP_SOCKET_TIMEOUT_MS` | Post-handshake I/O timeout | `15000` ms (clamped `1000..120000`) |
| `LEADS_NOTIFICATION_EMAIL` / `LEAD_NOTIFICATION_EMAIL` / `ADMIN_INBOX_EMAIL` | Internal team alert destination | Fallback to `SMTP_USER` / `ZOHO_MAIL_USER` / `covisioninfotech@zohomail.in` |

---

## 2. Outbox-First Delivery & Error Sanitization

- **Tracked Visitor Auto-Replies:** `/api/leads` no longer bypasses the outbox with an untracked fire-and-forget `sendMail()` call; eligible visitor confirmations (`shouldSendVisitorAutoReply()`) are queued as `lead.auto_reply` (`templateKey: lead_visitor_confirmation`) into `notification_outbox` and rendered cleanly using `buildLeadConfirmationAutoReplyEmail()`.
- **Rich Email Rendering in Worker:** `outbox-worker.ts` renders HTML + plain text + `Reply-To` headers for `lead.created`, `lead.auto_reply`, and `newsletter.confirmation_requested`.
- **Credential Redaction (`sanitizeMailError()`):** SMTP passwords, `ZOHO_MAIL_APP_PASSWORD`, base64-encoded AUTH payloads, `AUTH PLAIN`/`AUTH LOGIN` lines, Bearer tokens, and URL-embedded credentials are scrubbed cleanly into `[REDACTED]` prior to storing `last_error`, writing `notification_logs`, or logging structured JSON events.

---

## 3. Connection Verification Procedure (Without Sending Real Mail)

To verify SMTP credentials and TLS handshake in staging/production **without dispatching external emails**:

```bash
npm --prefix apps/web run smtp:verify
# Or from /admin -> Notifications tab -> "Verify SMTP" (POST /api/admin/notifications/verify-smtp)
```

Both paths invoke `nodemailer`'s `transporter.verify()`, log an audit event (`notification.smtp_verified`) without secrets, and distinguish states truthfully across `/admin`:

- **Queued** (`pending`): waiting in `notification_outbox` for worker pickup or retry window.
- **Processing** (`processing`): currently locked via `FOR UPDATE SKIP LOCKED`.
- **Delivered (Verified)** (`verified_delivered`): `notification_logs` holds `deliveryStatus = 'sent'` from a non-stub provider (`zoho-smtp` / `http-relay`) with a provider message ID.
- **Simulated (Stub)** (`simulated_only`): processed locally by `logging-stub`; explicitly flagged as unverified externally.
- **Failed / Dead Letter** (`failed` / `dead_letter`): retry count, `lastError`, and next exponential attempt timestamp visible in admin console.

> **Current `.env.poc` Status:** Local `.env.poc` leaves `SMTP_USER` / `SMTP_PASS` unset and defaults `MAIL_PROVIDER=logging-stub`. Live Zoho SMTP delivery to an external mailbox has not yet been executed against external Zoho servers and requires authorized staging secrets.
