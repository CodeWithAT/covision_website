# 02 — Architecture Decisions (ADR Summary)

**Status:** Proposed for Approval (Phase 1)

---

## ADR-001: Primary Application Framework — TanStack Start on Node.js

- **Decision:** Adopt `@tanstack/react-start` + `@tanstack/react-router` (paired `1.170.x`) + `@tanstack/react-router-ssr-query` on `vite@8.3.4` + `react@19.3.1` + `node >= 22.22 LTS`, retaining `@tanstack/react-query@5.104.3`.
- **Current Verified Compatibility:**
  - `@tanstack/react-start@1.170.0` explicitly specifies `vite: ">=8.0.0"`, `react: ">=18.0.0 || >=19.0.0"`, `react-dom: ">=18.0.0 || >=19.0.0"`, `node: ">=22.12.0"`.
  - Repo already has `vite@8.3.4`, `react@19.3.1`, `react-dom@19.3.1`, `@tailwindcss/vite@4.3.3`.
  - **Version Risk Found:** `nitro@3.0.261103-rc` specifies `engines.node >= 22.22.0` while local machine runs `node v22.13.1`. Standardizing Docker & local engines to Node `22.22+` LTS (or Node `24 LTS`) resolves this cleanly, or Phase 2 POC will validate whether stable Nitro release / `srvx` node server entry avoids RC engine bumps.
- **Why Not Next.js:** Explicitly disallowed by project constraints without documented necessity; React + Vite + TanStack Query architecture already aligns naturally with TanStack Start without throwing away Tailwind v4 / Vite 8 / Framer Motion / D3 investments.
- **Reversibility:** Medium-high effort to move off later, mitigated by isolating domain/UI components cleanly from router wrappers.

---

## ADR-002: Hosting & Runtime — Provider-Independent Docker + Caddy on Linux

- **Decision:** Package TanStack Start (`node .output/server/index.mjs` or `srvx` entrypoint), Headless CMS, and PostgreSQL inside Docker images orchestrated via Docker Compose behind **Caddy v2** reverse proxy with automated HTTPS (Let's Encrypt / ZeroSSL) and HTTP/3.
- **Why Caddy over Nginx initially:** Caddy automates TLS issuance/renewal zero-config (`Caddyfile`), natively supports HTTP/3 and `gzip`/`zstd`, and avoids standalone Certbot cron failure modes while preserving clean reverse-proxy headers (`X-Forwarded-Proto`, `X-Real-IP`) and cache-control headers. Should high-throughput edge disk caching (`proxy_cache`) be needed later, Nginx or a CDN layer (Bunny / Cloudflare) sits cleanly in front with zero app changes.
- **Why Remove Vercel:** Eliminates proprietary `vercel.json` rewrites, Vercel Serverless Functions, and `vercel` CLI devDependencies. Application can move across Hetzner, DigitalOcean, Linode, AWS Lightsail/EC2, or on-premise Linux VM via `docker compose up -d`.

---

## ADR-003: Database Architecture — Single PostgreSQL 17 Instance, Dual Logical Databases

- **Decision:** Run PostgreSQL 17 Alpine in Docker (with persistent volume + automated `pg_dump` backups + restore verification) hosting **two strictly isolated logical databases**:
  1. `covision_cms` — Owned exclusively by the Headless CMS. No external app writes directly to CMS tables.
  2. `covision_app` — Owned exclusively by the TanStack Start application via **Drizzle ORM (`drizzle-orm` + `pg` + `drizzle-kit` migrations)** for leads, lead status history, newsletter subscribers, admin sessions, redirect logs/counters, and security audit logs.
- **Alternative Considered:** Two separate PostgreSQL containers. Dual logical DBs inside one Postgres instance simplify initial operations and RAM footprint while preserving strict schema & DB-user credential isolation (`cms_role` cannot access `covision_app`; `app_role` cannot access `covision_cms`). Splitting onto separate servers later requires only changing a connection string.

---

## ADR-004: Content Management System — Payload CMS 3 (MIT) vs Strapi 5 Community Fallback

- **Decision (Primary Recommendation):** **Payload CMS 3 (`MIT` License)** deployed strictly as an **isolated decoupled headless CMS container** (`cms` service) backed by PostgreSQL (`covision_cms` via `@payloadcms/db-postgres` / Drizzle) + S3/Bunny storage adapter, exposing REST & GraphQL APIs solely to our **TanStack Start** frontend (`web` container).
- **Decision Rationale (Verified Evidence in `docs/03-cms-comparison.md`):**
  - **Sanity** fails self-hosting and PostgreSQL requirements (proprietary Content Lake SaaS).
  - **Directus** enforces MSCL Core caps (3 Admin users, 25 collections, 5 flows) or `< $5M revenue / < 50 staff` Open Innovation Grant thresholds, then `$499–$588+/mo`.
  - **Strapi 5 Community (`MIT`)** includes PostgreSQL, RBAC, i18n, Dynamic Zones, and Draft/Publish, **but locks Content History (versions/rollbacks) and native Live Preview behind Strapi Growth (`$45/mo + $15/seat`) and Review Workflows / Audit Logs behind Strapi Enterprise**.
  - **Payload CMS 3 (`MIT`)** includes Draft & Publish, **full Content History & Version Rollbacks**, **native Live Preview (`window.postMessage` iframe compatible with TanStack Start)**, **Blocks page builder**, **Lexical structured rich-text JSON**, **field-level Localization**, **PostgreSQL + Drizzle ORM**, and **S3 storage plugin** — **100% free under MIT with zero seat or revenue caps**.
- **Critical Open Decision Flagged (`[Open Decision]`):**
  - Payload CMS 3 runs **Next.js internally inside its CMS admin/API container** even when the public CoVision website is **100% TanStack Start**.
  - If company architecture policy enforces **"Zero Next.js in any backend/CMS container too"**, **Strapi 5 Community Edition (`MIT`)** is our immediate clean fallback (compensating for Strapi Community's missing Content History via PostgreSQL backups / custom audit hooks and building a custom TanStack Start `?preview=draft` route, OR licensing Strapi Growth if native CMS revision history is mandatory).

---

## ADR-005: Media & Object Storage Abstraction

- **Decision:** Never store media binaries in PostgreSQL or inside ephemeral container filesystems. Implement a portable `MediaStorageAdapter` interface targeting **S3-compatible object storage** (Cloudflare R2, AWS S3, MinIO self-hosted, or Bunny Storage/S3-compatible zone + Pull Zone CDN) with CMS media metadata tracking URLs, MIME types, dimensions, alt text, captions, and aspect ratios.

---

## ADR-006: Security Model — Zero Client Secrets, Server-Only Credentials, Rich Text AST Rendering

- **Decision:**
  - Strip all `VITE_*` credential lookups (`VITE_RESEND_API_KEY` removed permanently).
  - Keep `RESEND_API_KEY`, `DATABASE_URL`, `CMS_API_TOKEN`, `TURNSTILE_SECRET_KEY`, `AUTH_SECRET`, and storage secrets strictly in server-side container runtime `.env` variables read only inside Server Functions / API routes.
  - Render CMS rich text from **structured JSON AST (Lexical nodes or Strapi Blocks JSON)** via safe React node renderers rather than `dangerouslySetInnerHTML` arbitrary HTML injection.
