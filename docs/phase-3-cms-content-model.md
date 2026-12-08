# Phase 3 Payload CMS 3 Content Model (`covision_cms`)

**CMS Service:** Isolated Payload CMS 3.94.2 + Next.js 16.4.6 (`standalone` mode)  
**Latest Migration:** [20261202_125454_phase3c_content_model.ts](file:///d:/office/days/covision_website/poc/cms/src/migrations/20261202_125454_phase3c_content_model.ts)  
**Typed Definitions:** Auto-generated [payload-types.ts](file:///d:/office/days/covision_website/poc/cms/src/payload-types.ts)

---

## 1. Collection Inventory (19 Required Collections + System Auth & POC Article Compatibility)

Organized cleanly under [poc/cms/src/collections/](file:///d:/office/days/covision_website/poc/cms/src/collections/index.ts):

### Editorial ([editorial.ts](file:///d:/office/days/covision_website/poc/cms/src/collections/editorial.ts))
1. `pages` — Draft-enabled modular pages composed from the 13 Page Builder blocks + SEO.
2. `blog-posts` — Draft-enabled editorial articles linked to `authors`, `categories`, `tags`, hero `media`, reading time, Lexical `content`, and SEO.
3. `video-posts` — Draft-enabled video items with validated `videoUrl`, duration, thumbnail `media`, transcript, `authors`, taxonomy, and SEO.
4. `resources` — Draft-enabled whitepapers, guides, checklists, and datasheets with downloadable `media` attachment, category relations, and SEO.

### Commercial Offerings ([offerings.ts](file:///d:/office/days/covision_website/poc/cms/src/collections/offerings.ts))
5. `services` — Engineering & consulting services linked to `technologies`, `case-studies`, structured deliverables, blocks, drafts, and SEO.
6. `solutions` — Cross-domain enterprise solutions linked to `industries`, `services`, `technologies`, blocks, drafts, and SEO.
7. `saas-products` — Product catalog items with capabilities array, `technologies`, validated `productUrl`, explicit `verificationStatus`, drafts, and SEO.
8. `industries` — Vertical pages linked to `solutions`, `media`, body rich text, drafts, and SEO.
9. `case-studies` — Project case studies linking `clients`, `industries`, `services`, `technologies`, `statistics`, challenge/architecture rich text, `verificationStatus`, drafts, and SEO.

### Taxonomy, Social Proof & Ops ([taxonomyAndProof.ts](file:///d:/office/days/covision_website/poc/cms/src/collections/taxonomyAndProof.ts))
10. `clients` — Client records with logo `media`, validated `websiteUrl`, `industries`, homepage flag, and `verificationStatus`.
11. `testimonials` — Quote, author metadata, optional `clients` and `services` links, and `verificationStatus`.
12. `faqs` — Categorized Q&A entries with Lexical answers and sort ordering.
13. `technologies` — Categorized tech stack items (`frontend`, `backend`, `cloud`, `ai_data`, `database`, `devops`) with icons.
14. `statistics` — Quantified metrics with units, context, ordering, and `verificationStatus`.
15. `authors` — Staff/author bios with avatar `media`, validated profile links, and `verificationStatus`.
16. `categories` — Hierarchical categories (`parentCategory` self-relationship).
17. `tags` — Flat content tags with unique normalized slugs.
18. `media` ([Media.ts](file:///d:/office/days/covision_website/poc/cms/src/collections/Media.ts)) — S3/MinIO-backed upload collection with binary magic-byte inspection, SVG rejection, 5 MiB size cap, Sharp `thumbnail` (`400x250`) / `card` (`800x500`) / `og` (`1200x630`) image sizes.
19. `redirects` — Managed URL redirects (`301 | 302 | 307 | 308`) with strict path regex & URL validation.

*(System auth collection `users` and Phase 2 POC collection `articles` remain intact for backwards compatibility with existing POC routes until Phase 4 public route migration.)*

---

## 2. Reusable Page Builder Blocks (13 Blocks)

Exported as `PAGE_BUILDER_BLOCKS` via [blocks/index.ts](file:///d:/office/days/covision_website/poc/cms/src/blocks/index.ts):
`hero`, `rich-text`, `image-and-text`, `services-grid`, `product-grid`, `statistics`, `client-logos`, `case-studies`, `testimonials`, `faqs`, `cta`, `video`, `resource-listing`.

---

## 3. Globals (6 Site Configuration Globals)

Defined in [globals/index.ts](file:///d:/office/days/covision_website/poc/cms/src/globals/index.ts):
1. `website-settings` — Brand identity, logo, maintenance mode toggle, analytics configuration.
2. `homepage` — Hero content, featured services/products/case studies relationships, Page Builder sections, SEO.
3. `navigation` — Multi-level header menu items + primary CTA link (all URLs validated).
4. `footer` — Multi-column footer links, legal links, brand statement, copyright string.
5. `company-information` — Legal name, primary contact email, phones, offices, and social profiles, **each carrying `verificationStatus`** (`VERIFIED` | `NEEDS_OWNER_CONFIRMATION` | `OBSOLETE`) to uphold Decision 3 content accuracy rules.
6. `global-seo-settings` — Default title template, meta description, default OG image, canonical base URL, `robots.txt` policy.

---

## 4. Shared Field & Hook Engineering

- **Zero-duplication factories:** [slug.ts](file:///d:/office/days/covision_website/poc/cms/src/fields/slug.ts), [seo.ts](file:///d:/office/days/covision_website/poc/cms/src/fields/seo.ts), [safeUrl.ts](file:///d:/office/days/covision_website/poc/cms/src/fields/safeUrl.ts), [verification.ts](file:///d:/office/days/covision_website/poc/cms/src/fields/verification.ts).
- **Unified webhook fan-out:** [revalidate-webhook.ts](file:///d:/office/days/covision_website/poc/cms/src/lib/revalidate-webhook.ts) attaches signed HMAC-SHA256 cache-invalidation hooks to all collections (`publish`, `unpublish`, `delete`) and globals (`global_update`).
- **Draft isolation:** All versioned collections enforce `isPublishedOrAuthenticated` on `read`, preventing anonymous draft disclosure while keeping `livePreview` available across all 10 previewable collections.
