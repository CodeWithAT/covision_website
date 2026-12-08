# CMS Field Mismatch & Data Audit

Full audit of `poc/migration/source-catalog-offerings.mjs`, `poc/migration/source-catalog-taxonomy.mjs`, `poc/migration/output/source-extracted.json`, `apps/cms/src/`, and `packages/shared/src/contracts.ts`.

## 1. Critical Property-Name Mismatches Causing `undefined` in Production UI

A recursive scan of `buildFullMigrationCatalog()` identified **28 string anomalies** (`14` in `pages[0]` and duplicated across `14` in `homepage` global), caused by 3 incorrect object key templates in `poc/migration/source-catalog-offerings.mjs`:

| Location | Migration Expression Used | Actual Keys in `source-extracted.json` | Resulting String Stored in PostgreSQL |
| :--- | :--- | :--- | :--- |
| `poc/migration/source-catalog-offerings.mjs:717` | `` `${t.pillar} (${t.subtitle}): ${t.description}` `` | `COVISION_PHILOSOPHY.trifecta`: `title`, `role`, `desc`, `icon` | `"undefined (undefined): undefined"` (×3 items) |
| `poc/migration/source-catalog-offerings.mjs:730` | `` `${s.step}: ${s.detail}` `` | `COVISION_PHILOSOPHY.synergySDLC`: `layer`, `aiContribution` | `"undefined: undefined"` (×5 items) |
| `poc/migration/source-catalog-offerings.mjs:750` | `` `${v.title} (${v.stat}): ${v.desc}` `` | `whyChooseUs.VALUE_PROPS`: `icon`, `title`, `description` (no `stat` key exists!) | `"<Title> (undefined): undefined"` (×6 items) |

## 2. Collection & Global Structural / Mapping Gaps Affecting UI Parity

1. **`servicesSection.SERVICE_GRID_CARDS` & `SERVICE_SHOWCASES` vs `services` Collection (`source-catalog-offerings.mjs:103-168`):**
   - Payload `services` stores `title`, `serviceNumber`, `tagline`, `summary`, `heroImage`, `deliverables[{label, detail}]`, `technologies`, `detailedModalBody`.
   - `showcase.headline` (the big bold black editorial statement paired with the blue practice title, e.g. *"Elevate your business with tailored software that works like your own operating system."*) is currently buried as an `<h3>` inside `detailedModalBody` instead of being available cleanly for the `/services` alternating showcase cards! **Fix:** Use `tagline` as clean editorial lead or parse/expose structured showcase copy consistently, and preserve clean `ServiceDetailModal` tabs/cards.
2. **Footer Global Internal Labels (`source-catalog-taxonomy.mjs:842-846`):**
   - `footer.legalLinks` contains `'Privacy & Data Security (Draft)'` and `'Enterprise Terms & SLA (Draft)'`, and `footer.lastLegalReviewLabel` contains `'Last reviewed: October 2026 (Needs Owner Confirmation)'`.
   - While internal CMS `verificationStatus` / `_status` fields are essential in Admin, rendering `(Draft)` and `(Needs Owner Confirmation)` publicly inside the website footer degrades visual craft and exposes internal workflow notes. **Fix:** Store clean public labels (`Privacy & Data Security`, `Enterprise Terms`) in `footer.legalLinks` and omit internal review warnings from public `CoVisionFooter` (or keep internal notes in CMS `verificationNotes`).
3. **`Navigation` Global Service Summary Note (`source-catalog-taxonomy.mjs:786-789`):**
   - Dropdown item `02. Application Development` has `summary: 'Native, Cross-Platform, Hybrid & PWAs (normalized from application-development)'`.
   - Clean public summary should be `'Native, Cross-Platform, Hybrid & PWAs'` without exposing internal slug migration notes to visitors!
4. **Homepage Statistics Card Display (`routes/index.tsx:188-196` & `source-catalog-taxonomy.mjs`):**
   - Verified stat `'0 Lock-In / Vendor Lock-In Guarantee'` renders raw CMS extraction note `context: 'TestimonialsAndProof Guarantee: Open Cloud Native (Docker, k8s, standard OpenTofu).'` directly to users!
   - **Fix:** Normalize `stat-proof-lockin.context` to user-facing `'Open Cloud Native (Docker, Kubernetes & OpenTofu)'` without internal source component prefixes, and structure the bottom hero dock to fill all 4 columns cleanly with verified architecture highlights & practice links.
5. **About Vision / Mission / Core Values & Living Tech & Synergy Structured Rendering:**
   - Currently flattened into single Lexical `rich-text` blocks inside `pages/about` (`our-vision-mission-values`), `pages/home`, and `pages/living-tech`.
   - By repairing lines 717/730/750 so every Lexical node has clean **`Title: Description`** or **`Role — Description`** structured nodes AND writing typed Lexical/CMS block adapters in `apps/web/src/lib/cms-section-adapters.ts`, our restored visual components render **100% CMS-owned text** in bespoke CoVision cards (never hardcoded arrays!) with strict schema validation and graceful degradation.
6. **Zero Remaining Anomalies Across All Other Collections:**
   - Verified across `categories` (5), `tags` (10), `authors` (1), `technologies` (100), `clients` (20), `statistics` (18), `faqs` (9), `services` (6), `solutions` (7), `saasProducts` (5), `industries` (6), `caseStudies` (3), `testimonials` (3), `pages` (11), `redirects` (3): **0 other occurrences** of `undefined`, `NaN`, or `[object Object]`.
