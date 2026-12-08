# Phase 2 & 2.1 POC Execution, Acceptance & Quality Results

**Branch:** `feat/tanstack-start-poc`  
**Verification Date:** `2026-12-02`  
**Result Summary:** All automated HTTP integration tests (`10/10`), headless Chrome Playwright end-to-end tests (`25/25` + seeded `articles/2` preview check), unit security tests (`3/3`), and TypeScript/Oxlint checks (`0` errors) passed after the final Phase 2.1 fixes. Real-browser console testing caught and resolved two genuine defects (`__root__.tsx` CSS manifest mismatch and missing `/favicon.ico` route).

---

## 1. Stakeholder Section 5 & Phase 2.1 Acceptance Matrix

| # | Required Verification | Outcome | Verified Evidence (Observed Output) |
| :- | :--- | :---: | :--- |
| 1 | Docker Compose stack boots cleanly & healthchecks pass | **PASS** | `covision_poc_postgres`, `covision_poc_cms`, `covision_poc_web` healthy; `covision_poc_minio` & `covision_poc_caddy` up (`docker compose ps`). |
| 2 | PostgreSQL persists data across container restarts | **PASS** | Tested `docker compose restart`: `covision_cms` (`users=2`, `media=2`, `articles=4`, `_articles_v=10`, `payload_migrations=1`) & `covision_app` (`poc_audit_logs=7`) survived intact. |
| 3 | Payload Admin UI accessible & authenticated | **PASS** | Headless Chrome UI login at `http://localhost:8081/admin/login` -> `http://localhost:8081/admin` (`HTTP 200`, `45,423` bytes). |
| 4 | Full CMS UI CRUD lifecycle (`Create -> Save Draft -> Publish -> Edit -> Republish -> Unpublish -> Delete`) | **PASS** | Verified end-to-end in Payload Admin UI (`mediaId=8`, `articleId=9`, `poc-acceptance-test-1796210874365`) with immediate reflection (`200 -> update -> 404`) on `http://localhost:8080` and clean deletion after evidence capture. |
| 5 | Interactive Cross-Framework Live Preview (`Payload Admin -> Iframe -> TanStack Start`) | **PASS** | **All 10 interactive checks passed in real Chrome:** draft `title`, `excerpt`, and Lexical `richText` updated live inside `#live-preview-iframe` via `postMessage` **without saving**; section navigation & `Mobile` (`390px`) / `Desktop` breakpoints worked; uploaded `64x64` MinIO `<img>` rendered in preview; toggling off & reloading discarded unsaved edits; unauthenticated incognito request returned `HTTP 401`. Verified on both created draft (`articleId=9`) and pre-existing seeded draft (`articleId=2`). |
| 6 | Initial SSR HTML, reload & CSS integrity | **PASS** | Raw HTTP `GET /` (`6,341` bytes) and `GET /blog/living-technology-tanstack-start-poc` (`7,410` bytes) deliver full headings/body before JS executes; Tailwind CSS applied (`bodyBg=rgb(250, 249, 245)` via `/assets/index-Bo-DRmWh.css`, `200 text/css`); browser reloads return `200` with `pubConsole=0`, `adminConsole=0`, `pageErrors=0`, `hydration=0`. |
| 7 | Unique SEO `<title>`, meta description, canonical & `/sitemap.xml` | **PASS** | Head tags verified in Chrome DOM + raw SSR HTML; `/sitemap.xml` returns `HTTP 200 application/xml` with published slugs and zero draft leakage. |
| 8 | Draft & unknown route protection (`404` publicly) | **PASS** | Both `/blog/internal-zero-trust-draft` and `/blog/non-existent-acceptance-slug-999` returned `HTTP 404` (`Resource Not Found or Unpublished`) with zero draft leakage; public CMS API returned `0` drafts. |
| 9 | Webhook invalidation + HMAC/replay protection | **PASS** | [verify-docker-poc.mjs](file:///d:/office/days/covision_website/poc/tests/verify-docker-poc.mjs) verified `draft=404 -> pub=200 -> upd=200 -> unpub=404`; invalid HMAC & `-600s` stale timestamp returned `HTTP 401`. |
| 10 | Media upload to MinIO, MIME validation & persistence | **PASS** | Valid PNG uploaded via UI (`200`, `64x64`) & API (`201`, persisted across restart on `:9000` and `:8081`); malicious `.svg` (`image/svg+xml`) and `.html` (`text/html`) rejected with `HTTP 400 ValidationError`. |
| 11 | Client bundle secret isolation & DB/RBAC boundaries | **PASS** | `/app/.output/public/` inside `covision_poc_web` scanned (`NO_SECRETS_IN_REBUILT_WEB_PUBLIC`); `app_role` denied on `covision_cms` (`FATAL: permission denied`); `cms_role` denied on `covision_app`; read-only `ssr-service` JWT denied on `POST /api/articles` (`HTTP 403`). |

---

## 2. Genuine Defects Caught & Resolved (Phase 2 -> Phase 2.1)

1. **[Resolved — Phase 2.1 Browser Catch] TanStack Start + Nitro Stylesheet Hash Mismatch (`app-*.css` 404 & MIME Error):**
   - **Observed Failure:** In Chrome DevTools console, `/assets/app-DiuI01jx.css` returned `404` (`MIME type 'application/json'`) because `import appCss from '../styles/app.css?url'` inside [__root.tsx](file:///d:/office/days/covision_website/poc/web/src/routes/__root.tsx) emitted the SSR environment hash while Nitro only copied client `.output/public/assets/app-Bo-DRmWh.css`.
   - **Resolution:** Switched to standard `import '../styles/app.css'` so `tanstack-start:start-manifest-plugin` captures `chunk.viteMetadata.importedCss` directly from the client build (`routes.__root__.css = ["/assets/index-Bo-DRmWh.css"]`). Verified `HTTP 200 text/css` and computed `rgb(250, 249, 245)` styling in Chrome.
2. **[Resolved — Phase 2.1 Browser Catch] Public `/favicon.ico` 404 Console Error:**
   - **Observed Failure:** Chrome logged `Failed to load resource: 404` for `http://localhost:8080/favicon.ico` on public navigation.
   - **Resolution:** Added [favicon[.]ico.ts](file:///d:/office/days/covision_website/poc/web/src/routes/favicon%5B.%5Dico.ts) (`200 image/svg+xml`) and `<link rel="icon">` in `__root.tsx`, reducing public Chrome unexpected console errors to `0`.
3. **[Resolved — Phase 2.1 Inspection] Live Preview Missing Cover Image & Section Anchors:**
   - **Observed Gap:** `LivePreviewCanvas` in [preview.articles.$slug.tsx](file:///d:/office/days/covision_website/poc/web/src/routes/preview.articles.$slug.tsx) omitted `coverImage` and section anchors.
   - **Resolution:** Added shared browser-safe URL normalization in [media-url.ts](file:///d:/office/days/covision_website/poc/web/src/lib/media-url.ts), rendered `#preview-media` (`64x64` verified in iframe), section anchors (`#preview-overview`, `#preview-media`, `#preview-body`, `#preview-seo`), and safe article payload guard around `useLivePreview`.
4. **[Resolved — Phase 2] Payload Production Schema Skip (`relation "users" does not exist`):** Resolved via [20261202_101520_initial_schema.ts](file:///d:/office/days/covision_website/poc/cms/src/migrations/20261202_101520_initial_schema.ts) + `prodMigrations`.
5. **[Resolved — Phase 2] Lexical Block `format` String Mismatch (`HTTP 500` on `/blog/$slug`):** Fixed in [cms-client.ts](file:///d:/office/days/covision_website/poc/web/src/server/cms-client.ts) and [LexicalRenderer.tsx](file:///d:/office/days/covision_website/poc/web/src/components/LexicalRenderer.tsx).
6. **[Resolved — Phase 2] Unused `crypto` Import Warning in [verify-docker-poc.mjs](file:///d:/office/days/covision_website/poc/tests/verify-docker-poc.mjs):** Removed dead import (`oxlint` on script now reports `0 warnings and 0 errors`).

---

## 3. Quality Warnings Audit (Section 6 Classification)

Root `npm.cmd run lint` (`oxlint` across `70` files) completed with **0 errors** and **6 remaining warnings** (down from 7 after removing the dead import in `verify-docker-poc.mjs`). Each warning is classified individually below without blanket suppression:

| File & Location | Warning Rule & Symbol | Classification | Assessment & Decision |
| :--- | :--- | :--- | :--- |
| `poc/cms/src/migrations/20261202_101520_initial_schema.ts:3` (`up`) | `eslint(no-unused-vars)`: `'payload'` unused | **Generated-code warning** | Auto-generated by Payload `migrate:create`. Do not hand-edit generated migration signatures unnecessarily; consider scoping root `oxlint` ignore exclusively to `poc/cms/src/migrations/**` in Phase 3. |
| `poc/cms/src/migrations/20261202_101520_initial_schema.ts:3` (`up`) | `eslint(no-unused-vars)`: `'req'` unused | **Generated-code warning** | Same auto-generated migration signature. Safe to leave untouched. |
| `poc/cms/src/migrations/20261202_101520_initial_schema.ts:205` (`down`) | `eslint(no-unused-vars)`: `'payload'` unused | **Generated-code warning** | Same auto-generated migration signature (`down`). Safe to leave untouched. |
| `poc/cms/src/migrations/20261202_101520_initial_schema.ts:205` (`down`) | `eslint(no-unused-vars)`: `'req'` unused | **Generated-code warning** | Same auto-generated migration signature (`down`). Safe to leave untouched. |
| `poc/cms/src/app/(payload)/admin/[[...segments]]/page.tsx:19` | `react(only-export-components)`: `generateMetadata` export | **Acceptable framework-specific warning** | Next.js App Router **requires** `export const generateMetadata` alongside the page component default export; the warning comes from root Vite React Fast Refresh rules scanning `poc/cms`. Safe to keep; give `poc/cms` its own Next.js ESLint/Oxlint config in Phase 3. |
| `poc/cms/src/app/(payload)/admin/[[...segments]]/not-found.tsx:17` | `react(only-export-components)`: `generateMetadata` export | **Acceptable framework-specific warning** | Same Next.js App Router requirement for `not-found.tsx`. Safe to keep. |
| *(Resolved)* `poc/tests/verify-docker-poc.mjs:1` | `eslint(no-unused-vars)`: `'crypto'` unused | **Genuine minor defect (Resolved)** | Dead import removed; file now passes `oxlint` cleanly (`0 warnings, 0 errors`). |

**Remaining Minor Unfixed Defect (Low Severity):** `http://localhost:8081/favicon.ico` returns `404` in the Payload CMS Admin app (because `poc/cms` defines no `src/app/favicon.ico` route/asset); cosmetic only on internal CMS Admin and trivial to add in Phase 3.

---

## 4. Command Verification Summary (Latest Run Pass)

- Headless Chrome Playwright Acceptance (`e2e-acceptance.mjs`): **25 / 25 passed** (`pubConsole=0`, `adminConsole=0`, `pageErrors=0`, `failedAssetsOr5xx=0`, `hydration=0`) + seeded `articles/2` preview test **PASS**
- Integration Suite (`node poc/tests/verify-docker-poc.mjs`): **10 / 10 passed**
- `npm.cmd --prefix poc/web run build` (`vite build && tsc --noEmit`): Exit `0`
- `npm.cmd --prefix poc/web run lint` (`oxlint` on `16` files): **0 warnings, 0 errors**
- `npm.cmd --prefix poc/web test` (`vitest run`): **3 / 3 passed** (`tests/cms-security.unit.test.ts`)
- `docker exec covision_poc_cms /app/node_modules/.bin/tsc --noEmit --incremental false`: Exit `0`
- Root `npm.cmd run lint` (`70` files): **0 errors, 6 classified warnings**
- Root `npx.cmd tsc -b --noEmit`: Exit `0`
