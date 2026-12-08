# Phase 4 — Media Asset Audit & S3/MinIO Manifest

> Source Audit Script: [audit-assets.mjs](file:///d:/office/days/covision_website/poc/scripts/audit-assets.mjs) -> [asset-audit.json](file:///d:/office/days/covision_website/poc/migration/output/asset-audit.json)
> Migration Manifest: [media-manifest.json](file:///d:/office/days/covision_website/poc/migration/output/media-manifest.json)
> Storage Target: Local MinIO S3 (`bucket: covision-media`) served through Payload `/api/media/file/...`

---

## 1. Public Directory Audit Summary

- **Total files in `public/`:** `340` (`139` outside catalog + `201` in `public/senior_image_catalog/` totaling `16.25 MiB`)
- **Unique referenced asset paths scanned across `src/` & `index.html`:** `237` (including `178` referenced solely by unimported `src/data/imageCatalogData.ts` + `59` referenced directly in active/archived website source & meta tags)
- **Blind-dump prevention:** Unreferenced root PNGs, unused catalog variants, `/sellix.html`, `/catalog.html`, `/image-catalog.html`, `/senior_image_catalog.zip` (`12.236 MiB`), and duplicate hero draft variants were **NOT** uploaded to CMS storage.

---

## 2. Migrated Canonical Media Results

- **Canonical raster media specs uploaded:** `56` / `56`
- **Live HTTP 200 verification via CMS media URLs:** `56` / `56`
- **Upload failures:** `0`
- **Repeat-run idempotency:** Re-running `migrate-media.mjs --mode=import` produced `created: 0`, `skippedExisting: 56`.

### Asset Distribution (`56` Canonical Media Docs)
- Hero & Archived Poster (`2`): `/images/hero/architectural_light_backdrop_2k.webp`, `/globe_poster.webp`
- Secondary Page Banners & OpenGraph (`8`): `7` `.webp` banners + `/images/banners/services_banner_4k.jpg`
- Living Lifecycle & Practice Artwork (`12`): `ai_engineering_lifecycle.webp`, `software_engineering.*`, `saas_development.webp`, `mobile_app_development.webp`, `data_analytics*`, `cloud_infrastructure*`, `ai_robot_puzzle.webp`, `ai_ml.jpg`, `ux_ui_design*`
- AI & Automation Editorial (`5`): `/images/ai_automation/01..05_*.jpg`
- SaaS & Archived eCommerce (`3`): `pulse_metrics.jpg`, `enterprise_ecommerce.jpg`, `marketplace_architecture.jpg`
- Testimonial Portraits (`3`, flagged `NEEDS_OWNER_CONFIRMATION`): `marcus_vance.jpg`, `elena_rostova.jpg`, `siddharth_mehta.jpg`
- Actively Referenced `senior_image_catalog/` Assets (`23`): Active files consumed directly by `AIAutomationSection.tsx`, `SaaSProductsSection.tsx`, `TechStackMatrix.tsx`, `CaseStudiesSection.tsx`, and archived `ECOMMERCE_SUITE_DATA`.

---

## 3. SHA-256 Hash Deduplication Mapping

Identical binary assets referenced under multiple paths were uploaded **once** (`sha256` unique index in Postgres + MinIO) and tracked via `aliasPaths[]`:

| Canonical Migrated Path | Deduplicated Alias Path | SHA-256 Digest |
|---|---|---|
| `/images/services/software_engineering.jpg` | `/senior_image_catalog/02_Software_Engineering_and_Code/01_clean_dark_mode_workstation.jpg` | `a23bb14b4f5b7b2999e3a6c3b491bfcd71c9848064a2f9c840868cf98582a1b7` |
| `/images/services/ux_ui_design_modern.jpg` | `/senior_image_catalog/08_UX_UI_Design_Systems/01_design_studio_ui_wireframing.jpg` | `1424067b1914721c42919e49c32c7646ca79c9731ad30be3ca34bbbae0e112b3` |
| `/senior_image_catalog/01_Cloud_and_Datacenter/03_multi-cloud_rack_clusters.jpg` | `/senior_image_catalog/01_Cloud_and_Datacenter/10_distributed_cloud_engineering_la.jpg` | `b2d9c790f2e507d7f7b65f58ffb6f173d1f2e512af874f8db0aff01865ac0210` |

---

## 4. Intentional Exclusions & Security-Gate Dispositions (`3` Website-Referenced Items)

| Asset Path | Size | Reason Code | Technical Disposition & Remediation |
|---|---|---|---|
| `/images/hero/architectural_light_backdrop.png` | `0.456 MiB` | `EXCLUDED_EXTENSION_MISMATCH` | File carries `.png` extension with JPEG magic bytes (`ff d8 ff`). Rejected (`HTTP 400`) by [upload-security.ts](file:///d:/office/days/covision_website/poc/cms/src/lib/upload-security.ts). Primary Hero uses valid WebP `/images/hero/architectural_light_backdrop_2k.webp`. Re-save genuine `.jpg`/`.png` before removing SPA fallback. |
| `/globe.mp4` | `7.444 MiB` | `EXCLUDED_SIZE_AND_MEDIA_POLICY` | Exceeds `5 MiB` `UPLOAD_MAX_FILE_BYTES` and `Media.ts` raster-image allowlist (`PNG`/`JPEG`/`WebP`). Referenced only in commented `Hero.tsx`; poster `/globe_poster.webp` uploaded cleanly. Serve via static/video bucket if globe hero is restored. |
| `/favicon.svg` | `0.001 MiB` | `EXCLUDED_SVG_SECURITY_GATE` | SVG markup blocked in CMS Media uploads for XSS prevention. Remains served statically from web `/favicon.svg`. |
