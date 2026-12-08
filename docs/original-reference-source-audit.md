# Original Reference Source Audit

## 1. Sources Inspected

- **Source A (Original GitHub Reference Archive on Disk):**
  - Supplied path `D:/office/days/covision-original-reference` does **not** exist on disk.
  - Resolved actual archive directory: `D:/office/covision_website-main/covision_website-main` (no `.git` directory; static zip/tar export).
- **Source A2 (Workspace Root Snapshot):** `d:/office/days/covision_website` root files (`src/`, `public/`, `index.html`, `vite.config.ts`) on branch `feat/tanstack-start-poc`.
- **Source B (Live Production Website):** `https://covisioninfotech.com/` (inspected via Chromium Playwright & HTTP on `2026-12-03`).
- **Source C (Current Dynamic Implementation):** `d:/office/days/covision_website/apps/{web,cms}` + `packages/shared`, running locally via Docker Compose (`http://localhost:8080` Web / `http://localhost:8081` Payload CMS / PostgreSQL / MinIO).

## 2. Source A vs Workspace Root Comparison

Direct file-by-file comparison between `D:/office/covision_website-main/covision_website-main` and `d:/office/days/covision_website` root:

| Artifact Group | Ref Count | Current Count | Diff Result |
| :--- | :--- | :--- | :--- |
| `src/**/*.ts(x)` + `src/index.css` | 41 files | 41 files | 40 byte-identical; 1 (`SaaSProductsSection.tsx`) LF vs CRLF only (0 non-whitespace line diffs) |
| `index.html` | 1 (371 lines) | 1 (371 lines) | Identical content (CRLF vs LF only) |
| `vite.config.ts`, `robots.txt`, `sitemap.xml` | 3 files | 3 files | Identical |
| `public/` assets | 340 files | 340 files | `PUBLIC_ONLY_REF: []`, `PUBLIC_ONLY_CUR: []` |

Conclusion: The preserved workspace root (`src/`, `public/`, `index.html`) is a 100% faithful replica of Source A.

## 3. Source B (Live Production Website) Verification

- HTTP status `200`, `22,418` bytes initial SPA HTML shell.
- `<title>`: `CoVision Infotech — Living Technology | Enterprise AI, Custom Software & SaaS Platforms`.
- Bundle hash includes `vendor-framer-BjHUeo-0.js`, confirming live production serves the exact Vite + React 19 SPA build from Source A (`dist/`).
- Active live Google Fonts loaded by Chromium: `Bricolage Grotesque` (500, 600, 700, 800), `Inter Tight` (400, 500, 600, 700, 800), `JetBrains Mono` (400, 600).

## 4. Original Technology & Library Stack (`Source A/package.json`)

| Dependency | Reference Version | Current `apps/web/package.json` | Used in Original Source? |
| :--- | :--- | :--- | :--- |
| `react` / `react-dom` | `19.2.8` | `19.3.1` | Yes (`src/App.tsx`, all components) |
| `vite` / `@tailwindcss/vite` | `8.3.0` / `4.3.3` | `8.3.4` / `4.3.3` | Yes |
| `framer-motion` | `14.3.0` | `^14.3.0` | Yes (scroll parallax, reveal transitions, modals) |
| `lenis` | `1.3.27` | `^1.3.27` | Yes (`src/lib/lenis.ts`) |
| `lucide-react` | `1.59.0` | `^1.59.0` | Yes (icons across all sections) |
| `canvas-confetti` | `1.9.4` | `^1.9.4` | Yes (`ContactSection.tsx` submit celebration) |
| `d3` / `topojson-client` | `7.9.0` / `3.1.0` | **Missing** | Yes (`GlobeWireframe.tsx` D3 orthographic interactive globe) |
| `gsap` | `3.15.0` | Not installed | Listed in `package.json`, 0 imports across `src/**/*.tsx` |
| `@tanstack/react-router` / `start` | N/A | `1.170.46` / `1.170.0` | Target dynamic SSR framework (hash routing replaced by clean URLs) |

## 5. Architecture & Content Governance Boundaries

The Source C migration (`poc/migration/`) established mandatory governance gates enforced by `poc/scripts/audit-hardcoded-content.mjs` and Payload access policies:

1. Never bundle `src/data/mockData.ts` or import root `src/components/*` into `apps/web/src`.
2. Keep unverified claims (`99.99%`, `10x`, `SOC-2 & ISO 27001`, `PUMA`, `NOVAPAY`, `FILA`, `BLOOMBERG`, `NOVARTIS`, `+1 (415) 890-4820`, `https://cogni-media-web.vercel.app/`, generic LinkedIn/Instagram URLs, unverified `*.covisioninfotech.com` subdomains, unverified case studies/testimonials) quarantined in Payload CMS as drafts (`verificationStatus: 'NEEDS_OWNER_CONFIRMATION'` or `'OBSOLETE'`) unless published/verified.
3. Preserve full SSR output, clean paths (`/`, `/services`, `/services/$slug`, `/saas`, `/ai`, `/living-tech`, `/clients`, `/about`, `/contact`, `/insights`), legacy `#hash` redirect compatibility, and live preview token exchange.
