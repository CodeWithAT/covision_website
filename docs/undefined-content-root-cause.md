# Root-Cause Analysis: Visible `undefined` Values in Rendered Pages

## 1. Observed Symptom

Live SSR screenshots (`tests/visual-forensics/current/desktop-home-mid1.png`, `desktop-home-full.png`) and automated DOM inspection of `http://localhost:8080/` reported **14 visible `undefined` anomalies** on `/`:

1. Under **Living Technology: Technology That Connects Business and Creativity** (3 bullet items):
   - `undefined (undefined): undefined` (×3)
2. Under **The Synergy: Agile × Scrum × DevOps × AI** (5 numbered items):
   - `1. undefined: undefined` … `5. undefined: undefined`
3. Under **Why Enterprises Choose CoVision Infotech** (6 bullet items):
   - `AI-Driven Automation & Intelligence (undefined): undefined`
   - `End-to-End Engineering Under One Roof (undefined): undefined`
   - `Rapid Delivery Without Technical Debt (undefined): undefined`
   - `Zero-Trust Security & Compliance (undefined): undefined`
   - `Ultra-Fast Global Edge Delivery (undefined): undefined`
   - `Direct Access to Principal Engineers (undefined): undefined`

## 2. Exact Execution Chain Failure

```
Source A (src/data/mockData.ts & WhyChooseUsSection.tsx)
   │  COVISION_PHILOSOPHY.trifecta = [{ title, role, desc, icon }]
   │  COVISION_PHILOSOPHY.synergySDLC = [{ layer, aiContribution }]
   │  VALUE_PROPS = [{ icon, title, description }]
   ▼
AST Extractor (poc/migration/extract-source-ast.mjs)
   │  Extracted exact arrays faithfully into poc/migration/output/source-extracted.json
   ▼
Catalog Builder (poc/migration/source-catalog-offerings.mjs lines 717, 730, 750)  <-- DEFECT ORIGIN
   │  Line 717 read non-existent `t.pillar`, `t.subtitle`, `t.description`
   │  Line 730 read non-existent `s.step`, `s.detail`
   │  Line 750 read non-existent `v.stat`, `v.desc`
   ▼
Payload CMS Seeder (poc/migration/migrate-content.mjs)
   │  Wrote 28 corrupted Lexical text nodes into BOTH:
   │    - Collection `pages` doc slug="home" (sections[1], sections[2], sections[4])
   │    - Global `homepage` (line 1224 reused pages[0].sections)
   ▼
Parity Script (poc/migration/verify-parity.mjs lines 284-290)  <-- DETECTION GAP
   │  Checked `d.title`, `d._status`, `d.sections.length` on `pages` ONLY — never extracted or scanned Lexical body text on `pages` or `homepage`
   ▼
TanStack Start SSR (`apps/web`)
   │  Rendered corrupted Lexical JSON directly into production DOM on http://localhost:8080/
```

## 3. Why Automated Checks Missed It Initially

- `verify-parity.mjs` scanned `faqs` (line 185) and `services.detailedModalBody` (line 228) for `'undefined'`, **but did not scan `pages[].sections[]`, `homepage.sections[]`, or `solutions[].sections[]`**.
- `verify-phase5-ssr-e2e.mjs` asserted hero text, status codes, and absence of console errors, **but did not assert `!/\bundefined\b/.test(document.body.innerText)`**.

## 4. Remediation & Permanent Prevention Plan

1. **Fix `poc/migration/source-catalog-offerings.mjs`:**
   - Line 717: `(philosophy.trifecta || []).map((t) => `${t.title} — ${t.role}: ${t.desc}`)` (or explicit bold/structured paragraph+list mapping with non-empty field assertions).
   - Line 730: `(philosophy.synergySDLC || []).map((s) => `${s.layer}: ${s.aiContribution}`)`
   - Line 750: `valueProps.map((v) => `${v.title}: ${v.description}`)`
2. **Add Strict Build-Time Catalog Guard (`source-catalog-offerings.mjs` + `phase4-migration.unit.test.mjs`):**
   - Throw an explicit error if ANY mapped catalog field or Lexical node serializes `undefined`, `NaN`, or `[object Object]`.
3. **Add `verify-parity.mjs` Recursive Scan + Re-Seed CMS Database:**
   - Extend `verify-parity.mjs` to scan ALL `pages`, `homepage`, and `solutions` JSON trees for `undefined` / `NaN` / `[object Object]`, then re-run `migrate-content.mjs` + `verify-parity.mjs` cleanly against running PostgreSQL Payload CMS.
4. **Add Frontend Adapter Guard & Playwright Regression Gate (`apps/web/tests/cms-adapters.unit.test.ts` + `forensic-capture-compare.mjs`):**
   - Add defensive sanitizer/validator helpers in `apps/web/src/lib/cms-section-adapters.ts` + unit tests verifying malformed items never output raw `undefined` in JSX, and assert `anomalyCount === 0` across all 24 viewport/route combinations in Playwright.
