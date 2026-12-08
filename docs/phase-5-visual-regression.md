# Phase 5 Visual Regression Comparison Report

## 1. Visual Capture Methodology

- **Original Static SPA Baseline (`poc/scripts/capture-original-baselines.mjs`):** Captured against root Vite preview (`http://127.0.0.1:4173`) prior to Phase 5 edits into `tests/visual-baselines/original/` (`16` PNGs + `baseline-telemetry.json`).
- **Dynamic SSR App Capture (`poc/scripts/capture-dynamic-visuals.mjs`):** Captured against the containerized Caddy + TanStack Start SSR stack (`http://localhost:8080`) after final UI adjustments into `tests/visual-baselines/dynamic/` (`18` PNGs covering the `8` matched routes plus `/insights` across `1440x900` desktop and `390x844` mobile viewports + `dynamic-telemetry.json`).

## 2. Desktop (`1440x900`) Telemetry Comparison

| Route | Original `h1` | Dynamic `h1` | Orig. Overflow | Dyn. Overflow | Dyn. Status | Dyn. Console Errors |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| `/` (`home`) | Living Technology for Modern Enterprises | Living Technology for Modern Enterprises | `false` | `false` | `200` | `0` |
| `/services` | Empowering a Better Tomorrow. | Empowering a Better Tomorrow. | `false` | `false` | `200` | `0` |
| `/saas` | Proprietary Platforms. Built for Scale. | Proprietary Platforms. Built for Scale. | `false` | `false` | `200` | `0` |
| `/ai` | Transform Intelligence into Business Impact. | Transform Intelligence into Business Impact. | `false` | `false` | `200` | `0` |
| `/living-tech` | Living Technology: Architecture & Delivery Framework | Living Technology: Architecture & Delivery Framework | `false` | `false` | `200` | `0` |
| `/clients` | Verified Enterprise Case Studies & Deployments | Verified Enterprise Case Studies & Deployments | `false` | `false` | `200` | `0` |
| `/about` | Engineering Living Technology. Where AI Converges. | Engineering Living Technology. Where AI Converges. | `false` | `false` | `200` | `0` |
| `/contact` | Consult with Lead Enterprise Architects | Consult with Lead Enterprise Architects | `false` | `false` | `200` | `0` |
| `/insights` | *(New dynamic route)* | Insights, Engineering Briefings & Guides | `N/A` | `false` | `200` | `0` |

## 3. Mobile (`390x844`) Telemetry & Defect Fix Summary

| Route | Orig. Mobile Overflow | Dynamic Mobile Overflow | Dynamic Header Height | Dynamic Page Errors |
| :--- | :---: | :---: | :---: | :---: |
| `/` (`home`) | `false` | `false` | `70px` | `0` |
| `/services` | **`true` (Legacy defect)** | **`false` (Fixed)** | `70px` | `0` |
| `/saas` | `false` | `false` | `70px` | `0` |
| `/ai` | `false` | `false` | `70px` | `0` |
| `/living-tech` | `false` | `false` | `70px` | `0` |
| `/clients` | `false` | `false` | `70px` | `0` |
| `/about` | `false` | `false` | `70px` | `0` |
| `/contact` | `false` | `false` | `70px` | `0` |
| `/insights` | `N/A` | `false` | `70px` | `0` |

## 4. Visual Audit & Expected Structural Changes

1. **Intentional Quarantined Content Reductions:** Dynamic `scrollHeight` on `/`, `/saas`, and `/clients` is shorter (`6109px` vs `9965px` on desktop Home; `2039px` vs `7259px` on `/saas`; `2297px` vs `6985px` on `/clients`) because unverified hero stats (`99.21%`, `10x`, `100%`), unverified client logos (`NOVAPAY`, `FILA`), unverified SaaS showcase cards, and the temporary Vercel sister banner are withheld in CMS drafts rather than rendered as synthetic marketing claims. Verified statistics (`0 Lock-In` Vendor Lock-In Guarantee) and all 6 engineering practices render cleanly.
2. **Hero Contrast & Typography Fix:** Inspection of initial dynamic renders caught dual ghost typography from baked-in raster hero art (`services_banner_4k.jpg`); refined `<PageHeroBanner>` blur and scrim layers (`blur-[1.5px] opacity-15`/`opacity-25` + soft gradient scrim) restoring crisp headline contrast.
3. **Production CSS Hash Alignment:** Resolved a Vite Client-vs-SSR Tailwind v4 hash mismatch inside Docker (`app-CQhJO5q4.css` vs `app-x-YLbCyT.css` returning HTTP `404 application/json` under Nitro) by adding explicit `@source` scoping in `apps/web/src/styles/app.css` plus updating Caddy CSP rules to whitelist Google Fonts cleanly, achieving `0` console/page errors across all `18` viewport captures.
