# 00 — Project Discovery

**Status:** Verified Discovery Baseline (Phase 0)  
**Repository:** `d:\office\days\covision_website`  
**Git Branch:** `main` (tracking `origin/main` at commit `0a8943f`)  
**Prepared:** 2026-12-02

---

## 1. Epistemic Classification Standard

Throughout all engineering documents (`docs/00` through `docs/13`), every statement follows strict classification:
- **[Verified Fact]**: Directly observed in repository files, lockfiles, local CLI outputs, or official registry/product documentation queried during this audit.
- **[Assumption]**: Operational condition assumed pending stakeholder input (e.g., team size, hosting budget, GoDaddy DNS access).
- **[Recommendation]**: Proposed architectural, database, security, or operational choice derived from verified evidence.
- **[Open Decision]**: Trade-off requiring explicit business or technical sign-off prior to Phase 2/3 execution.
- **[External Dependency]**: Third-party runtime, SaaS service, registrar, or hosting platform outside repository source control.

---

## 2. Git & Workspace State Audit

| Check | Verified Observation | Source / Verification |
| :--- | :--- | :--- |
| Current Branch | `main` (`origin/main` at `0a8943f`) | `git branch -a`, `git status` |
| Recent Commits | `0a8943f` (SEO/noscript), `1eb4430` (Google verification), `03eeec8` (footer watermark), `ba28cfc` (CoVision Infotech rebrand) | `git log -n 10 --oneline` |
| Tracked Code State | Clean (`main` matches `origin/main`) | `git status` |
| Untracked Root Files | 14 untracked items in workspace root: 9 `.png` assets, 4 `scratch_*.png` files, `Downloads - Shortcut.lnk` | `git status` |
| Local Toolchain | `node v22.13.1`, `npm 11.3.0`, `docker 29.4.0` (Windows config file permission warning logged outside repo) | `node -v`, `npm.cmd -v`, `docker --version` |
| Existing Baseline Lint/TS | `oxlint`: 0 warnings, 0 errors across 37 files (63ms); `tsc -b --noEmit`: exit code 0 | `.\node_modules\.bin\oxlint.cmd`, `.\node_modules\.bin\tsc.cmd -b --noEmit` |

**[Recommendation — Git Strategy]:**
1. Preserve `main` untouched as the working static production baseline.
2. Do not delete untracked root PNGs without user confirmation; archive or exclude scratch artifacts in `.gitignore` if unwanted.
3. Create a dedicated integration branch (e.g., `feat/tanstack-start-platform`) before Phase 2 POC dependencies or source changes are introduced.

---

## 3. Repository Directory & Artifact Inventory

| Path | Observed Purpose & Contents | Audit Notes |
| :--- | :--- | :--- |
| `package.json` / `package-lock.json` | React 19 SPA dependency tree & Vite scripts | `@tanstack/react-start` is **not** installed; only `@tanstack/react-query@5.104.3` is present |
| `vite.config.ts` | Vite 8.3.4 build with `@vitejs/plugin-react` + `@tailwindcss/vite` + manual Rollup/Rolldown chunking | Generates static client bundle into `dist/` |
| `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` | Project references using TypeScript `6.0.3` with `verbatimModuleSyntax` & `erasableSyntaxOnly` | `strict: true` is omitted in `tsconfig.app.json` |
| `.oxlintrc.json` | Oxlint rules (`react`, `typescript`, `oxc`) | Passing cleanly on current SPA |
| `index.html` | Single HTML shell with SEO meta, JSON-LD `@graph`, `<noscript>`, and `#seo-prerender` inside `#root` | Contains unverified `aggregateRating` values & hidden SSR-emulation markup replaced by `React.createRoot` |
| `src/` | React SPA source (`App.tsx`, 25 components, `mockData.ts`, `imageCatalogData.ts`, 2 services, 3 lib utilities, CSS) | All business content hardcoded across TS/TSX files |
| `public/` | **340 files, ~109.9 MB total** (`images/`, `senior_image_catalog/`, `senior_image_catalog.zip` 12.24 MB, `globe.mp4` 7.44 MB, `sellix.html`, `catalog.html`, `image-catalog.html`, `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `google2b2e9f12f4167f19.html`) | Includes unused/legacy HTML files (`sellix.html` — *"Sellix — Cross-border finance"*) & duplicate 4K banners bloating repo and CDN artifacts |
| `requirement/` & `instruction*.txt` | Original client requirements (`about us.txt`, `e-commerce suit.txt`, `IT services.txt`, `Technolgy we use.csv`, `instruction*.txt`) | Contains original pre-rebrand `"Stackways"` drafts & CoVision rebrand directives |
| `scripts/` & root Python utilities | `audit_banners.py`, `colorize_ball.py`, `generate_all_4k_banners.py`, `download_senior_catalog.py`, `generate_simple_html_catalog.py` | Build/media curation scripts (not runtime app code) |
| `vercel.json` & `.vercel/project.json` | Vercel static hosting config (`outputDirectory: "dist"`, hash/SPA rewrite, cache/bot headers) | Target architecture must remove dependency on Vercel hosting and Vercel functions |
| `dist/` | Last built static output (`index.html`, `assets/`, copy of `public/`) | Outputs `rolldown-runtime-*.js`, confirming Vite 8 Rolldown bundler |

---

## 4. Environment Variable & Integration Discovery

- **Environment files checked:** Zero `.env*` files exist in repository root (`Get-ChildItem -Filter ".env*"` returned empty).
- **`VITE_*` client exposure:** `src/services/resendService.ts:20` references `import.meta.env.VITE_RESEND_API_KEY`.
- **Resend integration state:** If `VITE_RESEND_API_KEY` is unset (current state) or starts without `re_`, `dispatchContactInquiry()` sleeps `800ms` and returns a fake success response (`isSimulation: true`, synthetic `re_*` ID). Even when set, the secret would leak directly into public client JavaScript bundles.
- **Bunny CDN state:** `src/services/bunnyCdnService.ts` defines static constants (`cdnHostname = 'https://covision-assets.b-cdn.net'`, `BUNNY_EDGE_ZONES`) and `measureEdgeLatencies()` returning `Math.random()` simulated timings. It is not imported by any component.
- **TanStack Query state:** `QueryClientProvider` wraps `AppContent` in `src/App.tsx:632` using `src/lib/queryClient.ts`, but **zero components invoke `useQuery` or `useMutation`**.
