# Phase 2 & 2.1 Go / No-Go Decision & Stakeholder Readiness Report

**Branch:** `feat/tanstack-start-poc`  
**Final Verdict:** **CONDITIONAL GO FOR PHASE 3** (All critical Phase 2 & 2.1 local acceptance criteria satisfied; Phase 3 execution proceeds strictly under listed hardening conditions; zero production cutover/DNS/deletion changes performed).

---

## 1. Critical Acceptance Gate Status

| Gate | Requirement | Verification Status | Reference |
| :--- | :--- | :---: | :--- |
| **Public SSR & SEO** | Real HTML SSR with unique title, meta description, canonical, sitemap, `0` console/hydration errors, Tailwind CSS working | **SATISFIED** | [poc-results.md](file:///d:/office/days/covision_website/docs/poc-results.md), [manual-acceptance-checklist.md](file:///d:/office/days/covision_website/docs/manual-acceptance-checklist.md) |
| **Interactive Live Preview** | Payload Admin -> iframe -> TanStack Start `postMessage` updates without saving (title, excerpt, rich-text, image, section nav, breakpoints, cancel, `401` unauth) | **SATISFIED (Real Chrome E2E `10/10`)** | [manual-acceptance-checklist.md](file:///d:/office/days/covision_website/docs/manual-acceptance-checklist.md) |
| **CMS CRUD Workflow** | Admin UI Create, Save Draft (`404`), Preview, Publish (`200`), Edit, Republish, Unpublish (`404`), Delete | **SATISFIED** | [poc-results.md](file:///d:/office/days/covision_website/docs/poc-results.md) |
| **Storage & Persistence** | Postgres `covision_cms`/`covision_app` isolation + MinIO media surviving container restarts | **SATISFIED** | [poc-architecture.md](file:///d:/office/days/covision_website/docs/poc-architecture.md) |
| **Security & Bundle Audit** | RBAC `403`, cross-DB `permission denied`, HMAC & replay `401`, SVG/HTML upload `400`, `0` secrets in client bundle | **SATISFIED (POC Scope)** | [poc-security-results.md](file:///d:/office/days/covision_website/docs/poc-security-results.md) |
| **Code Quality Warnings** | Individual audit of Oxlint warnings | **SATISFIED (`0` errors; `6` classified non-bug warnings)** | [poc-results.md](file:///d:/office/days/covision_website/docs/poc-results.md) |
| **Preservation & No Push** | Stay on `feat/tanstack-start-poc`, preserve `src/`/`main`, no GoDaddy DNS change, no remote `git push` | **SATISFIED** | Git branch `feat/tanstack-start-poc` clean |

---

## 2. Stakeholder Decisions Scorecard (Decisions 1–6)

### Decision 1 — CMS Selection (`Payload CMS 3` Approved; `Strapi` Fallback Not Needed)
- **Outcome:** **GO with isolated Payload CMS 3 (`cms` Docker service).** Full cross-framework `postMessage` Live Preview between Payload Next.js (`:8081`) and TanStack Start (`:8080`) passed interactively in Chromium across title, excerpt, Lexical rich text, image preview, breakpoints, cancellation, and `401` blocking.
- **Required Phase 3 Hardening Condition:** Configure same-site HTTPS cookies (`cms.covisioninfotech.com` / `covisioninfotech.com`) or proxy `@payloadcms/live-preview` `requestHandler` server-side through TanStack Start so draft relationship hydration succeeds cleanly under production browser cross-site cookie rules.

### Decision 2 — Legacy Files & Git Safety
- **Outcome:** **PRESERVED (`0` deletions).** Complete SHA-256 and reference audit documented in [legacy-cleanup-report.md](file:///d:/office/days/covision_website/docs/legacy-cleanup-report.md) (`public/sellix.html`, `12.24 MB` `public/senior_image_catalog.zip`, `21` exact duplicate asset groups, `14` untracked root files). Awaiting explicit stakeholder approval prior to Phase 4/5 archival/deletion.

### Decision 3 — Editorial & Business Content Governance
- **Outcome:** **GOVERNANCE REGISTER READY.** See [content-verification-register.md](file:///d:/office/days/covision_website/docs/content-verification-register.md) for `VERIFIED`, `NEEDS_OWNER_CONFIRMATION`, and `OBSOLETE` classifications. All POC content stayed strictly in English attributed provisionally to `CoVision Editorial Team`.

### Decision 4 — Media & Video Storage
- **Outcome:** **MinIO S3 Storage Verified Locally** (`cgr.dev/chainguard/minio:latest` + S3 bucket policy bootstrap + `sharp` image MIME enforcement).
- **Production Selection Remaining Open for Phase 3:**
  - **Cloudflare R2** (`$0` egress, native S3 API, ideal paired with Cloudflare Turnstile/CDN) vs **Bunny Storage + Bunny Stream** (very low CDN egress + native branded video streaming alongside initial YouTube embeds).

### Decision 5 & 6 — Infrastructure, Security & AI Discoverability
- **Outcome:** Combined local 5-container footprint measured at `267.62 MiB` cold idle to `448.68 MiB` post-E2E peak (**production performance remains unknown until staging load testing**). GoDaddy DNS and existing production deployment remain untouched.

---

## 3. Mandatory Phase 3 Entry & Hardening Checklist

Before promoting to staging or production, Phase 3 implementation MUST resolve the following items caught during Phase 2 / 2.1:

1. **Preview Authentication Security:** Replace `?secret=` query parameter with short-lived signed HMAC preview tokens + `Referrer-Policy: no-referrer`, and add same-site cookie/proxy `requestHandler` for cross-origin Live Preview relationship merges.
2. **CMS Image Size & Media Upload Limits:** Enable Next.js `output: 'standalone'` in `poc/cms` (reducing the `1.76 GB` container image toward `~300–450 MB`), configure explicit upload `fileSize` limits on `Media`, and serve `/favicon.ico` on `cms`.
3. **JSON-LD & Lexical Verification:** Escape `<` (`\\u003c`) inside `application/ld+json` scripts, and add Vitest XSS link/text unit tests covering `LexicalRenderer.tsx`.
4. **Deduplicate `X-Robots-Tag` & Cache Strategy:** Emit `X-Robots-Tag` in a single place (Caddy or TanStack route) cleanly and upgrade the `Map` cache in `cms-client.ts` to bounded TTL/LRU eviction.
5. **Phase 3 Core Platform Scope:** Implement PostgreSQL `covision_app` lead/enquiry tables, Cloudflare Turnstile server-side validation, Resend/SMTP transactional mail, Video/Case Study/Service/SaaS CMS collections, crawler policy (`robots.txt` per Decision 6), and business confirmation of `NEEDS_OWNER_CONFIRMATION` items.
6. **Production Performance Validation:** Run Lighthouse CI & `k6`/`autocannon` load tests after migrating visual components (`d3`, `gsap`, `lenis`).

---

## 4. Phase 2 / 2.1 Deliverable Index

- [manual-acceptance-checklist.md](file:///d:/office/days/covision_website/docs/manual-acceptance-checklist.md) *(New — Phase 2.1)*
- [poc-results.md](file:///d:/office/days/covision_website/docs/poc-results.md) *(Updated — Phase 2.1)*
- [poc-security-results.md](file:///d:/office/days/covision_website/docs/poc-security-results.md) *(Updated — Phase 2.1)*
- [poc-performance-results.md](file:///d:/office/days/covision_website/docs/poc-performance-results.md) *(Updated — Phase 2.1)*
- [poc-architecture.md](file:///d:/office/days/covision_website/docs/poc-architecture.md)
- [legacy-cleanup-report.md](file:///d:/office/days/covision_website/docs/legacy-cleanup-report.md)
- [content-verification-register.md](file:///d:/office/days/covision_website/docs/content-verification-register.md)
