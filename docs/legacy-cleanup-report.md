# Legacy Asset & Cleanup Report (Decision 2)

**Status:** Phase 2 Investigation Complete — **ZERO FILES DELETED** (Awaiting Explicit Deletion Approval)  
**Branch:** `feat/tanstack-start-poc`

---

## 1. Investigation Findings

### 1.1 `public/sellix.html` Reference & Provenance Check
- **Git History:** Created on `2026-10-21` in commit `72d31b48` (`"feat: CoVision enterprise platform..."`, 804 lines) as an initial standalone static HTML prototype titled `<title>Sellix — Cross-border finance</title>`. Modified in commits `b7fbecce`, `c431e820`, and `df502c1d` before the application moved to the React + Vite SPA entry (`index.html`).
- **Repository References (`rg -n "sellix" .`):** Zero references exist in `src/`, `index.html`, `public/robots.txt`, `public/sitemap.xml`, `vercel.json`, or build scripts. (Only mentions in current audit `docs/`.)
- **Classification:** `OBSOLETE` prototype leftover currently exposed publicly at `https://covisioninfotech.com/sellix.html`.
- **Proposed Action (Pending Approval):** Archive/delete from `public/sellix.html` before production cutover; optionally add a `410 Gone` or `404` rule once removed.

### 1.2 `public/senior_image_catalog.zip` (12.24 MB)
- **Observation:** Created/bundled alongside `generate_simple_html_catalog.py` / `download_senior_catalog.py` as an offline downloadable bundle of the 200 Pexels assets in `public/senior_image_catalog/`.
- **Active Usage:** Zero references inside active React components (`src/` or `index.html`). Exposes a 12.24 MB zip file directly on the production web root.
- **Proposed Action (Pending Approval):** Export/archive outside git/web root (e.g., internal cold storage / S3 archive) before deleting from `public/`.

### 1.3 Duplicate & Unreferenced Files Inside `public/`
- **Verified Volume (`node` SHA-256 hash audit):** `public/` contains **340 files totaling 104.85 MiB (~109.94 MB)**. Only **60 unique paths** are referenced by active app files (excluding `imageCatalogData.ts`, commented `MarqueeDivider.tsx`, and backup `Hero.tsx`).
- **21 Exact Binary Duplicate Groups Verified:**
  1. `/catalog.html` and `/image-catalog.html` (identical `0.33 MB`, hash `f0fc2dd3cf44`)
  2. `/images/ai_banner_hero.jpg`, `_4k.jpg`, `_final.jpg`, `_hd.jpg`, `_v2.jpg` (**5 identical 2.17 MB files = 10.85 MB**, hash `0d02be7c80b6`; none used by active `src/`!)
  3. `/images/banners/ai_banner_4k.jpg`, `ai_banner_master_4k.jpg`, `ai_banner_ultra_4k_enhanced.jpg` (**3 identical 1.90 MB files**, hash `e365eaaf1cb0`; plus matching `.webp` triplicates `0.92 MB` each — only `ai_banner_master_4k.webp` & `.jpg` fallback are used)
  4. `/images/disciplines/app_management.jpg`, `/images/services/mobile_app_3d_podium.jpg`, `/images/services/mobile_app_development.jpg`, plus 2 identical files in `public/senior_image_catalog/04_Mobile_App_Engineering/` (**5 identical 0.40 MB copies**, hash `ed020ebe5e32`, plus 3 identical `.webp` copies)
  5. `/images/disciplines/cloud_infrastructure.{jpg,webp}` duplicated in `/images/services/cloud_infrastructure_isometric.{jpg,webp}` and `senior_image_catalog/01_Cloud_and_Datacenter/`
  6. `/images/disciplines/saas_development.{jpg,webp}` duplicated in `/images/services/custom_saas_platforms.{jpg,webp}` and `03_Custom_SaaS_and_Platforms/`
  7. `/images/disciplines/software_engineering.{jpg,webp}` duplicated as `_2k` variants and in `02_Software_Engineering_and_Code/`
  8. `/images/living/ai_engineering_lifecycle.{jpg,webp}` duplicated as `_dark_schematic.{jpg,webp}`
  9. `/images/services/technology_banner.png` and `technology_banner_blue.png` (identical `1.51 MB` PNGs)
  10. Unused yellow/bespoke/retina banner variants in `public/images/banners/` (`ai_banner_yellow*`, `ai_banner_bespoke*`, `ai_banner_master_retina*`, `saas_banner_retina*`) and `mobile_app_3d_podium.png` (`1.83 MB`).

### 1.4 Untracked Root Workspace Files (14 Items — Preserved Intact)
| File | Size | Classification | Notes |
| :--- | :---: | :--- | :--- |
| `AI Across the Engineering Lifecycle.png` | 1.65 MB | User source artwork (keep/archive) | Source for `/images/living/ai_engineering_lifecycle.webp` |
| `Warm CRM Coding Workspace.png` | 1.86 MB | User source artwork (keep/archive) | Source image asset |
| `Human and Robot Hands Completing Puzzle.png` | 1.72 MB | User source artwork (keep/archive) | Source for AI banner/card |
| `Futuristic Cloud Computing Network.png` | 1.77 MB | User source artwork (keep/archive) | Source art |
| `Futuristic Mobile App Development Ecosystem.png` | 1.67 MB | User source artwork (keep/archive) | Duplicate exists in `design_source/` |
| `SaaS Ecosystem Dashboard Showcase.png` | 1.60 MB | User source artwork (keep/archive) | Source art |
| `Banner-1.png` | 1.80 MB | User source artwork (keep/archive) | Source banner |
| `a_high_end_futuristic_digital_abstract_banner_scen.png` | 1.73 MB | User source artwork (keep/archive) | Source art |
| `scratch_4k_covision_crop.png`, `scratch_4k_top_crop.png`, `scratch_covision_crop.png`, `scratch_top_crop.png`, `scratch_top_text.png` | 0.62 MB total | Temporary footer verification crops (`OBSOLETE` scratch artifacts) | Safe to delete after confirmation |
| `Downloads - Shortcut.lnk` | < 1 KB | Local OS Windows shortcut (`OBSOLETE` in repo) | Recommend removing / adding `*.lnk` to `.gitignore` |

---

## 2. Summary of Potential Reclaimable Footprint (Pre-Production Cleanup)

- Migrating **only the ~60 actively used web assets** to Object Storage (`MinIO` in POC -> S3/R2/Bunny in Production) and deduplicating/removing obsolete prototypes (`sellix.html`, `senior_image_catalog.zip`, 21 duplicate groups, root scratch crops) reclaims **> 75 MB** of unnecessary static repo/web-root bloat.
- **No deletions executed.** All files above remain intact pending explicit stakeholder sign-off before Phase 4/5 cutover.
