# Phase 5 CMS Integration & Caching Architecture

## 1. Server-Only Transport & Validation

- **Server CMS Client (`apps/web/src/server/cms/content-api.ts`):** Executes all CMS fetches server-side using internal Docker network DNS (`CMS_INTERNAL_URL`, falling back to `http://127.0.0.1:3001`) for public collections/globals and `CMS_SERVICE_EMAIL`/`CMS_SERVICE_PASSWORD` JWT tokens strictly inside authenticated `/preview/*` server loaders (`preview-loader.ts`).
- **Contract Validation (`packages/shared/src/contracts.ts`):** Zod schemas validate every collection and global DTO safely (`safeParse`), gracefully isolating malformed relations and preventing runtime crashes while rejecting unserializable index signatures in TanStack Start `createServerFn` calls.
- **Environment-Driven Media Resolution:** Media URLs resolve dynamically through `PUBLIC_MEDIA_BASE_URL || PUBLIC_CMS_URL` via `formatMediaUrl`, enabling zero-code migration to CDN origins in production.

## 2. Publication, Visibility & Verification Enforcement

`isPubliclyRenderable()` and server sanitizers (`sanitizeService`, `sanitizeIndustry`, `sanitizeCompanyInfo`) enforce strict publication boundaries across both SSR loaders and UI renderers:
- Unpublished `_status: 'draft'` items (`saas-products` `5`, `case-studies` `3`, `clients` `20`, `testimonials` `3`, draft statistics `17`, legal pages `2`) never appear publicly and return real HTTP `404` on detail routes (`/saas/finexy`, `/legal/privacy-policy`, `/case-studies/*`).
- Services (`6`) and Industries (`6`) strip numeric `sla` and `metrics` unless `verificationStatus === 'VERIFIED'`.
- `company-information` strips unverified phone lines, secondary emails, offices, and social links.
- Authenticated CMS editors retain full access to draft records inside `/preview/$collection/$slug` using single-use HMAC codes exchanged for `HttpOnly` session cookies (`covision_preview_sid`).

## 3. Bounded Caching & Signed Webhook Revalidation

- Responses cache in a bounded LRU/TTL store (`BoundedTtlLruCache`, max `350` entries, `60s` TTL).
- Signed `POST /api/webhooks/cms-revalidate` requests (`x-covision-signature` HMAC-SHA256 + timestamp window validation) invalidate collection prefixes, global keys, composite keys (`chrome:globals`, `homepage:bundle`, `insights:hub`, `sitemap:entries`), and redirect caches cleanly, logging every event to Postgres `audit_logs`.
