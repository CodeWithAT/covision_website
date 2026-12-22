# Phase 6.2 — Background Notification Worker Verification

**Container Service:** `notification-worker` (`covision_poc_worker`)<br>
**Entrypoint:** `.output/worker/index.mjs` (`node scripts/build-worker.mjs`)<br>
**Staging Database:** `covision_app_staging` (isolated from `covision_app`)

---

## 1. Historical Outbox Safety Audit (`covision_app`)

Before constructing the worker container, the existing `140` records in `covision_app.notification_outbox` were audited cleanly (with personal email local-parts redacted):

- **By status:** `pending: 124`, `sent: 16`, `processing: 0`, `failed: 0`, `dead_letter: 0`
- **By domain bucket:**
  - `covisioninfotech.local`: `69` pending, `8` sent (`lead.created` / `lead_internal_alert`)
  - `covision-test.example`: `55` pending, `8` sent (`newsletter.confirmation_requested` / `newsletter_double_opt_in`)
  - Real customer/external domains: `0`
- **Action taken:** Left `covision_app` completely untouched (`124` pending, `16` sent, `46` simulated logs, `77` leads, `63` subscribers) and routed Docker staging `web` + `notification-worker` exclusively to isolated `covision_app_staging`.

---

## 2. Live Docker Worker Verification Results

| Test Scenario | How Exercised in Staging | Observed Verification Outcome |
| --- | --- | --- |
| **Scheduled Polling & Health** | Booted `covision_poc_worker` with `OUTBOX_POLL_INTERVAL_MS=5000`, `OUTBOX_BATCH_SIZE=10`, `OUTBOX_LOCK_TIMEOUT_SECONDS=120` | `GET http://127.0.0.1:3002/healthz` returned `200 OK` (`dbHealthy: true`); `worker_heartbeats` updated continuously (`status='running'`, `batches_processed` incrementing monotonically, `consecutive_errors=0`). |
| **Web Enqueue -> Auto Worker Claim** | Submitted `POST /api/leads` + `POST /api/newsletter` to `web` (`OUTBOX_INLINE_DISPATCH=false`) with zero manual flush calls | `web` queued `lead.created` & `newsletter.confirmation_requested` as `pending`; within one `5s` poll cycle `covision_poc_worker` automatically claimed both rows, recorded `1` `notification_logs` entry each (`provider='logging-stub'`, `delivery_status='simulated'`), and set outbox `status='sent'`. |
| **Container Restart + Stale-Lease Recovery** | Seeded expired `'processing'` lease (`updated_at = NOW() - 10m`), ran `docker restart covision_poc_worker`, polled `/api/ready` & `notification_outbox` | Worker restarted healthy cleanly, reclaimed the expired `>120s` processing lease (`status='sent'`, `attempt_count=1`, `log_count=1`), created zero duplicate logs, and resumed heartbeat updates. |
| **Retries, Duplicate Prevention & Dead-Letter** | Executed `apps/web/tests/phase6_1-operations.db.test.ts` + `phase3b-db.test.ts` via `startOutboxWorkerDaemon()` and `processNotificationOutboxBatch()` | Verified `FOR UPDATE SKIP LOCKED` locking, pre-send `notification_logs` duplicate-guard skip on pre-delivered crashed jobs, exponential backoff transitions (`failed`), `dead_letter` exhaustion at `maxAttempts`, and `SIGTERM` graceful stop marking heartbeat `stopped`. |

---

## 3. UI & Admin Visibility Verification

- Confirmed `GET /api/admin/notifications` and `/admin` -> **Notifications** tab in Chromium render active `worker_heartbeats` (`covision-outbox-e6e8dfa62e0b-1`, `running`, poll interval `5000ms`), outbox counts, and simulated vs verified delivery indicators.
- Confirmed zero manual `/api/admin/outbox` flush calls were needed during ordinary worker operation.
