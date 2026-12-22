# Phase 8.1 — Production vs Staging Reconciliation GO / NO-GO Report

> **Audit Date:** 2026-12-22 | **Live Production Verified:** `https://covisioninfotech.com` (Vercel Edge/Serverless from `origin/main` `8e20e7d`) | **Staging Audited:** Local Docker stack on `staging`<br>
> **Safety Compliance:** Zero production writes, zero deploys, zero DNS edits, zero test emails sent, zero credentials printed or requested.

---

## 1. Executive Decision Summary

Phase 8.1 corrects a core premise of the original Phase 8 report: **production is NOT offline or awaiting initial launch**. `https://covisioninfotech.com` is already live on **Vercel (`bom1`/`iad1`, Node `v24.24.0`)** behind GoDaddy DNS (`76.76.21.21` & `cname.vercel-dns.com`) with valid `TLSv1.3` certificates, HSTS/CSP headers, and **Zoho SMTP credentials already configured** (`GET /api/health` returns `"dependencies":{"mail":"zoho-smtp"}`).

However, live production is running commit **`8e20e7d` (`origin/main`) in `static-snapshot` mode** — meaning **PostgreSQL, Payload CMS, `/admin` CRM, MinIO, `notification-worker`, Phase 7 `301` redirects, and Phase 7.1 AI crawler rules exist only in local `staging` and are NOT yet active in production**.

### Dual-Track Readiness Decisions
1. **Current Public Marketing Site (`https://covisioninfotech.com` on Vercel `8e20e7d`):**
   - **OPERATIONAL (PUBLIC SSR LIVE — STATIC-SNAPSHOT MODE):** Public website rendering, TLS/DNS, security headers, and snapshot product/case-study pages are live (`200 OK`). Zoho SMTP is **`Configured — Delivery Not Independently Verified`** (credentials verified present via `/api/health`; live delivery/logs unverified without Vercel Dashboard access or sending test mail).
   - **Immediate Hygiene Caveats on Current Live Site:** `/api/ready` returns `503` (DB/CMS unconfigured), `.github/workflows/uptime-monitor.yml` fails against `/saas/cocommerce` (`404`), `robots.txt` still permits AI training crawlers (`GPTBot`/`ClaudeBot`), and `FALLBACK_PEPPER` lacks production fail-closed guard (`APP_HASH_PEPPER` in Vercel unknown).
2. **Promotion of Local `staging` Full-Stack Platform (Phases 5.3–8 -> Production):**
   - **NO-GO FOR UN-GATED CUTOVER** until:
     - Target architecture is explicitly confirmed (whether production stays on **Vercel + Managed PostgreSQL + Hosted CMS** or migrates to a **Linux VPS + Reconciled Docker Compose**),
     - `P8.1-HIGH-01` (DB persistence + `/api/ready` + worker vs serverless mail decision), `P8.1-HIGH-02` (Phase 7/7.1 SEO/crawler parity), `P8-HIGH-03` (`APP_HASH_PEPPER` fail-closed), `P8-MED-04` (`uptime-monitor.yml`), and Zoho DNS alignment (`P8.1-MED-01`) / controlled inbox verification (`P8-CRIT-01`) are approved and verified.

---

## 2. Reconciliation At-a-Glance

| Area | What Phase 8 Reported (Staging View) | Actual Production Reality Verified in Phase 8.1 |
| :--- | :--- | :--- |
| **Hosting & Domain** | Assumed VPS/DNS unprovisioned; audited `docker-compose.poc.yml` (`localhost:8080`) | **Live on Vercel** (`bom1`/`iad1`) via **GoDaddy DNS** (`76.76.21.21` & `cname.vercel-dns.com`) + **Let's Encrypt TLSv1.3** (`54` days remaining) |
| **Database & CMS** | `covision_app_staging` (`13` tables) & `covision_cms` (`185` tables) running in Docker | **Unconfigured on Vercel (`static-snapshot` mode)** — `/api/ready` returns `503`, `/admin` returns `404` |
| **Zoho Mail SMTP** | Classified **Critical Blocker** (`logging-stub`, empty creds in `.env.staging`) | **Configured on Production** (`"mail": "zoho-smtp"` in `/api/health`); synchronous inline delivery in serverless `/api/leads` & `/api/newsletter`; status **`Configured — Delivery Not Independently Verified`** |
| **Docker / VPS Findings (`P8-HIGH-01`, `02`, `MED-02`, `LOW-02`)** | Blocking production Compose/Dockerfile/PG ownership defects | **`Not Applicable to Actual Deployment`** today (Vercel serverless runs no Compose/Docker/MinIO); **remain valid pre-cutover gates** if moving to Linux VPS |
| **Active Live Code / Monitor Findings (`P8-MED-01`, `03`, `04`, `05`, `LOW-01`)** | Audited in `staging` codebase | **`Confirmed Production Issues`** in `origin/main` (notably `uptime-monitor.yml` checking `404` `/saas/cocommerce`, process-local rate limiters, CI Node `22`, `784 kB` raw JS chunk) |
| **Phase 7 & 7.1 SEO / Crawlers** | Verified `24/24` routes, `301`s, `14`-group `robots.txt` blocking training bots | **Not Deployed Yet** — live `/robots.txt` allows `GPTBot`/`ClaudeBot`, lists `anthropic-ai`, `/sitemap.xml` has `34` URLs, `/living-technology` returns `404` |

---

## 3. External Dependencies & Access Blockers Remaining

1. **Vercel Account / Dashboard Connection:** Read-only MCP & CLI are signed out (`Logged out`), preventing inspection of exact Vercel env variables (`SMTP_HOST`, `SMTP_USER`, `APP_HASH_PEPPER`), serverless logs, and deployment settings.
2. **Controlled Zoho SMTP Verification & GoDaddy DNS Alignment:** Requires authorized test send/log inspection (`Configured — Delivery Not Independently Verified`) and explicit DNS approval before modifying GoDaddy SPF (`include:zoho.in`) / Zoho DKIM records if sending as `@covisioninfotech.com`.
3. **Architecture Decision for Phases 5.3–8 Deployment:** Explicit stakeholder sign-off required to either connect Managed PostgreSQL + CMS/Worker on Vercel/Cloud OR provision a Linux VPS (`P8-HIGH-01`/`02`/`04`) and apply GoDaddy DNS cutover.
4. **Search Console / Bing Webmaster Tools & Analytics Choice:** Requires account verification (`google-site-verification` / DNS TXT) and consent-aligned analytics selection.

---

## 4. Exact Recommended Next Actions (Do Not Execute Without Approval)

1. **Immediate Low-Risk Stabilization (Code PR on `staging`, once authorized):**
   - Fix `.github/workflows/uptime-monitor.yml` (`P8-MED-04`) to remove dead `/saas/cocommerce` check and stop treating `/api/ready` (`503` in static mode) unexpectedly unless DB is active.
   - Fix `P8-HIGH-03` (`APP_HASH_PEPPER` fail-closed), `P8-MED-01` (`extractClientIp` `x-real-ip` precedence), `P8-MED-03` (Node `24` CI + `apps/cms/package-lock.json`), `P8-MED-05` (`AbortSignal` timeouts), and `P8-HIGH-01`/`02` (`infra/docker/docker-compose.yml` & `apps/web/Dockerfile` CLI bundling).
2. **Confirm Target Production Hosting Strategy & Approve Release of `staging`:**
   - Choose either **Option A (Stay on Vercel + Attach Managed Postgres + Optional External CMS/Worker)** OR **Option B (Promote Full-Stack Docker Compose to Linux VPS)**, then commit/merge verified `staging` Phases 5.3–8 to `main` via approved release workflow.
3. **Independently Confirm Live Zoho Email Delivery & Search Console:**
   - Upon explicit authorization in an approved verification window, review Vercel delivery logs or run one controlled test submission and verify SPF/DKIM DNS + GSC/Bing verification.
