# Phase 6.1 — Automatic Notification Worker Operations

**Worker Core:** [outbox-worker.ts](file:///d:/office/days/covision_website/apps/web/src/server/notifications/outbox-worker.ts)<br>
**Daemon Runtime:** [worker-runner.ts](file:///d:/office/days/covision_website/apps/web/src/server/notifications/worker-runner.ts)<br>
**Entry & Bundler:** [worker-entry.ts](file:///d:/office/days/covision_website/apps/web/scripts/worker-entry.ts), [build-worker.mjs](file:///d:/office/days/covision_website/apps/web/scripts/build-worker.mjs)<br>
**Docker Services:** [docker-compose.poc.yml](file:///d:/office/days/covision_website/docker-compose.poc.yml), [infra/docker/docker-compose.yml](file:///d:/office/days/covision_website/infra/docker/docker-compose.yml), [apps/web/Dockerfile](file:///d:/office/days/covision_website/apps/web/Dockerfile)

---

## 1. Execution Model & Duplicate Prevention

The web application and standalone worker share PostgreSQL `notification_outbox` with strict guarantees ensuring no notification is processed twice:

1. **Separated Responsibility (`OUTBOX_INLINE_DISPATCH`):**
   - In Docker Compose (`docker-compose.poc.yml` & `infra/docker/docker-compose.yml`), the `web` container sets `OUTBOX_INLINE_DISPATCH="false"`, so web requests only enqueue transactional outbox rows and return quickly.
   - The dedicated `notification-worker` service (`node .output/worker/index.mjs`) runs continuous periodic polling against `covision_app`.
   - In single-container/serverless topologies (`OUTBOX_INLINE_DISPATCH="true"` default), inline flushes share the same SQL claim lock safely.
2. **Database-Backed Row Locking:**
   - Every poll executes `SELECT id FROM "notification_outbox" ... FOR UPDATE SKIP LOCKED` inside a transaction before transitioning claimed rows to `status = 'processing'`. Concurrent workers or manual admin flushes never claim the same row simultaneously.
3. **Pre-Send Verified-Delivery Guard:**
   - Right before calling `transport.sendMail()`, the worker queries `notification_logs` for any prior `delivery_status = 'sent'` from a non-stub provider (`provider <> 'logging-stub'`). If found (for example after a crash post-send), the job transitions cleanly to `sent` (`skippedDuplicate += 1`) without re-sending.

---

## 2. Retries, Dead-Lettering & Crash Recovery

- **Exponential Backoff:** Failures compute `next_attempt_at = now + min(3600s, 15s * 2^(attemptNumber - 1))`.
- **Dead-Letter Transition:** When `attemptCount >= maxAttempts` (default `5`), status becomes `dead_letter` for explicit admin inspection & manual eligibility-checked retry in `/admin`.
- **Stale `'processing'` Recovery After Restart:** If a container crashes mid-batch (`SIGKILL`), jobs left in `'processing'` beyond `OUTBOX_LOCK_TIMEOUT_SECONDS` (default `300s`, indexed by `notification_outbox_processing_idx`) are automatically reclaimed on subsequent polls.

---

## 3. Worker Health Monitoring & Graceful Shutdown

- **PostgreSQL Heartbeats (`worker_heartbeats` table):** Updated on startup (`running`), every completed batch, batch failures (`degraded`), and clean exit (`stopped`). `/api/admin/notifications` surfaces live worker status, poll cadence, batch counts, and stale-heartbeat detection (`updated_at > max(60s, 3 * pollIntervalMs)`) inside the `/admin` Notifications UI.
- **Container HTTP Probe (`/healthz` / `/readyz` on `WORKER_HEALTH_PORT=3002`):** Returns HTTP `200` when DB connectivity is up, worker is not shutting down, and `consecutiveErrors < 5`, and HTTP `503` otherwise.
- **Graceful Shutdown (`SIGTERM` / `SIGINT`):** Stops scheduling future polls, waits up to `10s` for the in-flight batch to finish committing, marks `worker_heartbeats.status = 'stopped'`, closes pooled SMTP sockets (`transport.close()`), closes the health HTTP server, and calls `closeAppDbPool()`.

---

## 4. Docker & Host Commands

```bash
# Build SSR server + standalone worker bundle (.output/worker/index.mjs)
npm --prefix apps/web run build

# Run worker continuously (respecting OUTBOX_POLL_INTERVAL_MS & OUTBOX_BATCH_SIZE)
npm --prefix apps/web run worker

# Execute single catch-up batch cleanly (cron / smoke verification)
node apps/web/.output/worker/index.mjs --once
```

Docker Compose builds `apps/web/Dockerfile` once and runs the worker with:
`command: ["node", ".output/worker/index.mjs"]` and `restart: unless-stopped`.
