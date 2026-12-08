# Prioritized Design & CMS Restoration Plan

## Guiding Architecture Principles

- Keep **TanStack Start SSR + Payload CMS 3 + PostgreSQL + MinIO + Zod shared contracts** intact.
- **Zero fabricated/unverified claims** rendered on anonymous public pages (`audit-hardcoded-content.mjs` must stay at `0` violations; unverified stats/clients/SaaS/case-studies stay `draft` or `NEEDS_OWNER_CONFIRMATION`).
- Every section component receives typed props sourced strictly from Payload CMS API loaders.

---

## P0 — Critical Data Integrity & Design System Foundations

1. **Fix All CMS `undefined` Migrations & Re-Seed Database (`Step 4`):**
   - Correct property names in `poc/migration/source-catalog-offerings.mjs` lines `717` (`trifecta.title/role/desc`), `730` (`synergySDLC.layer/aiContribution`), and `750` (`VALUE_PROPS.title/description`).
   - Clean public labels in `poc/migration/source-catalog-taxonomy.mjs` (`footer.legalLinks` without `(Draft)` text, `navigation` without `(normalized from...)` note, `stat-proof-lockin.context` clean text).
   - Add hard anti-`undefined`/`NaN`/`[object Object]` checks across ALL collections/globals in `poc/migration/source-catalog-offerings.mjs` + `verify-parity.mjs`.
   - Re-run `poc/migration/migrate-content.mjs` and `verify-parity.mjs` against running CMS DB.
   - Add typed CMS content parsers & regression unit tests (`apps/web/src/lib/cms-section-adapters.ts`, `apps/web/tests/cms-adapters.unit.test.ts`).
2. **Restore Exact Design System & Typography (`__root.tsx`, `app.css`):**
   - Load full Google Fonts weights (`Bricolage Grotesque 300..800`, `Inter Tight 300..800 + italic`, `Plus Jakarta Sans 300..900`, `JetBrains Mono 400..600`).
   - Synchronize `app.css` `@theme`, `--color-ink-line`, `--ease-premium` (`cubic-bezier(0.16, 1, 0.3, 1)`), `.glass-panel`, `.glass-nav`, `.glass-card-hover`, `.ambient-glow-cobalt`, `.btn-shimmer-cobalt`, `.bg-grid-pattern`, `.animate-marquee`, and `.animate-marquee-y`.

---

## P1 — Core Homepage, Chrome, & Subpage Hero Fidelity

3. **Restore Navbar & Footer Fidelity (`CoVisionNavbar.tsx`, `CoVisionFooter.tsx`):**
   - Match compact header spacing, mobile single clean CTA button + drawer menu matching `Navbar.tsx`.
   - Match giant gradient watermark (`clamp(2.25rem,7.5vw,7.25rem) font-black leading-[0.88]`), hover link polish, and clean legal links (retaining verified CMS data only, excluding Vercel sister banner).
4. **Restore Editorial Light Homepage (`routes/index.tsx` + `components/home/*`):**
   - `HeroEditorialLight.tsx`: Crisp `opacity-85` 3D architectural sculpture (`heroMedia`), cobalt vignette, weight-`600` gradient headline, compact `rounded-xl` shimmer CTAs, 3 assurances, balanced 4-column verified architecture glass dock (no fake SLAs or unverified logos), and `"SCROLL TO EXPLORE ECOSYSTEM"` mouse indicator.
   - `LivingTechnologySection.tsx`: Editorial 2-column split + 3 colored capability badges (`Deterministic Logic`, `Autonomous Cognition`, `60fps Sensory Media`) + 3 Convergence Trifecta cards parsed from CMS.
   - `PracticePortfoliosSection.tsx`: Dramatic `2×2` full-bleed photographic cards (`01..04`) + full-width `05. AI as a Service` horizontal card mapped from CMS `services` + `solutions`, linking to `/services/$slug`, `/saas`, `/ai`.
   - `EngineeringSynergySection.tsx`: Elevated white container -> typographic thesis -> full `#070b14` glassmorphic schematic diagram + 5 clean CMS SDLC stages (zero `undefined`!).
   - `WhyChooseUsSection.tsx`: 12-column editorial split with left headline/`CtaPill` and right `.animate-marquee-y` vertical marquee (desktop) / `.animate-marquee` horizontal marquee (mobile) driven by clean CMS items.
   - Conditional `TestimonialsAndProof` & `TrustGuaranteesBand`: Clean Open Cloud Native guarantee + conditional published testimonials/case studies (never cluttering public `/` with admin draft-policy disclaimers!).
   - `GetInTouchBanner.tsx`: Dark `rounded-[36px]` container with harmonic multi-path sine-wave `<svg>`, quick email capture routing to `/contact?email=...`.
5. **Restore Subpage Photographic Hero (`PageHeroBanner.tsx`):**
   - Remove blur (`blur-[1.5px]`) and heavy dimming (`opacity-15/25`).
   - Display crisp unblurred 4K photography (`opacity-90` / natural full contrast) with gradient scrim, top breadcrumb pills (`Return to Ecosystem Overview` + cobalt page badge), frosted white card (`bg-white/95 backdrop-blur-md rounded-3xl`) OR `variant="hero-overlay-left"` (used on `/ai`) with immediate SSR readability (`opacity: 1` for `h1`).

---

## P2 — Deep Subpage Restoration & Interactive Craft

6. **Restore `/services` (`ServicesSection.tsx` + `ServiceDetailModal.tsx`):**
   - Continuous square dark-card horizontal marquee (`"Six Integrated Practice Areas."`), quick-jump practice pill bar, 6 alternating `4/3` rounded-3xl image showcases with blue practice number title + black editorial headline + deliverable bullets + `Request Scope` & `Full Capability Specs` modal trigger backed 100% by CMS `services`.
7. **Restore `/ai` (`AiPracticeShowcase.tsx`):**
   - Transform flat 12-card `PageBuilderRenderer` dump into the 4-band AI showcase: Strategic Overview, 3-column Generative Imagery grid, 2-column Agentic Mesh + 3 pipeline cards, and category-filterable Capabilities `(a–g)` bento grid backed by CMS `solutions`.
8. **Restore `/about`, `/living-tech`, `/contact`, `/saas`, `/clients`:**
   - `/about`: 2-col elevated Vision & Mission cards + 3×2 Core Values icon cards + searchable category-filterable FAQ accordion (`FaqAccordionSection`).
   - `/living-tech`: Living Technology 2-col manifesto + clean Industry Verticals accordion/grid + interactive categorized Technology Stack Matrix.
   - `/contact`: Install `d3` & `topojson-client`, restore dark `#070b14` left executive panel with SSR-safe client-only interactive `GlobeWireframe`, verified contact channels (`contact@covisioninfotech.com`), right `FormDots` dotted-separator architectural brief form with celebratory `canvas-confetti` submitting cleanly to `POST /api/leads`.

---

## Verification Milestones After Implementation

- Zero `undefined`, `NaN`, or `[object Object]` anywhere in CMS or DOM across `1440px`, `768px`, and `390px`.
- `audit-hardcoded-content.mjs`: `0` violations.
- `npm --prefix apps/web run typecheck`, `lint`, `test` (including isolated Postgres DB tests), `build`: all passing.
- `verify-docker-poc.mjs`, `verify-phase3c-cms.mjs`, `verify-phase3d-api.mjs`, `verify-phase4-migration.mjs`, `verify-phase5-ssr-e2e.mjs`, `verify-phase5-resilience.mjs`: all passing.
- Re-capture all `tests/visual-forensics/post-restoration/` screenshots across 3 viewports and confirm visual alignment in `docs/visual-regression-results.md`.
