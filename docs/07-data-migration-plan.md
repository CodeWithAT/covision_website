# 07 — Data Migration Plan

**Status:** Phase 1 Plan (Zero-Loss Content Preservation)

---

## 1. Guiding Principle

- **Never delete `src/data/mockData.ts` or static component arrays until 100% of records are seeded into CMS PostgreSQL (`covision_cms`), verified visually and programmatically against production snapshots, and Phase 5 dynamic rendering passes QA.**

---

## 2. Idempotent Migration Sequence (Phase 4)

### Step 1 — Pre-Migration Inventory Snapshot
- Capture deterministic JSON baseline export from current codebase (`scripts/migration/export_baseline.ts` reading `mockData.ts` + component constants) to serve as the automated parity oracle.
- Deduplicate conflicting identifiers verified in Phase 0:
  - Reconcile `app-development` (`mockData.ts:103`) vs `application-development` (`Navbar.tsx:18`, `ServicesSection.tsx:38`) — choose canonical slug `/services/application-development` and create a CMS `301` redirect for legacy `/services/app-development` if linked externally.
  - Merge `IT_SERVICES_DATA` (`mockData.ts`) and `SERVICE_GRID_CARDS` / `SERVICE_SHOWCASES` (`ServicesSection.tsx`) into unified `services` records so both summary cards, alternating editorial blocks, and detail modals draw from one source of truth.

### Step 2 — Media Asset Curation & Object Storage Sync
1. Audit active image paths actually referenced by components/data (~237 paths across `public/images/` and `public/senior_image_catalog/`), excluding unused test duplicates (`ai_banner_hero_v2.jpg`, etc.), `senior_image_catalog.zip` (12.24 MB), and leftover `public/sellix.html`.
2. Upload active media via idempotent CLI script (`scripts/migration/sync_media.ts`) into Object Storage (`S3` / `Bunny Storage`) and register records in the CMS `media` collection (preserving checksum + explicit `alt_text` from existing TSX `alt=` attributes).

### Step 3 — Ordered Collection & Global Seeding (`scripts/migration/seed_cms.ts`)
Execute upsert seeding keyed on deterministic `slug` / `key` so re-running never duplicates records:
1. `technologies` (21 languages, 29 frameworks, 20 tools from `TECHNOLOGY_SPECTRUM` — fix spelling mistakes preserved only if intentional, e.g., verify `"Covision Lattice"` consistency)
2. `media` (verified uploaded assets + avatars `marcus_vance.jpg`, `elena_rostova.jpg`, `siddharth_mehta.jpg`)
3. `services` (6 practices including HRMS, Payroll, ERP, Mobile, Analytics Arsenal 16 tools + 9 dimensions, Cloud roadmap + DAM, CoVision Lattice/Monolith)
4. `solutions` (`ECOMMERCE_SUITE_DATA` 5 offerings + `AIAutomationSection` GenAI 3, Agentic 2+3, Capabilities a–g, Marketing)
5. `products` (`SAAS_PRODUCTS` 5 flagship products)
6. `clients` (`PILLAR_CLIENTS` 14 + `FEATURED_CLIENTS` 6 + `BRAND_PARTNERS_ROW1/2` 12 reconciled without duplicates)
7. `case_studies` (`CASE_STUDIES` 3 studies + explicit per-study topology diagrams)
8. `industries` (`INDUSTRIES` 6 verticals)
9. `testimonials` (`TESTIMONIALS` 3 records with real avatar relations)
10. `faqs` (`FAQ_DATA` 5 records)
11. `statistics` (Hero telemetry `99.99%`, `10x`, `100%` + Testimonials guarantees `100%`, `15 Mins`, `SOC 2 & ISO`, `0 Lock-In`)
12. `authors` (Initial editorial author profiles supplied/approved by CoVision leadership)
13. Globals: `site_settings`, `navigation`, `footer`, `seo_and_crawler_policy`
14. `pages`: `/`, `/services`, `/saas`, `/ai`, `/living-tech`, `/clients`, `/about`, `/contact`, `/privacy`, `/terms` with structured `sections[]` matching current home/subpage layout order.

### Step 4 — Automated Parity Verification & Rollback
- **Verification Script:** Compare field-by-field text, metrics, counts (`6` services, `5` SaaS products, `3` case studies, `3` testimonials, `5` FAQs, `6` industries), and image HTTP `200` availability between rendered SSR routes and the Step 1 baseline oracle.
- **URL Hash Migration Note:** Because legacy site used `#services`, `#saas`, `#ai`, `#about`, `#contact`, `/#slug` client helper in `__root.tsx` gently detects legacy hash links on `/` and navigates (`replace: true`) to the matching canonical path (`/services`, `/saas`, `/ai`, etc.) so old shared links continue working seamlessly!
