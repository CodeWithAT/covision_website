# 10 — Infrastructure, Hosting & Deployment Architecture

**Status:** Phase 1 Design (No DNS changes, no provisioning executed in Phase 0/1)

---

## 1. Hosting Strategy & Provider Evaluation

Because CoVision requires **Node.js + Docker Compose + PostgreSQL + Caddy + provider independence** (removing Vercel dependency while keeping GoDaddy solely as DNS registrar):

| Option Category | Example Providers | Specs / Typical Monthly Cost Range *(Verify exact live pricing at procurement `[External Dependency]`)* | CPU / RAM Fit (Web + CMS + PG17 + Caddy) | Portability & Trade-offs |
| :--- | :--- | :--- | :--- | :--- |
| **Dedicated Cloud VPS (Recommended Baseline)** | Hetzner Cloud (e.g., `CX32`/`CPX31` EU/SG/US), DigitalOcean Droplet (4GB–8GB), Linode / Akamai, AWS Lightsail | Typically ~$15–$48/mo depending on 4–8 GB RAM, 2–4 vCPU, 80–160 GB NVMe SSD + snapshot backups (+20%) | **4 GB RAM / 2 vCPU** minimum comfortable baseline (8 GB recommended for Production with staging separation on another VPS) | Maximum portability (`docker compose` runs identically anywhere); automated snapshots available; team owns OS patching & unattended security upgrades (`ufw`, `fail2ban`, SSH keys) |
| **Managed Kubernetes / Container PaaS (Scale Option)** | AWS ECS / EKS, DigitalOcean App Platform, Coolify self-managed on VPS | Higher base cost ($50–$150+/mo) unless self-managed Coolify on VPS | Auto-scaling & zero-downtime blue/green built-in | Harder initial ops if overkill for Phase 1–9; easy upgrade path later because app is already pure Docker containers |
| **Separate Managed PostgreSQL (Optional Scale)** | Managed PG (DO / Hetzner / RDS) + App VPS | +$15–$30/mo managed DB tier | Frees VPS RAM + built-in PITR/failover | Easy upgrade path: change `DATABASE_URL` env var with zero app code edits |

### Sizing Recommendation
- **Staging Environment (`staging.covisioninfotech.com`):** Separate VPS (`2 vCPU / 4 GB RAM / 40+ GB NVMe`) running full staging Docker Compose stack (`web` + `cms` + `postgres` + `caddy`). Never share production database or production object-storage bucket with staging.
- **Production Environment (`covisioninfotech.com` + `cms.covisioninfotech.com`):** Dedicated VPS (`4 vCPU / 8 GB RAM / 80+ GB NVMe`) + automated off-host encrypted backups + provider daily VM snapshots.

---

## 2. Docker & Docker Compose Architecture (Design Blueprint)

### Multi-Stage `Dockerfile.web` (TanStack Start + Node `22.22+` LTS)
- Base image: `node:22-alpine` (pin `>= 22.22` tag matching Nitro `engines.node`).
- Stage 1 (`deps`): `npm ci`
- Stage 2 (`builder`): `npm run build` producing `.output/` (Nitro) or `dist/` + Drizzle migration runner bundle.
- Stage 3 (`runner`): Non-root user (`node`), copies `.output/` (and Drizzle migration files/scripts), exposes `3000`, `HEALTHCHECK` against `http://127.0.0.1:3000/api/health`, runs `node .output/server/index.mjs`.

### Production `docker-compose.yml` Services
1. **`caddy` (`caddy:2-alpine`)**:
   - Exposes `80`, `443/tcp`, `443/udp` (HTTP/3).
   - Persistent volumes: `caddy_data`, `caddy_config`.
   - Routes `covisioninfotech.com` -> `web:3000`, `www.covisioninfotech.com` -> `301` redirect to apex, `cms.covisioninfotech.com` -> `cms:3001`.
2. **`web` (TanStack Start SSR)**:
   - Internal port `3000` (not bound to public `0.0.0.0`), depends cleanly on `postgres` (healthy) & `cms`.
   - Runs Drizzle migrations via pre-start release command (`npx drizzle-kit migrate` on deploy).
3. **`cms` (Payload CMS 3 or Strapi 5)**:
   - Internal port `3001`, depends on `postgres` (healthy).
   - Persistent media volume only as fallback; primary media points to S3-compatible / Bunny Storage bucket.
4. **`postgres` (`postgres:17-alpine`)**:
   - Internal port `5432`, persistent volume `pg_data`, healthcheck `pg_isready`, tuning for VPS RAM.
5. **`backup` (lightweight scheduled `pg_dump` sidecar / host cron)**:
   - Dumps `covision_cms` and `covision_app` separately (`pg_dump -Fc`), encrypts archives (or transfers over TLS via `rclone` / S3 CLI) to off-site S3/R2/Bunny backup bucket daily, retains 7 daily / 4 weekly / 3 monthly backups.

---

## 3. GoDaddy DNS Cutover Policy (Future Phase — Do Not Execute Now)

- **Registrar Retained:** GoDaddy stays domain registrar and authoritative DNS provider.
- **No Premature Modifications:** Zero DNS edits during Phases 0–8.
- **Cutover Sequence (Phase 9 After Full Staging & Production Validation):**
  1. Lower DNS TTL to `600s` (10 min) 24 hours ahead of cutover.
  2. Add staging subdomain `A` record (`staging` -> Staging VPS IP) first and verify SSL/SSR/CMS end-to-end.
  3. Add CMS subdomain `A` record (`cms` -> Production VPS IP).
  4. Verify Caddy TLS cert readiness and run smoke suite via host override (`--resolve covisioninfotech.com:443:<VPS_IP>`).
  5. Switch apex `@` `A` record (currently Vercel `76.76.21.21`) -> Production VPS IP and `www` `CNAME` -> `@`. Keep Vercel deployment intact as warm fallback during 48-hour hypercare rollback window.

---

## 4. Rollback & Backup Restore Testing Procedure

- **App Rollback:** Previous immutable Docker image tags (`ghcr.io/codewithat/covision-web:<git-sha>`) kept locally/in registry; rollback executes `IMAGE_TAG=<prev> docker compose up -d web` + reverse Drizzle down migration only if schema-breaking (prefer strictly backward-compatible expand/contract DB migrations so code rollbacks never require destructive DB rollbacks).
- **Backup Restore Drill:** Monthly/pre-launch automated verification restores the latest `.dump` archive into an ephemeral `postgres:17` test container and validates table row counts (`leads`, `blog_posts`, `services`, `users`).
