# Phase 5 Application Structure

**Date:** 2026-12-03  
**Branch:** `feat/tanstack-start-poc` (local only; `main` and legacy `src/` untouched)

## 1. Canonical Monorepo Layout

Phase 5 promoted the Phase 2–4 POC into the canonical decoupled monorepo structure while preserving the original static Vite SPA cleanly at the repository root:

```text
covision_website/
├── apps/
│   ├── web/                     # TanStack Start SSR + Nitro public application & API backend
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── vite.config.ts
│   │   ├── public/              # favicon.svg, manifest.json
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── blocks/      # PageBuilderRenderer (all 13 CMS blocks)
│   │   │   │   ├── contact/     # EnterpriseLeadForm, NewsletterSignupCard
│   │   │   │   ├── layout/      # CoVisionNavbar, CoVisionFooter, PageHeroBanner
│   │   │   │   ├── services/    # ServiceDetailModal
│   │   │   │   ├── ui/          # SectionEyebrow, CtaPill, SafeMediaImage, SmartLink, CmsStates
│   │   │   │   └── LexicalRenderer.tsx
│   │   │   ├── lib/             # media-url.ts, security.ts, seo.ts
│   │   │   ├── routes/          # File-based SSR routes, API routes, feeds, Live Preview
│   │   │   ├── server/          # CMS REST clients, Drizzle Postgres repos, outbox, preview store
│   │   │   └── styles/          # Tailwind CSS v4 tokens + explicit @source scope (app.css)
│   │   └── tests/               # Vitest unit & Postgres DB integration suites
│   └── cms/                     # Isolated Payload CMS 3 + PostgreSQL + MinIO S3 service
├── packages/
│   └── shared/                  # Shared framework-agnostic contracts & security/routing helpers
│       └── src/
│           ├── contracts.ts     # Zod DTOs for 19 collections, 6 globals, 13 page blocks
│           ├── routing.ts       # Legacy hash redirects & canonical service slug normalization
│           ├── security.ts      # XSS-safe JSON-LD, URL sanitization, embed allowlist, publish gate
│           └── index.ts
├── infra/
│   ├── docker/                  # Production-ready compose & Caddy templates
│   └── postgres/                # Dual-database initialization scripts
├── poc/
│   ├── scripts/                 # audit-hardcoded-content.mjs, baseline/dynamic visual capture scripts
│   └── tests/                   # Live container E2E, CMS/API, and resilience verifiers
├── tests/
│   └── visual-baselines/        # Original (Vite SPA) & Dynamic (TanStack Start SSR) PNGs + telemetry
└── src/, index.html, public/    # Original legacy static website preserved untouched
```

## 2. Preserved Legacy Verification

`git diff --name-only main -- src index.html public/robots.txt package.json` returned empty output, confirming zero modifications to the preserved static SPA. `npm run build` at the repository root compiles cleanly in `5.69s` alongside `apps/web` (`vite build && tsc --noEmit`).
