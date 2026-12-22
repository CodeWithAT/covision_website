# Phase 8 — Email Delivery & Outbox Notification Readiness

> **Audit Date:** 2026-12-22<br>
> **Live Mailbox Status:** **BLOCKED** — Real production Zoho SMTP credentials are **not** configured in staging (running `MAIL_PROVIDER=logging-stub`), so live external mailbox delivery could **not** be executed. Zero synthetic/mock claims are reported as live Zoho delivery.

---

## 1. Audited Configuration & Code Inspection

| Component / Check | Verified Behavior / Observation | Readiness State |
| :--- | :--- | :--- |
| **Environment Contract (`mailer.ts`)** | `readSmtpEnvConfig()` supports `SMTP_USER`/`SMTP_PASS` (or `ZOHO_MAIL_*` aliases), `SMTP_HOST` (auto-defaults `smtp.zoho.in` for `@zohomail.in`, else `smtp.zoho.com`, or `SMTP_REGION` map), `SMTP_PORT` (`465`), `SMTP_SECURE` (`true`), `SMTP_REQUIRE_TLS`, and strict timeouts (`10s` connect/greeting, `15s` socket) | Verified Ready in code |
| **Current Staging Config (`.env.staging`)** | `mailProvider: "logging-stub"`, `smtpHost: "smtp.zoho.in"`, `smtpPort: "465"`, `smtpSecure: "true"`, `hasSmtpUser: false`, `hasSmtpPass: false`, `outboxInlineDispatch: "false"` | **Blocked (No live credentials configured)** |
| **Background Worker (`worker-runner.ts` & `outbox-worker.ts`)** | Active container `covision_poc_worker` runs `node .output/worker/index.mjs`; live `worker_heartbeats` shows `"status": "running"`, `"batchesProcessed": 164`, `"consecutiveErrors": 0`, polling PostgreSQL `covision_app_staging` every `5000ms` | Verified Running & Healthy |
| **Concurrency, Stale Lease & Duplicate Protection** | Outbox claims due jobs atomically with `SELECT ... FOR UPDATE SKIP LOCKED`, recovers stalled `'processing'` leases after `OUTBOX_LOCK_TIMEOUT_SECONDS`, re-checks `notificationLogs` (`deliveryStatus = 'sent'`, `provider != 'logging-stub'`) before sending to prevent duplicate email delivery, retries with exponential backoff (`15s * 2^(n-1)`, capped `3600s`), and moves exhausted jobs to `dead_letter` | Verified in `phase6_1-operations.db.test.ts` (`3/3` pass) |
| **Graceful Shutdown & Log Sanitization** | `SIGTERM`/`SIGINT` drains active batch & closes transporter; `sanitizeMailError()` strips auth blobs, tokens, passwords & user strings before persistence/logging; `sanitizeMailHeader()` strips `\r\n` injection | Verified Ready |
| **Email Templates (`mailer.ts`)** | `buildLeadNotificationEmail`, `buildLeadConfirmationAutoReplyEmail` (guarded by `shouldSendVisitorAutoReply` blocking `.example`/`.local`/`.test`/`.invalid`/`noreply` addresses & loops + setting `Auto-Submitted: auto-replied`), and `buildNewsletterNotificationEmail` escape HTML cleanly via `escapeMailHtml()` | Verified Ready |
| **Historical Outbox Isolation** | `covision_app` (`140` total: `124` pending, `16` sent) stays cleanly isolated from `covision_app_staging` (`12` sent) — preventing accidental blast to old test/historical visitors | Verified Safely Isolated |

---

## 2. Email & Notification Findings Register

### `P8-CRIT-01` — Zoho SMTP Production Credentials Missing & Live Send Unverified
- **Severity:** Critical
- **Affected component:** `apps/web/src/server/notifications/mailer.ts`, `notification-worker`, `.env.staging` / production `.env`.
- **Evidence:** Live check of `covision_poc_worker` `:3002/healthz` shows `"provider": "logging-stub"`; running `node scripts/verify-smtp.mjs --dotenv=.env.staging` returned `{"ok":false,"configured":false,"message":"SMTP credentials are not configured..."}`.
- **Recommended correction:** Obtain approved Zoho Mail account (`smtp.zoho.in` / regional host) and app-specific password for production, set `MAIL_PROVIDER=zoho-smtp`, run `verify-smtp.mjs`, send 1 controlled test enquiry to an approved internal test mailbox, and confirm `notification_logs.delivery_status = 'sent'` & `verified_delivered` status in `/admin`.
- **Verification status:** **BLOCKED** (external Zoho credentials required). Mock SMTP integration tests (`phase6_1-operations.db.test.ts`) pass with a controlled TLS/SMTP mock server.
- **External approval / credentials required:** Yes — Zoho Mail account + App Password + sender approval.

### `P8-HIGH-02` (Mail Tooling Impact) — Container `verify-smtp.mjs` Fails Without Bundled CLI Dependencies
- **Severity:** High
- **Affected component:** `apps/web/Dockerfile` (`runner` stage), `apps/web/scripts/verify-smtp.mjs`.
- **Evidence:** `docker exec covision_poc_web node scripts/verify-smtp.mjs` threw `ERR_MODULE_NOT_FOUND: Cannot find package 'nodemailer'`.
- **Recommended correction:** Bundle CLI scripts cleanly during image build (or include pruned prod `node_modules`) so `docker exec` SMTP verification works directly inside production containers.
- **Verification status:** Open.
- **External approval / credentials required:** No.

---

## 3. Pre-Cutover Mail Activation Checklist
1. Never leave `MAIL_PROVIDER=logging-stub` in production (set `MAIL_PROVIDER=zoho-smtp`, `OUTBOX_INLINE_DISPATCH=false`).
2. Verify SPF, DKIM, and DMARC DNS records on GoDaddy for `covisioninfotech.com` / Zoho sender domain (**external approval required — never auto-edit DNS**).
3. Start production with an empty/clean `notification_outbox` (do NOT migrate the `124` pending legacy rows from `covision_app`).
4. Trigger one authorized test lead submission and confirm `/admin` Notifications tab shows `Delivered (Verified)` + real Zoho SMTP `messageId`.
