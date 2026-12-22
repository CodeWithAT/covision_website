# Phase 7 — Performance & Core Web Vitals Audit

> **Measurement Distinction:** All runtime performance metrics below were captured from **local Docker staging (`http://localhost:8080`)** using Vite production bundles and headless Chromium. **Local staging telemetry is NOT a substitute for real-world Chrome User Experience Report (CrUX) or Google PageSpeed Insights field measurements over public WAN networks.**

---

## 1. Core Web Vitals Targets vs. Local Staging Chromium Measurements

| Metric | Phase 7 Target | Desktop Staging (`1440x900`) | Mobile Staging (`390x844`) | Status (Local Staging) |
| :--- | :--- | :--- | :--- | :--- |
| **LCP (Largest Contentful Paint)** | `<= 2500 ms` (`2.5 s`) | `928 ms` (`0.93 s`) | `752 ms` (`0.75 s`) | **Pass (Local Staging)** |
| **INP / Event Interaction Latency** | `<= 200 ms` | `72 ms` *(6 discrete interactions, `durationThreshold: 16ms`)* | `Not measured` *(passive page load only — zero discrete mobile clicks simulated)* | **Desktop Synthetic Pass / Mobile Not measured** |
| **CLS (Cumulative Layout Shift)** | `<= 0.1` | `0` | `0` | **Pass (Local Staging)** |
| **TTFB (Local Nginx/Caddy -> Node SSR)** | Informational | `60 ms` | `53 ms` | Baseline recorded |
| **DOMContentLoaded** | Informational | `449 ms` | `419 ms` | Baseline recorded |
| **Horizontal Overflow (`scrollWidth - clientWidth`)** | `0 px` | `0 px` | `0 px` | **Pass** |

---

## 2. Production Bundle & Asset Transfer Analysis (`apps/web/.output/public/assets`)

Built client assets verified directly from Vite production build output (`vite v8.4.5`):

| Asset Chunk | Raw Size | Gzip Size | Role & Loading Behavior |
| :--- | :--- | :--- | :--- |
| `index-DdXtl7P8.js` | `790.13 kB` | `242.53 kB` | Core shared vendor & router client chunk (`> 500 kB` raw Vite chunk warning; gzip `242.53 kB`) |
| `app-DHR_aBRC.css` | `136.20 kB` | `20.77 kB` | Tailwind CSS v4 styles (minified) |
| `admin-Bh5_gyPT.js` | `111.84 kB` | `22.15 kB` | Operations `/admin` UI (code-split route chunk, NOT loaded on public pages) |
| `lenis-gsV_eCs-.js` | `22.16 kB` | `6.21 kB` | Dynamically imported smooth-scroll runtime (`import('lenis')` inside `__root.tsx`) |

Live initial desktop homepage (`1440x900`) network transfer observed in Chromium:
- **JS Transferred Over Wire:** `293,014` bytes (`286.1 KiB`)
- **CSS Transferred Over Wire:** `23,381` bytes (`22.8 KiB`)

---

## 3. Image, Font, & Caching Optimizations

1. **Below-the-Fold Lazy Image Loading:**
   - Updated `apps/web/src/components/ui/SafeMediaImage.tsx` (`loading={priority ? 'eager' : 'lazy'}`) so non-hero images defer decoding until scrolled near the viewport.
   - Verified in live Chromium on `/`: `12` rendered images -> **`11` lazy-loaded**, **`0` missing `alt` attributes**, **`0` broken images (`naturalWidth === 0`)**.
2. **Font Loading (`font-display: swap` + WOFF2 Preload):**
   - `apps/web/src/routes/__root.tsx` preloads critical WOFF2 webfont weights (`crossOrigin="anonymous"`) alongside `apps/web/public/fonts/fonts.css` (`font-display: swap`), eliminating FOIT and preventing font layout shift (`CLS = 0`).
3. **Code-Splitting & Non-Blocking Interactive Effects:**
   - `Lenis` (`22.16 kB` raw / `6.21 kB` gzip) and `/admin` (`111.84 kB` raw / `22.15 kB` gzip) load asynchronously / only on `/admin`.
   - Note for future post-launch hardening (Phase 8+): splitting `d3` / `framer-motion` / `lucide` vendor sub-chunks via Rolldown `codeSplitting` can reduce the `790.13 kB` (`242.53 kB` gzip) shared vendor chunk below Vite's `500 kB` raw warning threshold.

---

## 4. Field Monitoring Readiness

`apps/web/src/lib/analytics.ts` (`initCoreWebVitalsObserver`) instruments `largest-contentful-paint`, `layout-shift`, and `event` (`INP`) via native `PerformanceObserver` when user analytics consent is active and GPC/DNT are inactive, storing zero-PII samples into PostgreSQL `analytics_events` for ongoing comparison in `/admin` -> **Search & Analytics** once public traffic begins.
