# Phase 7 — Schema.org Structured Data (JSON-LD) Architecture

> **Scope:** Schema.org JSON-LD implementation, CMS content parity, and strict anti-fabrication rules across CoVision Infotech public routes.

---

## 1. Anti-Fabrication & Content Parity Rules

1. **Zero Fabricated Ratings or Reviews:** Neither `AggregateRating` nor synthetic `Review` schemas are emitted anywhere on the site (verified zero occurrences across all inspected SSR pages).
2. **Verified Entity Grounding:**
   - `Organization` only emits `sameAs` social URLs and `PostalAddress` office locations marked `verificationStatus === 'VERIFIED'` in Payload CMS `company-information`.
   - `Person` (`/authors/<slug>`) reflects actual editorial author records linked to `worksFor: CoVision Infotech`.
3. **XSS-Hardened Serialization:** Every `<script type="application/ld+json">` tag serializes through `serializeJsonLdSafe()` (`packages/shared/src/security.ts`), escaping `<`, `>`, `&`, U+2028, and U+2029 so CMS strings can never break out of `<script>`.

---

## 2. Schema Inventory Across Public Routes

| Schema `@type` | Route(s) | Key Properties Emitted | Generator / Source |
| :--- | :--- | :--- | :--- |
| `Organization` | `/` (`@graph`) | `@id`, `name`, `legalName`, `url`, `logo`, `email`, verified `address`, verified `sameAs` | `buildOrganizationSchema()` in `apps/web/src/lib/seo.ts` |
| `WebSite` | `/` (`@graph`) | `@id`, `name`, `url`, `inLanguage`, `publisher` -> `#organization`, `description` | `buildWebSiteSchema()` in `seo.ts` |
| `WebPage` / `CollectionPage` / `ContactPage` / `ProfilePage` | `/`, `/services`, `/saas`, `/ai`, `/living-tech`, `/clients`, `/case-studies/*`, `/blog`, `/videos`, `/resources`, `/contact`, `/insights`, `/categories/*`, `/authors/*` | `@id`, `url`, `name`, `description`, `inLanguage`, `isPartOf` -> `#website`, `dateModified` | `buildWebPageSchema()` in `seo.ts`, `contact.tsx`, etc. |
| `BreadcrumbList` (`ListItem`) | `/services/*`, `/saas/*`, `/case-studies/*`, `/blog/*`, `/videos/*`, `/contact`, etc. | Absolute canonical `item` URLs (`https://covisioninfotech.com/...`), 1-based `position`, visible label parity | `apps/web/src/components/ui/Breadcrumbs.tsx` |
| `Service` | `/services/$slug` | Service `name`, `description`, `provider` -> CoVision `Organization`, canonical `url` | `apps/web/src/routes/services.$slug.tsx` |
| `SoftwareApplication` | `/saas/$slug` | Platform `name`, `applicationCategory`, `operatingSystem`, `description`, canonical `url` | `apps/web/src/routes/saas.$slug.tsx` |
| `BlogPosting` | `/blog/$slug` | `headline`, `description`, `mainEntityOfPage`, `datePublished`, `dateModified`, `articleSection`, `author` (w/ `url`), `publisher` (`logo`) | `apps/web/src/routes/blog.$slug.tsx` |
| `VideoObject` | `/videos/$slug` | `name`, `description`, `thumbnailUrl`, `uploadDate`, `duration` (ISO 8601 `PT...` via `formatIso8601Duration`), plain-text `transcript`, `publisher` | `apps/web/src/routes/videos.$slug.tsx` |
| `Person` | `/authors/$slug` | `name`, `jobTitle`, `url`, `worksFor` -> CoVision `Organization` | `apps/web/src/routes/authors.$slug.tsx` |
| `FAQPage` (`Question` / `Answer`) | `/about`, FAQ-enabled routes | Pairs matched directly to visible FAQ accordion entries | Route JSON-LD builders |

---

## 3. Validation Strategy

- **Unit Validation:** `apps/web/tests/phase7-seo-analytics.unit.test.ts` asserts `serializeJsonLdSafe` escaping, factual `Organization`/`WebSite`/`WebPage` structure, ISO 8601 video duration conversion, and zero `AggregateRating`.
- **Live SSR JSON-LD Validation:** `verify_phase7_live.mjs` extracts and `JSON.parse`s every `<script type="application/ld+json">` block from live SSR HTML, verifying zero parse errors and zero forbidden schema types.
- **External Manual Validation Step (Post-Deployment):** After staging/production URLs are publicly reachable (or via Rich Results Test HTML paste), run Google's **Rich Results Test** and **Schema.org Validator** against `/`, `/services/software-engineering`, `/saas/multi-tenant-crm`, `/blog/living-technology-tanstack-start-poc`, `/videos/<slug>`, and `/authors/covision-editorial-team`.
