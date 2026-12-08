# 12 — Testing, Quality Assurance & Acceptance Criteria

**Status:** Phase 1 QA Specification (To Be Installed & Executed Starting Phase 2–9)

Currently the repository has **0 automated tests** (`oxlint` and `tsc` are the only checks). Before production launch, install and gate CI on the following layered verification suite:

---

## 1. Automated Test Pyramid

| Layer | Tooling (To Install in Phase 2/3) | Verification Scope | Target Gate |
| :--- | :--- | :--- | :--- |
| **Static Analysis** | `oxlint` + `tsc -b --noEmit` (`strict: true`) | Zero TypeScript errors, zero hook/react lint violations, server/client boundary imports | 0 errors, 0 warnings |
| **Unit Tests** | `vitest` | Zod validation schemas, HTML email escaping, Lexical AST renderer, reading-time calculation, HMAC signature checks, slug & redirect matching | >= 85% critical utility coverage |
| **Integration Tests** | `vitest` + ephemeral Docker PostgreSQL 17 | Drizzle migrations (`up`), `/api/contact` DB transaction + duplicate check + rate limiter (`429`), `/api/admin/*` RBAC & session expiry, webhook signature validation (`401` invalid / `200` valid) | 100% pass against real Postgres |
| **E2E & SSR Tests** | `@playwright/test` | Verify SSR HTML renders full page content with `javaScriptEnabled: false`, clean route status codes (`200` valid, `404` invalid slug), CMS publish -> webhook -> live route visibility without rebuild, Contact form submit + rejection states | All critical journeys green |
| **Accessibility (WCAG 2.2 AA)** | `@axe-core/playwright` + keyboard focus audit | Modals focus trapping/ESC close, form `<label>` associations, ARIA landmarks, color contrast >= 4.5:1, visible focus rings | 0 critical/serious axe violations |
| **Performance (Core Web Vitals)** | Lighthouse CI (`@lhci/cli`) against production Docker container | Target `LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`, optimized WebP/AVIF asset budgets | Pass Core Web Vitals thresholds |
| **Security & Bundle Hygiene** | Build grep + Trivy / `npm audit` + header check | Fail CI if any secret pattern or `VITE_*_SECRET` appears in `.output/public`, verify TLS/security headers, verify backups restore cleanly in test Postgres container | Zero secret leaks, restore drill green |

---

## 2. Master Acceptance Checklist (Mapping Directly to Directive Section 17)

1. `@tanstack/react-start` operates as primary SSR/app server framework (`npm ls @tanstack/react-start` verified).
2. `vercel` CLI and `vercel.json` removed; app runs purely in Node.js Docker container independent of Vercel.
3. GoDaddy DNS remains with GoDaddy, pointed safely only after staging + production validation.
4. Zero production copy/entities depend on `mockData.ts` or hardcoded TSX business arrays.
5. Parity test confirms zero business information lost across Services, SaaS, Case Studies, Clients, Testimonials, FAQs, About, Footer, Legal.
6. Blogs, vlogs, authors, categories, and resources publish from CMS to live website with zero code deployment.
7. Curl (`JS off`) confirms server-rendered HTML across `/`, `/services`, `/saas`, `/ai`, `/living-tech`, `/clients`, `/about`, `/contact`, `/insights`, `/blog/:slug`, `/videos/:slug`, `/authors/:slug`, `/categories/:slug`, `/resources/:slug`.
8. Unique `<title>`, description, canonical URL, OG image, and Schema.org JSON-LD match visible content per route.
9. `/sitemap.xml` dynamically outputs only clean published URLs; 404 routes return true HTTP 404.
10. `/robots.txt` exposes verified `OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `Bingbot`, `Googlebot`, `Google-Extended` directives.
11. Contact & newsletter forms persist cleanly in `covision_app` PostgreSQL with server-side validation, Turnstile, rate limiting, and Resend email logs.
12. Client bundles contain zero private credentials (`RESEND_API_KEY`, DB credentials, CMS tokens).
13. `/admin` & `/api/admin/*` require authenticated RBAC sessions and log sensitive operations to `audit_logs`.
14. PostgreSQL backup `.dump` restore test completes cleanly into a fresh container and validates record integrity.
15. Staging and production deploy independently via Docker Compose + Caddy with HTTPS.
16. Full Vitest + Playwright + Axe + Lighthouse suite passes after final edits.
17. Documented & tested rollback runbook verified on staging.
