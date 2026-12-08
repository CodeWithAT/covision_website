# Phase 4 — Programmatic Content Parity Report

> Verification Engine: [verify-parity.mjs](file:///d:/office/days/covision_website/poc/migration/verify-parity.mjs)
> Machine-Readable Output: [parity-report.json](file:///d:/office/days/covision_website/poc/migration/output/parity-report.json)

---

## 1. Machine-Verified Parity Summary

All live Payload CMS REST API responses (`depth=2&draft=true`) and anonymous public endpoints were verified programmatically against the extracted AST source catalog:

| Metric | Result |
|---|---|
| Total Content & Global Records Audited | `213` (`207` collection docs across `15` collections + `6` globals) |
| **Successfully Migrated & Field-Verified** | **`213`** (`100%` of planned scope) |
| **Failed Migrations** | **`0`** |
| **Duplicate Slug / `externalId` Anomalies** | **`0`** |
| Canonical Raster Media Uploaded & Verified HTTP 200 | **`56`** (`3` hash aliases deduplicated) |
| Intentional Transformations Documented | **`8`** |
| Flagged `NEEDS_OWNER_CONFIRMATION` Items | **`70`** (quarantined as drafts / global admin-only arrays) |
| `OBSOLETE` / Archived Items Retained | **`3`** collection records + global sister/social flags |

---

## 2. Collection-by-Collection Verification Matrix

| Collection | Expected | Live Docs | Passed | Failed | Duplicates | Publication / Draft Posture |
|---|---|---|---|---|---|---|
| `categories` | `5` | `5` | `5` | `0` | `0` | Published taxonomy |
| `tags` | `10` | `10` | `10` | `0` | `0` | Published taxonomy |
| `authors` | `1` | `1` | `1` | `0` | `0` | Provisional team author (`NEEDS_OWNER_CONFIRMATION`) |
| `technologies` | `100` | `100` | `100` | `0` | `0` | Published normalized stack |
| `statistics` | `18` | `18` | `18` | `0` | `0` | `17` `_status: 'draft'` (`NEEDS_OWNER_CONFIRMATION`); `1` `published` (`0 Lock-In`) |
| `faqs` | `9` | `9` | `9` | `0` | `0` | `4` descriptive `published`; `5` legal/SLA/`OBSOLETE` `draft` |
| `redirects` | `3` | `3` | `3` | `0` | `0` | Active HTTP alias routes |
| `industries` | `6` | `6` | `6` | `0` | `0` | Published domain structure (`metrics` flagged `NEEDS_OWNER_CONFIRMATION`) |
| `clients` | `20` | `20` | `20` | `0` | `0` | **All `20` strictly `_status: 'draft'`** |
| `services` | `6` | `6` | `6` | `0` | `0` | Published practice scopes + Lexical modal dossiers (`metrics`/`sla` flagged) |
| `saas-products` | `5` | `5` | `5` | `0` | `0` | **All `5` strictly `_status: 'draft'`** with internal `/saas/<slug>` URLs |
| `case-studies` | `3` | `3` | `3` | `0` | `0` | **All `3` strictly `_status: 'draft'`** |
| `testimonials` | `3` | `3` | `3` | `0` | `0` | **All `3` strictly `_status: 'draft'`** |
| `solutions` | `7` | `7` | `7` | `0` | `0` | `5` `published`; `2` `draft` (`delivery-pods` unverified badges + `ecommerce-suite-archive`) |
| `pages` | `11` | `11` | `11` | `0` | `0` | `7` active `published`; `4` `draft` (`clients`, 2 legal drafts, `archive-legacy-sections`) |
| `media` | `56` | `56` | `56` | `0` | `0` | Stored in MinIO S3 (`3` SHA-256 alias paths merged) |
| `articles` *(POC)* | `>=1` | `16` | preserved | `0` | `0` | Existing `living-technology-tanstack-start-poc` preserved untouched |

---

## 3. Globals & Anonymous Security Checks (`6/6` Pass)

- **`website-settings` / `homepage` / `navigation` / `global-seo-settings`:** Populated cleanly (`HTTP 200`), linked `featuredServices` (`6/6`), `defaultOgImage`, and canonical routes.
- **`company-information`:**
  - Anonymous read (`GET /api/globals/company-information`): Returns `primaryContactEmail: "contact@covisioninfotech.com"` and strips `phones`, `offices`, `socialProfiles`, `secondaryEmails`, `regionalHubs`, `slaCommitments` (`length === 0`).
  - Authenticated admin read: Exposes flagged placeholder items cleanly for review.
- **`footer`:**
  - Anonymous read (`GET /api/globals/footer`): Omits `sisterBrand` (`https://cogni-media-web.vercel.app/`).
  - Authenticated admin read: Preserves `OBSOLETE` `sisterBrand` tracking metadata.
- **Anonymous Draft Leakage Check (`?draft=true` unauthenticated):** `case-studies` (`0`), `testimonials` (`0`), `clients` (`0`), `saas-products` (`0`).

---

## 4. Intentional Transformations & Discrepancy Reconciliation

1. **Hash Navigation -> Clean SSR Routes:** Converted `#services`, `#saas`, `#ai`, `#living-tech`, `#clients`, `#about`, `#contact` to SSR paths (`/services`, `/saas`, `/ai`, `/living-tech`, `/clients`, `/about`, `/contact`).
2. **Navbar Duplicate Service Slug Fix:** Reconciled Navbar's `application-development` link to canonical `app-development`.
3. **Interactive Modals -> Structured Rich Content:** Migrated Footer legal modals into versioned draft pages (`/legal/privacy-policy`, `/legal/terms-and-sla`), and migrated all `ServiceDetailModal` structures into Lexical `detailedModalBody`.
4. **Client Category Cleanup:** Separated generic vertical placeholders (`Banking and Financial Services`, `Human Resource`, `E-Commerce Industry`, `Education & Training`) and `Apto HRMS Suite` out of corporate client brand entities via `entityKind`.
5. **Hidden/Replaced Content Archived:** Preserved `ECOMMERCE_SUITE_DATA`, `STRATEGIC_SPOTLIGHTS`, `DEFINING_PILLARS`, and backup `Hero.tsx` (`/globe_poster.webp` + `/globe.mp4` fallback path) inside draft archive entities instead of dropping them.
6. **Analytics Arsenal Reconciliation:** Confirmed `mockData.IT_SERVICES_DATA[2].analyticsArsenal.tools` contains `16` items (component UI prose said `"14+"`) and `9` dimensions — all `16` + `9` preserved in Lexical body.
7. **Hero Mismatched Fallback Excluded:** Excluded `/images/hero/architectural_light_backdrop.png` (`.png` extension with JPEG magic bytes) per security gate; Hero uses canonical WebP `/images/hero/architectural_light_backdrop_2k.webp`.
8. **SaaS External Subdomains Quarantined:** Replaced unverified external URLs (`*.covisioninfotech.com`) on `productUrl` with safe internal `/saas/<slug>` paths while storing original URLs in `legacyUnverifiedUrl` (`_status: 'draft'`).
