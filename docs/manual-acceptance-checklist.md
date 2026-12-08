# Phase 2.1 Manual & Automated Acceptance Checklist

**Branch:** `feat/tanstack-start-poc`  
**Environment:** Local Docker Compose (`http://localhost:8080` Web SSR, `http://localhost:8081/admin` Payload CMS 3, `http://localhost:9000` MinIO S3)  
**Test Accounts (Local POC Only — see `.env.poc`):**
- Admin Editor: `admin@covisioninfotech.local`
- Draft Preview URL Pattern: `http://localhost:8080/preview/articles/<slug>?secret=<CMS_PREVIEW_SECRET>`

---

## 1. Automated Headless Chrome E2E Acceptance Run Record (`2026-12-02`)

Executed in genuine headless Google Chrome via Playwright (`e2e-acceptance.mjs` + seeded `articles/2` verification) against the live local Docker stack: **25 / 25 checks passed** (`pubConsole=0`, `adminConsole=0`, `pageErrors=0`, `failedAssetsOr5xx=0`, `hydration=0`).

### 1.1 Interactive Live Preview (`Payload Admin -> Iframe -> TanStack Start Preview`)

| Step | Test Case | Expected Outcome | Verified Chrome Result | Status |
| :- | :--- | :--- | :--- | :---: |
| 1 | Open existing/test article in Payload Admin | Editor form loads draft fields & Rich Text | Verified on both created draft (`articleId=9`) and seeded draft (`articleId=2`: `internal-zero-trust-draft`) | **PASS** |
| 2 | Enter Live Preview mode (`#live-preview-toggler`) | Embedded iframe loads `/preview/articles/<slug>?secret=...` with `"AUTHORIZED DRAFT PREVIEW MODE"` | Loaded `#live-preview-iframe` cleanly (`CSP frame-ancestors` allowed) | **PASS** |
| 3 | Edit article `title` without saving | Preview iframe `<h1>` updates live via `postMessage` | Changed to `"[LIVE PREVIEW UNSAVED] Interactive Title Verified"` — reflected live in iframe `<h1>` | **PASS** |
| 4 | Edit `excerpt` (description) without saving | Preview iframe description `<p>` updates live | Updated live in `#preview-overview p` without saving | **PASS** |
| 5 | Edit Lexical rich-text content without saving | Preview iframe `#preview-body` updates live | Appended `"LIVE-EDITED RICH TEXT."` — reflected live without saving | **PASS** |
| 6 | Confirm zero DB publish during live edits | Draft edits stay live in memory only until saved/published | Verified pre-save public route stays `404` | **PASS** |
| 7 | Navigate between preview sections & breakpoints | Anchor links scroll/focus sections; `Mobile` breakpoint resizes iframe cleanly | Verified `#preview-body`, `#preview-seo`, `#preview-media`, `#preview-overview`; `Mobile` breakpoint resized frame to `390px` | **PASS** |
| 8 | Verify image preview in iframe | Attached S3 cover image loads visually (`naturalWidth > 0`) | `poc-acceptance-cover-*.png` rendered inside `#preview-media img` (`64x64`, `complete=true`) | **PASS** |
| 9 | Verify preview cancellation / discard edits | Toggling preview off hides iframe; reloading editor discards unsaved live edits cleanly | `iframeHidden=true`; reload preserved original saved draft title (`[POC ACCEPTANCE TEST] Enterprise Digital Engineering`) | **PASS** |
| 10 | Verify unauthorized users cannot view preview | Incognito / unauthenticated browser with wrong/missing secret gets `401` | Fresh browser context returned `HTTP 401` (`Preview Authorization Required`) | **PASS** |

---

### 1.2 Public Website Smoke Testing (Headless Chrome)

| Test Case | Verified URL / Condition | Observed Outcome | Status |
| :--- | :--- | :--- | :---: |
| Homepage loads & Tailwind CSS renders | `GET http://localhost:8080/` | `HTTP 200`, `bodyBg=rgb(250, 249, 245)`, published cards visible | **PASS** |
| Direct URL navigation works | `GET http://localhost:8080/blog/living-technology-tanstack-start-poc` | `HTTP 200`, full article rendered directly | **PASS** |
| Browser reload works | `page.reload()` on `/` and `/blog/living-technology-tanstack-start-poc` | Both `HTTP 200`, `0` hydration mismatches | **PASS** |
| SSR HTML contains real content | Raw HTTP response text (`rawBytes=6341`, `7410`) before client JS runs | Contains article `<h1>`, paragraph content, author attribution | **PASS** |
| SEO title, meta description & canonical | Inspected rendered DOM `<head>` | Unique `<title>`, `<meta name="description">`, `<link rel="canonical" href="http://localhost:8080/blog/living-technology-tanstack-start-poc">` | **PASS** |
| Published article + cover image load | `GET /blog/poc-acceptance-test-...` after publish | `HTTP 200`, `<img naturalWidth=64>`, `/` card thumbnail `64px` | **PASS** |
| Draft article blocked publicly | `GET http://localhost:8080/blog/internal-zero-trust-draft` | `HTTP 404`, `"Resource Not Found or Unpublished"`, draft body absent | **PASS** |
| Unknown article returns 404 | `GET http://localhost:8080/blog/non-existent-acceptance-slug-999` | `HTTP 404`, `"Resource Not Found or Unpublished"` | **PASS** |
| Zero unexpected console/hydration/asset errors | Chromium `console`, `pageerror`, `/assets/*` listeners | `pubConsole=0`, `pageErrors=0`, `failedAssetsOr5xx=0`, `hydration=0` (`index-*.css` `200 text/css`, `/favicon.ico` `200 image/svg+xml`) | **PASS** |

---

### 1.3 Complete CMS UI Editorial Workflow (`Payload Admin :8081 -> TanStack Start :8080`)

| Lifecycle Stage | Action Performed in Payload Admin UI | Verified Public & DB State | Status |
| :--- | :--- | :--- | :---: |
| Media Upload | Created `Media` entry (`mediaId=8`), uploaded `64x64` PNG | Stored in MinIO `covision-media`; served `HTTP 200` | **PASS** |
| Create & Save Draft | Created `[POC ACCEPTANCE TEST] Enterprise Digital Engineering` + attached cover image -> `Save Draft` | Saved as `articleId=9`; public `/blog/<slug>` returned `HTTP 404` | **PASS** |
| Live Preview | Toggled Live Preview pane & edited title/excerpt/body/sections | Live `postMessage` updates confirmed inside iframe | **PASS** |
| Publish | Clicked `#action-save` (`Publish changes`) | Public `/` & `/blog/<slug>` immediately updated to `HTTP 200` via HMAC webhook revalidation | **PASS** |
| Edit & Republish | Edited title (`Republished V2`) & rich text -> clicked `Publish changes` | Public `/blog/<slug>` showed updated V2 title & text on reload | **PASS** |
| Unpublish | Opened `...` menu -> `Unpublish` | Public `/blog/<slug>` reverted cleanly to `HTTP 404` | **PASS** |
| Delete Cleanup | Opened `...` menu -> `Delete` -> `Confirm` on article `9` & media `8` | Removed temporary acceptance test article and media cleanly | **PASS** |

---

## 2. Reproducible Human Browser Verification Procedure

Stakeholders can manually repeat the entire acceptance walkthrough in any local desktop browser (`Chrome` / `Edge` / `Firefox`) against the running stack:

1. **Verify Containers Up:**
   ```powershell
   docker compose --env-file .env.poc -f docker-compose.poc.yml ps
   ```
   Confirm `covision_poc_postgres`, `covision_poc_cms`, and `covision_poc_web` report `Up (healthy)`, and `covision_poc_minio` and `covision_poc_caddy` report `Up`.
2. **Public Smoke Check (`http://localhost:8080`):**
   - Open `http://localhost:8080/` -> confirm off-white `#FAF9F5` CoVision palette renders immediately, then `View Page Source` (`Ctrl+U`) to verify the article heading and excerpt are present inside raw HTML.
   - Click into `Engineering Living Technology with TanStack Start & Decoupled CMS Architecture`, verify DevTools Console (`F12`) shows **0 errors**, press `Ctrl+R` to confirm reload works seamlessly.
   - Visit `http://localhost:8080/blog/internal-zero-trust-draft` and `http://localhost:8080/blog/does-not-exist` -> verify both show `HTTP 404 • Resource Not Found or Unpublished`.
3. **Interactive Admin & Live Preview (`http://localhost:8081/admin`):**
   - Sign in using `admin@covisioninfotech.local` and the local password from `.env.poc`.
   - Open `Media -> Create New`, upload any `.png`/`.jpg` image, set `alt`, click `Save`.
   - Open `Articles -> Create New`, enter title `[MANUAL TEST] Sample Post`, unique slug `manual-test-post`, excerpt, Rich Text body, attach your uploaded cover image, fill SEO Title/Description, and click **`Save Draft`**.
   - Confirm `http://localhost:8080/blog/manual-test-post` still returns `404`.
   - Click the **Live Preview** toggle icon in the top-right toolbar of the article editor.
   - Confirm the right-hand iframe displays your draft title, excerpt, image, body, and SEO box cleanly. Edit the title, excerpt, and rich text **without saving** -> watch the right-hand preview update live within <1s. Switch `Responsive -> Mobile -> Desktop` and click the preview anchor links (`Overview`, `Cover Media`, `Article Body`, `SEO Metadata`).
   - Toggle Live Preview off, reload the tab **without saving**, and confirm unsaved changes discard cleanly.
   - Copy the iframe's preview URL, open an **Incognito** browser window, remove or alter the `secret=` value, and visit it -> verify `HTTP 401 • Preview Authorization Required`.
4. **Publish -> Update -> Unpublish -> Delete:**
   - Return to your authenticated Admin tab and click **`Publish changes`**. Open `http://localhost:8080/` and `http://localhost:8080/blog/manual-test-post` to confirm immediate public visibility and cover image rendering.
   - Edit the title, click **`Publish changes`** again, and refresh the public post to confirm cache invalidation updates immediately.
   - Open the `...` menu beside Save/Publish -> click **`Unpublish`** -> verify `http://localhost:8080/blog/manual-test-post` returns `404`.
   - Re-open `...` menu -> **`Delete`** on both your `[MANUAL TEST]` article and test media asset to keep the POC clean.
