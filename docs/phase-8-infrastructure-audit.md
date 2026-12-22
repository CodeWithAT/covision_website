# Phase 8 — Infrastructure, Docker & Linux VPS Readiness Audit

> **Scope:** Evaluation of `docker-compose.poc.yml`, `infra/docker/docker-compose.yml`, `infra/docker/Caddyfile`, Dockerfiles, healthchecks, restart policies, resource planning, firewall boundaries, and Linux VPS portability (without assuming GoDaddy VPS provisioning has occurred).

---

## 1. Current Staging Container Inspection (`covision_poc_*`)

Live runtime inspection (`docker ps` & `docker inspect`):

| Service Container | Base Image | Runtime User | Restart Policy | Healthcheck State | Port Binding (Staging) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `covision_poc_web` | `node:24-bookworm-slim` | `webuser` (UID `1001`) | `unless-stopped` | `healthy` (`/api/health`) | `127.0.0.1:3000->3000` |
| `covision_poc_worker` | `node:24-bookworm-slim` | `webuser` (UID `1001`) | `unless-stopped` | `healthy` (`:3002/healthz`) | Internal `3000/tcp` + `3002` health |
| `covision_poc_cms` | `node:24-bookworm-slim` | `nextjs` (UID `1001`) | `unless-stopped` | `healthy` (`:3001/healthz`) | `127.0.0.1:3001->3001` |
| `covision_poc_postgres` | `postgres:17-alpine` | `postgres` (dropped internally) | `unless-stopped` | `healthy` (`pg_isready`) | `127.0.0.1:54325->5432` |
| `covision_poc_minio` | `cgr.dev/chainguard/minio:latest` | `65532` (non-root) | `unless-stopped` | `none` | `127.0.0.1:9000-9001` |
| `covision_poc_caddy` | `caddy:2-alpine` | default | `unless-stopped` | `none` | `127.0.0.1:8080-8081` |

---

## 2. Infrastructure Findings Register

### `P8-HIGH-01` — Production Compose Blueprint (`infra/docker/docker-compose.yml`) Incomplete for Startup
- **Severity:** High
- **Affected component:** `infra/docker/docker-compose.yml` (lines 1–100).
- **Evidence:** Direct file read shows:
  1. Services `web` and `caddy` specify `depends_on: cms: condition: service_healthy`, **but `cms`, `web`, `minio`, and `caddy` have no `healthcheck` block** in `infra/docker/docker-compose.yml` — Compose will fail startup validation on `service "cms" has no healthcheck`.
  2. None of `postgres`, `minio`, `cms`, `web`, or `notification-worker` attach `env_file` or explicit environment mappings in `infra/docker/docker-compose.yml`.
  3. Non-root MinIO (`UID 65532`) lacks the `minio-prep` volume permission init service present in `docker-compose.poc.yml`.
  4. Container `logging` rotation limits (`max-size`, `max-file`) and memory/CPU reservations are unset.
- **Recommended correction:** Port validated healthchecks (`web`, `cms`, `minio`, `caddy`), `minio-prep`, `.env.production` `env_file` injection, `json-file` log rotation (`max-size: "25m"`, `max-file: "5"`), and container memory limits into `infra/docker/docker-compose.yml` before VPS deployment.
- **Verification status:** Open (verified by reading both Compose files).
- **External approval / credentials required:** No for fixing blueprint; Yes for production `.env` secrets & VPS provisioning.

### `P8-HIGH-02` — Docker Web Image Omits `node_modules` Needed by CLI Operational Scripts
- **Severity:** High
- **Affected component:** `apps/web/Dockerfile` (`runner` stage lines 14–31), `apps/web/scripts/{admin-cli,db-cli,db-recovery-drill,verify-smtp}.mjs`.
- **Evidence:** Executing `docker exec covision_poc_web node scripts/verify-smtp.mjs` failed with `ERR_MODULE_NOT_FOUND: Cannot find package 'nodemailer'` because `/app/apps/web` has `hasNodeModules: false` (`package.json` and `scripts/` are copied without `node_modules` or bundled CLI targets).
- **Recommended correction:** Extend `apps/web/scripts/build-worker.mjs` (or add `scripts/build-cli.mjs`) to bundle `admin-cli`, `db-cli`, `db-recovery-drill`, and `verify-smtp` into `.output/cli/` with zero external `node_modules` runtime dependency, OR install pruned production `node_modules` in the `runner` stage.
- **Verification status:** Open (reproduced directly inside live `covision_poc_web`).
- **External approval / credentials required:** No.

### `P8-LOW-02` (Infra Scope) — Add MinIO Healthcheck, Caddy Admin Off Check & Log Rotation
- **Severity:** Low
- **Affected component:** `docker-compose.poc.yml`, `infra/docker/Caddyfile`.
- **Evidence:** `covision_poc_minio` and `covision_poc_caddy` report `Health=none`; `infra/docker/Caddyfile` configures HTTP `:80` / HTTPS `:443` automatic TLS cleanly, routes `@preview` / `@public` security headers, and strips downstream CSP (`header_down -Content-Security-Policy`) cleanly, though no ACME ops email (`email ops@covisioninfotech.com`) or edge `client_max_body_size` is explicitly declared for general web uploads.
- **Recommended correction:** Add `mc ready local` or `/minio/health/live` healthcheck on `minio`, `caddy` admin off / `/metrics` check or `wget --spider http://127.0.0.1:80` / `2019` check, explicit TLS contact email in `infra/docker/Caddyfile`, and Docker daemon log rotation.
- **Verification status:** Open.
- **External approval / credentials required:** Yes (TLS ops contact address if desired at launch).

---

## 3. Target Linux VPS Architecture & Host Requirements (Portable Blueprint)

Assuming a clean Ubuntu 24.04 LTS VPS (GoDaddy VPS or equivalent Linux provider, **not yet provisioned**):

1. **Minimum Recommended Sizing:** `4 vCPU`, `8 GB RAM`, `80 GB NVMe SSD` (accommodates PostgreSQL 17, Payload Next.js build/runtime, TanStack SSR Node 24, outbox worker, MinIO media store, Caddy proxy, and OS/Docker image headroom + swap/backups).
2. **Host Firewall (`ufw` / Cloud Security Group):**
   - Allow ONLY inbound TCP `22` (SSH key-only, Fail2ban protected), `80` (ACME HTTP-01 challenge + HTTP->HTTPS redirect), and `443` (HTTPS public web & CMS).
   - Explicitly **DENY** external access to `3000`, `3001`, `3002`, `5432`, `54325`, `9000`, `9001` (bind Docker host ports only on `127.0.0.1` or internal Docker bridge only).
3. **TLS Automation:** Handled automatically by Caddy v2 (`Let's Encrypt` / `ZeroSSL`) once DNS `A` records (`covisioninfotech.com`, `www.covisioninfotech.com`, and `cms.covisioninfotech.com` if CMS Admin is enabled) point to the VPS public IPv4. **Do not enable Caddy TLS before DNS cutover.**
4. **CMS Admin Network Protection Recommendation:** Either protect `cms.covisioninfotech.com` behind VPN / IP allowlist (`remote_ip`) at Caddy OR keep Payload CMS behind private SSH tunnel / Basic Auth layer on top of Payload JWT login, reducing attack surface on `/admin` and `/api/*`.
5. **Disk & Log Management:** Configure `/etc/docker/daemon.json` (`log-driver: json-file`, `max-size: 25m`, `max-file: 5`), prune unused build caches safely (`docker image prune` without `volume prune`), and monitor root disk usage (`df -h` alert threshold `> 80%`).
