# 13 — Implementation Roadmap

**Status:** Phase 1 Master Plan (Execution Begins Only After Stakeholder Sign-Off on Phase 0–1 Architecture & Open Decisions)

---

## Phase Gates Overview

- **Phase 0 — Discovery & Audit:** **COMPLETE** (`docs/00`, `docs/01`). Zero production code edited.
- **Phase 1 — Architecture & Decisions:** **COMPLETE PENDING REVIEW** (`docs/02`–`docs/13`). Awaiting business answers on Open Decisions (`K`).

---

## Detailed Execution Phases (Post-Approval)

### Phase 2 — Local Proof of Concept (Branch: `feat/tanstack-start-poc`)
- Verify Node `22.22+` / `24 LTS` compatibility with `@tanstack/react-start@1.170.x`, Nitro/srvx, Vite `8.3.4`, React `19.3.1`, Tailwind `4.3.3`, and `framer-motion@14.3.0`.
- Stand up local `docker-compose.dev.yml` (`postgres:17`, selected CMS container, `covision_cms` & `covision_app` DBs).
- Build minimal TanStack Start SSR app proving: SSR HTML delivery, 1 dynamic CMS content type (`blog_posts` or `services`), 1 dynamic route (`/blog/$slug`), and Drizzle connection to `covision_app`.

### Phase 3 — Core Platform Foundations
- Configure Drizzle ORM schema + initial SQL migrations for `covision_app` (`leads`, `lead_status_history`, `newsletter_subscriptions`, `notification_logs`, `admin_users`, `admin_sessions`, `audit_logs`, `rate_limit_buckets`).
- Implement `MediaStorageAdapter` (S3/R2/Bunny Storage + CDN transform builder replacing simulated `bunnyCdnService.ts`).
- Implement all CMS schemas & globals (`docs/06`), Zod response validators, Lexical AST React renderer, and signed `/api/webhooks/cms-revalidate`.
- Clean legacy artifacts (`public/sellix.html`, duplicate banners, root scratch images upon confirmation, client `VITE_RESEND_API_KEY`).

### Phase 4 — Content Migration & Parity Validation
- Execute idempotent media sync + CMS seed scripts (`docs/07`).
- Run automated diff audit comparing seeded CMS records against Phase 0 `mockData.ts` & component baseline oracle (`0` missing services, products, case studies, clients, testimonials, FAQs, values, metrics).

### Phase 5 — Full Website Migration to Dynamic SSR Routes
- Replace hash-routing shell (`App.tsx`) with TanStack Router SSR routes + SSR-safe wrappers for `Lenis`, `GlobeWireframe`, and `framer-motion`.
- Convert every corporate section to CMS-driven Predefined Page Builder blocks (`src/components/blocks/*`) pulling exclusively from route loaders; remove static content dependencies once parity passes.

### Phase 6 — Blog, Vlog & Resource Publishing System
- Implement `/insights`, `/blog`, `/blog/:slug`, `/videos`, `/videos/:slug`, `/authors/:slug`, `/categories/:slug`, `/resources`, `/resources/:slug`.
- Add video player + VTT captions + full expandable transcript UI, reading time display, pagination/category filtering, draft preview (`/api/preview`), and automatic cache purge on CMS publish.

### Phase 7 — Leads Backend & Admin Operations Console
- Replace simulated `resendService.ts` with hardened `POST /api/contact`, `POST /api/newsletter`, Cloudflare Turnstile, PostgreSQL rate limiting, HTML-escaped Resend emails, and `notification_logs`.
- Build authenticated `/admin` Lead CRM & Operations UI (login, status workflow `new -> qualified -> nda_sent -> proposal -> won/archived`, notes, CSV export, newsletter list, audit log viewer).

### Phase 8 — SEO, AEO, GEO & Performance Optimization
- Implement dynamic `/sitemap.xml`, configurable `/robots.txt` (`OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `Bingbot`, `Googlebot`, `Google-Extended`), Schema.org JSON-LD per route (cleanly removing unsubstantiated ratings), HTTP `301`/`308` redirect middleware, and Bing IndexNow ping hook.
- Optimize fonts, WebP/AVIF media variants, lazy-loaded heavy components (`GlobeWireframe`), and validate Core Web Vitals (`LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`) + WCAG 2.2 AA accessibility.

### Phase 9 — Hardening, Staging, Production Cutover & Rollback Verification
- Execute full CI test suite (Vitest + Integration DB + Playwright SSR/E2E + Axe + Lighthouse + Security scan).
- Deploy to Staging VPS via CI/CD (`docker compose up -d` + Caddy TLS); run backup/restore drill & rollback test.
- Provision Production VPS, migrate seeded DB + media, smoke-test via host override, execute GoDaddy DNS cutover (`TTL 600s`), monitor 48h hypercare before retiring Vercel deployment.
