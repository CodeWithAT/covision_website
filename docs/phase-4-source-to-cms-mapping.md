# Phase 4 — Source-to-CMS Architecture Mapping

> CMS Architecture: 19 Enterprise Collections + POC Articles Compatibility + 6 Globals (Payload CMS 3.94.2 + PostgreSQL)
> Migration Schema Extension Migration: [20261203_053247_phase4_migration_fields.ts](file:///d:/office/days/covision_website/poc/cms/src/migrations/20261203_053247_phase4_migration_fields.ts)

---

## 1. Schema Enhancements Applied for Phase 4 Losslessness

To prevent field truncation and enable strict idempotent reconciliation across collections without slugs (e.g., `FAQs`, `Testimonials`, `Statistics`), the Phase 3C Payload schema received backward-compatible extensions:

1. **Migration Metadata (`externalId`, `visibilityState`, `sourceComponent`, `verificationNotes`):** Added via [migration.ts](file:///d:/office/days/covision_website/poc/cms/src/fields/migration.ts).
2. **Draft Versioning on Proof Collections:** Enabled `versions: { drafts: true }` + `isPublishedOrAuthenticated` access control on `Clients`, `Testimonials`, `FAQs`, and `Statistics` in [taxonomyAndProof.ts](file:///d:/office/days/covision_website/poc/cms/src/collections/taxonomyAndProof.ts) so unverified proof records never leak on anonymous REST endpoints.
3. **Global Privacy Redaction Hooks:** Added `afterRead` filtering in [globals/index.ts](file:///d:/office/days/covision_website/poc/cms/src/globals/index.ts) via `filterVerifiedOnlyForAnonymous()` so anonymous reads strip `NEEDS_OWNER_CONFIRMATION` / `OBSOLETE` items (`+1 (415) 890-4820`, generic social links, `cogni-media-web.vercel.app`, `Palo Alto / London / Singapore` unconfirmed office notes) while authenticated admins & service auditors retain full visibility.
4. **Media Deduplication Metadata:** Added `sourcePath`, `sha256`, `originalSizeBytes`, `aliasPaths[]`, and `verificationStatus` to [Media.ts](file:///d:/office/days/covision_website/poc/cms/src/collections/Media.ts).
5. **Offering Spec & Quarantine Fields:** Added `detailedModalBody` (`richText`), `metrics`, `deliverables`, `sla`, `legacyUnverifiedUrl`, `legacyDemoUrl`, `legacyDocsUrl`, `specs`, `entityKind`, and increased textarea `maxLength` bounds cleanly across [offerings.ts](file:///d:/office/days/covision_website/poc/cms/src/collections/offerings.ts).

---

## 2. Entity Mapping & Deduplication Rules

| Source Entity Group | Target Payload Entity | Count | Deduplication / Conflict Resolution Rule |
|---|---|---|---|
| Engineering Topics | `categories` | `5` | Mapped 5 top-level domains (`Enterprise Engineering`, `AI & Automation`, `Cloud & Infrastructure`, `SaaS Platforms`, `Corporate & Governance`). |
| Technical Keywords | `tags` | `10` | Normalized tags covering frontend, SSR, cloud native, AI agents, BI, design systems, security. |
| Provisional Author | `authors` | `1` | Single `CoVision Editorial Team` record (`NEEDS_OWNER_CONFIRMATION`); no individual staff bios fabricated. |
| Tech Stack Tokens | `technologies` | `100` | Combined `70` unique items from `TECHNOLOGY_SPECTRUM` (`21` languages, `29` frameworks, `20` tools) + `30` normalized stack tokens from `IT_SERVICES_DATA`, `SAAS_PRODUCTS`, and `CASE_STUDIES`. Normalized aliases cleanly (`React` -> `React.js`, `Tailwind` -> `Tailwind CSS`, `Kafka` -> `Apache Kafka`) to prevent duplicate technology records. |
| Quantitative Claims & SLA Disputes | `statistics` | `18` | Separated Hero counters (`3`), Guarantees (`4`), Case Study outcomes (`9`), and internal SLA conflict records (`2`: `< 2h vs 4h` response; `60d vs 90d` warranty). All unverified figures saved as `_status: 'draft'`; factual `0 Lock-In` kept `published`. |
| Questions & Answers | `faqs` | `9` | Merged `5` `mockData.FAQ_DATA` + `4` `index.html` JSON-LD `FAQPage` entries tagged by `sourceGroup`. Legal/SLA/obsolete items held as `_status: 'draft'`. |
| Legacy Routes | `redirects` | `3` | HTTP compatibility rules `/ecommerce -> /ai`, `/ecommerce-suite -> /ai`, `/living-technology -> /living-tech`. (Browser `#hash` fragments handled at client/Phase 5 layer since HTTP omits hashes.) |
| Target Verticals | `industries` | `6` | Mapped all `6` entries from `IndustryFootprintSection.tsx` (`ecommerce`, `fintech`, `healthcare`, `logistics`, `media`, `manufacturing`) with `specs[]`, `metrics[]`, and Lexical body. |
| Enterprise Brands & Vertical Placeholders | `clients` | `20` | Consolidated duplicate brand spellings (`PUMA`/`Puma`/`Puma Global`/`Puma Retail Suite` -> `client-puma`; `NOVAPAY`/`NovaPay Global` -> `client-novapay-global`; `FILA`/`Fila`/`Fila Footwear` -> `client-fila`; `Mango`/`Mango Fashion Group` -> `client-mango`; `Estée Lauder Cos` -> `Estée Lauder Companies`). Separated `entityKind`: `15` `enterprise_brand`, `1` `product_ecosystem` (`Apto HRMS Suite`), and `4` `industry_vertical_placeholder` (`Banking`, `HR`, `E-Commerce`, `Education`). All `draft`. |
| Core Practices & Modals | `services` | `6` | All `6` `IT_SERVICES_DATA` items enriched with `ServicesSection.tsx` bullets & full `ServiceDetailModal` dossiers inside `detailedModalBody` Lexical JSON (`hrmsSystems`, `payrollSystems`, `erpPoints`, `mobileSolutions`, `16` analytics tools + `9` dimensions, `cloudRoadmap`, `designSystem`). Normalized Navbar's `application-development` -> canonical `app-development`. Linked cleanly to `case-studies` and `technologies`. |
| SaaS Suite | `saas-products` | `5` | `cocommerce`, `cogniflow-ai`, `coedge-fabric`, `coui-studio`, `datapulse-bi`. `productUrl` set to safe internal route `/saas/<slug>`; unverified subdomains (`*.covisioninfotech.com`) quarantined in `legacyUnverifiedUrl`. Saved as `_status: 'draft'`. |
| Outcome Stories | `case-studies` | `3` | `novapay-global`, `puma-omnichannel`, `aura-health-ai` linked to `clients`, `industries`, `services`, `technologies`, `statistics` outcomes, `coverImage`, and Lexical `challenge` / `architecture`. Saved as `_status: 'draft'`. |
| Executive Endorsements | `testimonials` | `3` | Linked to avatars, `clients`, and `services`. Saved as `_status: 'draft'`. |
| Cross-Cutting & Archive Offerings | `solutions` | `7` | `custom-saas-development` & `ai-as-a-service` (reconciled with `Services` via relationships—zero duplicate services!), `generative-ai-creative-production`, `autonomous-agentic-ai`, `enterprise-ai-capabilities-suite` (`a–g` + marketing), `delivery-pods-and-governance-matrix` (`draft` due to unverified cloud partner badges & `99.995%` / `90d` conflict), and `ecommerce-suite-archive` (`draft` archive of `ECOMMERCE_SUITE_DATA`). |
| Pages, Legal Drafts & Archives | `pages` | `11` | `home`, `services`, `saas`, `ai`, `living-tech`, `clients` (`draft`), `about`, `contact`, legal modals `legal-privacy-policy` & `legal-terms-and-sla` (`draft`), and `archive-legacy-sections` (`draft` preserving `Hero.tsx` dark globe + 5 `DEFINING_PILLARS` + 3 `STRATEGIC_SPOTLIGHTS`). |
| Site Configuration | `6 Globals` | `6` | `website-settings`, `homepage`, `navigation`, `footer`, `company-information`, `global-seo-settings`. |
