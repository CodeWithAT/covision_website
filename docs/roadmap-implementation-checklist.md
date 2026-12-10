# CoVision Infotech — Deep Website Roadmap Task & Verification Checklist

**Source Document:** `C:\Users\This pc\Downloads\CoVision_Infotech_Website_Review_and_Improvement_Roadmap.docx` (*Review date: 7 December 2026*, 20 Sections)  
**Target Codebase:** [apps/web](file:///d:/office/days/covision_website/apps/web) + [packages/shared](file:///d:/office/days/covision_website/packages/shared) + [docs/claim-register.md](file:///d:/office/days/covision_website/docs/claim-register.md)  
**Live Production URL:** `https://covisioninfotech.com/` (also `https://covisionwebsite.vercel.app/`)  
**Active Deployment Snapshot (Updated 10 Dec 2026):** Live production `https://covisioninfotech.com/` (`main` synced with `staging`; Backup Branch `backup/main-08dec2026` at `0a8943f`; Excel tracker: **105 Done / 37 Pending / 3 Deferred P3**, Section 18 Launch Gate: **6 Done / 9 Pending**)

> [!IMPORTANT]
> This checklist covers **every section, table row, bullet, acceptance target, and launch checkbox** from the source `.docx` without omitting gaps. Items checked **`[x]`** are implemented and observed in the codebase/live site; items left **`[ ]`** are genuinely partial, untested in production, or awaiting **Engineering**, **Business/Product Owner**, or **Legal Counsel** action.

---

## Live Verification Ledger (Observed 10 Dec 2026)

| Check Scope | Latest Result Observed | Evidence / Notes |
| :--- | :--- | :--- |
| TypeScript & Nitro Vercel Build (`VERCEL=1`) | **PASS (`0` errors)** | Built to `nodejs24.x` preset with `cms-snapshot.json`, `147` `/cms-media/*` files, `nodemailer` SSR chunk |
| Oxlint (`npm run lint`) | **PASS (`0` warnings, `0` errors)** | Verified clean across `apps/web` (`0` warnings/errors) |
| Unit Tests (`npm run test` / Vitest) | **77 passed \| 4 skipped (`81` total, `15` files)** | Covers full sentence-level roadmap & Section 19 external-standards compliance (`roadmap-full-compliance.unit.test.ts`), credibility governance, monolith scrub, recently viewed, service standard, WCAG 2.2, telemetry/CWV, OWASP ASVS security (`phase3b-db.test.ts` skipped unless `TEST_DATABASE_URL` set) |
| Hardcoded Content & Production Audit | **PASS (`0` violations)** | Scanned via [audit-hardcoded-content.mjs](file:///d:/office/days/covision_website/poc/scripts/audit-hardcoded-content.mjs); `npm --prefix apps/web audit --omit=dev` -> `0` vulnerabilities |
| Live Health Endpoint (`/api/health`) | **HTTP `200` (`healthy`)** | Reported `"mode": "static-snapshot"`, `"cms": "snapshot"`, `"mail": "zoho-smtp"`, `"databases": { "covision_app": "unconfigured" }` |
| Live Zoho SMTP & Auto-Reply E2E | **PASS (`COV-2026-CBDAF3` & `COV-2026-7E6A60`)** | Verified team notification arrival in `covisioninfotech@zohomail.in` INBOX and visitor executive confirmation delivery to `abhay.tiwari3003@gmail.com`, plus server `websiteUrl` honeypot blocking |
| Live Cross-Browser Audit (`https://covisioninfotech.com/`) | **PASS across Chromium, Firefox & WebKit** | Chromium (`28/28`), Firefox (`28/28`), WebKit standalone `/` (`0` errors, `0` broken images, `0` overflow across `1440px`, `375px`, `320px`); compact single-viewport `/contact` + progressive slot picker live |
| Live SEO & Full Link Crawl (`36` sitemap URLs) | **PASS (`0` broken links across `42` unique internal hrefs, `0` duplicates)** | `/sitemap.xml` (`200`, `36` URLs), `/robots.txt` (`200`), `/.well-known/security.txt` (`200`), `0` broken links across all sitemap pages + internal `<a href>` links |
| Core Web Vitals & WCAG 2.2 AA Baseline | **LCP & CLS Good locally (`CLS = 0`); Field CrUX Pending** | Unified `Inter Tight` + `.woff2` preloads (`CLS = 0.0000` in throttled 4G Chromium), `scroll-padding-top`, `:focus-visible`, `<MotionConfig reducedMotion="user">`. **Pending:** real-device field INP/CrUX & manual NVDA/VoiceOver QA |
| Live HTTP Security Headers & OWASP Hardening | **PASS (All 5 Core Headers + HSTS Live)** | Verified `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy` (plus `/api/redirects` open-redirect guard & zero `localhost:8081` route fallbacks) |

---

## Priority Open Queue (What Remains for Senior Review)

### A. Technical Items Still Open (Engineering)
- [ ] **Real-Device Field CWV Telemetry (INP & CrUX)**: Lab 4G Chromium `CLS = 0.0000` + `LCP <= 2.5s` verified and zero-PII first-party `/api/telemetry` + Web Vitals beacon active ([analytics.ts](file:///d:/office/days/covision_website/apps/web/src/lib/analytics.ts), [telemetry.ts](file:///d:/office/days/covision_website/apps/web/src/routes/api/telemetry.ts)), **pending Google Search Console CrUX / external dashboard review** (`Section 12`, `Section 18.12`).
- [ ] **Connect External Analytics SDK & Google Search Console**: First-party consent-gated `/api/telemetry` beacon + `VITE_GA_MEASUREMENT_ID` / `VITE_PLAUSIBLE_DOMAIN` loader ([analytics.ts](file:///d:/office/days/covision_website/apps/web/src/lib/analytics.ts)), `VITE_GSC_VERIFICATION` meta hook ([__root.tsx](file:///d:/office/days/covision_website/apps/web/src/routes/__root.tsx)), [apps/web/.env.example](file:///d:/office/days/covision_website/apps/web/.env.example), and GPC/opt-in banner are ready; **pending owner Search Console verification token & external analytics ID in Vercel (`Section 12`, `Section 13`, `Section 16`, `Section 18.14`)**.
- [ ] **Manual Screen-Reader Audit (`WCAG 2.2 AA`)**: Focus ring, `scroll-padding-top`, `MotionConfig reducedMotion="user"`, contrast fixes, and automated WCAG checks done (`0` heading skips, `0` missing alts/labels); **manual NVDA / VoiceOver walkthrough pending** (`Section 12`, `Section 18.11`).
- [ ] **Sentry Error Monitoring & Live DB Backup Restore Drill**: CI ([ci.yml](file:///d:/office/days/covision_website/.github/workflows/ci.yml)), 17-path uptime + SSR integrity monitor ([uptime-monitor.yml](file:///d:/office/days/covision_website/.github/workflows/uptime-monitor.yml)), `/.well-known/security.txt`, zero-PII `client_error` runtime telemetry ([analytics.ts](file:///d:/office/days/covision_website/apps/web/src/lib/analytics.ts)), repeatable `db:verify-recovery` drill ([db-recovery-drill.mjs](file:///d:/office/days/covision_website/apps/web/scripts/db-recovery-drill.mjs)), SOP ([staging-release-and-recovery-sop.md](file:///d:/office/days/covision_website/docs/staging-release-and-recovery-sop.md)), and Vercel Security Headers are live; **pending Sentry DSN setup & live cloud Postgres drill when managed DB is provisioned** (`Section 12`, `Section 18.10`).
- [ ] **Provision Hosted PostgreSQL + Payload CMS Admin (When VPS/Cloud DB Ready)** so content edits work directly via CMS Admin UI instead of repo snapshot rebuilds, and leads/newsletter persist in DB tables alongside Zoho SMTP delivery (`Docker POC already verified locally`).

### B. Business & Product Owner Decisions Required
- [ ] Formal approval of homepage positioning & target buyer wording (`Section 18.1`, `CLM-060`).
- [ ] Confirm SaaS product maturity (`Available` / `Early Access` / `Pilot` / `Planned`), `"Native"` connectors vs custom services, and supply real product screenshots/sandbox/walkthrough demos (`CLM-040`–`CLM-044`, `Section 8`, `Section 18.2`).
- [ ] Verify service practice tech stacks & clean legacy CMS `'monolith'` tag (`CLM-061`).
- [ ] Provide verified registered office street address, business phone number, official social links, and leadership profiles (`CLM-075`, `CLM-077`, `Section 11`).
- [ ] Collect written approvals for named customer logos, testimonials, and case-study metrics if un-anonymising (`CLM-010`–`CLM-012`, `CLM-030`–`CLM-034`, `Section 4`, `Section 18.3`).
- [ ] Confirm monitored desk mailboxes/CRM owners & `1 business day` IST SLA (`CLM-050`, `CLM-051`, `Section 14`, `Section 16`, `Section 18.15`).
- [ ] Publish recurring editorial insights & customer-outcome content (currently `1` published article in CMS snapshot) (`Section 13`).

### C. Legal Counsel & Security Sign-Off Required
- [ ] Review and approve `/legal/privacy-policy`, `/legal/cookie-notice`, `/legal/terms-of-use`, `/legal/accessibility-statement` (`CLM-076`, currently `noindex` working baselines) and contracting terms on `/about#commercial` (`CLM-079`, `Section 11`, `Section 18.9`).
- [ ] Validate subprocessor/vendor list (`Vercel`, `Zoho`) and supply CPA/registrar certificates before restoring any `SOC 2`, `ISO 27001`, `HIPAA`, or `PCI-DSS` claims (`CLM-020`–`CLM-023`, `Section 4`).

---

## Deep Section-by-Section Task Checklist (All 20 Roadmap Sections)

### Core Recommendation & Sections 1–2: Executive Summary & Review Scope
- [x] **Turn "Living Technology" into a clear, outcome-driven buyer story** (`Section 1`, `Core Recommendation`): Plain-language headline *"Technology that moves your business forward."* paired with outcome-oriented services and dedicated product journeys ([HeroEditorialLight.tsx](file:///d:/office/days/covision_website/apps/web/src/components/home/HeroEditorialLight.tsx), [index.tsx](file:///d:/office/days/covision_website/apps/web/src/routes/index.tsx)).
- [x] **Separate mixed sections into clear buyer journeys** (`Section 1`): Dedicated hubs and detail pages for `/services/$slug`, `/saas/$slug`, `/industries`, `/case-studies`, `/insights`, `/about`, `/security`, `/contact`.
- [x] **Preserve core capability areas & 5 product suite names** (`Section 1`): All 6 service practices + `CoCommerce™`, `CogniFlow AI™`, `CoEdge Fabric™`, `CoVision Lattice Studio™`, and `DataPulse BI™` retained and structured cleanly.
- [ ] **Provide interactive live demos, real UI screenshots & full product documentation** (`Section 1`, `Section 8`): Illustrative workbench UI & demo request CTAs exist; real screenshots, sandbox demo videos, and standalone docs are **pending product owner assets**.
- [ ] **Complete source-code / analytics / pentest / CWV validation per Section 2 Scope** (`Section 2`): Source code, DB POC, cross-browser E2E, and Vercel SSR verified; **pending:** production analytics/Search Console, external pentest, and fixing `/` CLS (`0.2227`).

### Section 3: Current Website Assessment (9 Assessment Workstreams)
- [x] **Positioning**: Keep *"Living Technology"* concept, explain in plain business language ([LivingTechnologySection.tsx](file:///d:/office/days/covision_website/apps/web/src/components/home/LivingTechnologySection.tsx), [living-tech.tsx](file:///d:/office/days/covision_website/apps/web/src/routes/living-tech.tsx)).
- [x] **Services**: Build 6 dedicated service pages with problems, outcomes, delivery model & proof ([services.$slug.tsx](file:///d:/office/days/covision_website/apps/web/src/routes/services.$slug.tsx)).
- [x] **Products**: Build dedicated page + maturity status (`Available` / `Early Access` / `Pilot` / `Planned`) per SaaS product ([saas.$slug.tsx](file:///d:/office/days/covision_website/apps/web/src/routes/saas.$slug.tsx), [credibility-governance.ts](file:///d:/office/days/covision_website/apps/web/src/lib/credibility-governance.ts)).
- [x] **Proof & Trust / Case Studies Enforcement**: Enforce verifiable-only publishing & anonymise unapproved brands/metrics automatically ([credibility-governance.ts](file:///d:/office/days/covision_website/apps/web/src/lib/credibility-governance.ts)).
- [ ] **Proof & Trust / Case Studies Owner Substantiation**: Obtain written approvals, dates, and benchmark reports to restore any masked client names or numeric metrics (`CLM-010`–`CLM-034`).
- [x] **Conversion (Booking Calendar & Zoho Inbox Verification)**: Structured 5-intent form, interactive Mon–Fri IST/UTC preferred slot picker + external booking URL support ([booking-slots.ts](file:///d:/office/days/covision_website/apps/web/src/lib/booking-slots.ts)), reference codes (`COV-...`), anti-spam honeypot, and live Zoho SMTP notification + visitor auto-reply tested (`COV-2026-CBDAF3` & `COV-2026-7E6A60`). *(Hosted Postgres DB archival remains pending VPS/cloud DB.)*
- [x] **Navigation**: Consistent sticky global nav with `Services`, `Products`, `Industries`, `Our Work`, `Resources`, `Company` ([CoVisionNavbar.tsx](file:///d:/office/days/covision_website/apps/web/src/components/layout/CoVisionNavbar.tsx)).
- [x] **Content Clarity**: Plain-language summaries up front, technical architecture collapsed or deeper down the page (`HeroEditorialLight.tsx`, `services.$slug.tsx`).
- [x] **User Retention**: Privacy-conscious *"Recently Viewed"* / *"Continue Exploring"* built into hero, `/saas`, `/insights`, and floating drawer ([recently-viewed.ts](file:///d:/office/days/covision_website/apps/web/src/lib/recently-viewed.ts), [ContinueExploringStrip.tsx](file:///d:/office/days/covision_website/apps/web/src/components/shared/ContinueExploringStrip.tsx)).

### Section 4: Critical Credibility & Compliance Review (P0 Immediate Action)
- [x] **Create & maintain Claim Register** (`CLM-001` to `CLM-079`): Built in [docs/claim-register.md](file:///d:/office/days/covision_website/docs/claim-register.md) with quarterly review (`2027-03-08`).
- [x] **Remove/soften unverified `99.99%` uptime / SLA promises** (`CLM-001`, `CLM-050`, `CLM-062`, `CLM-074`): Softened to *"Designed for High Availability"* and `1 business day` response window; unverified `sla`/`metrics` suppressed in code.
- [x] **Remove/soften unverified `SOC 2 Type II`, `ISO 27001`, `HIPAA`, `PCI-DSS` claims** (`CLM-020`–`CLM-023`): Replaced with `-aligned` engineering wording + explicit disclosure banner on [security.tsx](file:///d:/office/days/covision_website/apps/web/src/routes/security.tsx) (*"do not represent third-party compliance attestations"*).
- [x] **Anonymise unapproved Fortune 500 logos, testimonials & case study metrics** (`CLM-010`–`CLM-012`, `CLM-030`–`CLM-034`): Masked publicly via `anonymizePendingCaseStudy` and `Representative Architecture Scope` labels.
- [x] **Remove/soften unproven latency, throughput, GMV & ROI benchmarks** (`CLM-002`, `CLM-003`, `CLM-005`–`CLM-009`, `CLM-044`): Replaced with qualitative descriptors until test methodology is documented.
- [x] **Clarify infrastructure & PoP coverage (`120+ PoPs`, `"Global Edge Network"`)** (`CLM-004`, `CLM-074`): Renamed to `Multi-Region Edge` / `Cloud & Edge Architecture`; `CoEdge Fabric™` disclosed as a managed offering over AWS, Azure, GCP, or Cloudflare.
- [ ] **Collect owner evidence & signed client/audit approvals** before restoring any softened numeric, certification, SLA, or client-name claim.

### Section 5: Define the Audience and the Message
- [x] **Serve 5 distinct buyer audiences with dedicated CTAs** ([HeroEditorialLight.tsx](file:///d:/office/days/covision_website/apps/web/src/components/home/HeroEditorialLight.tsx) `AUDIENCE_PATHWAYS` -> [contact.tsx](file:///d:/office/days/covision_website/apps/web/src/routes/contact.tsx)):
  - [x] Business leaders / founders -> *"Discuss a project"* (`/contact?intent=project`)
  - [x] CIO / CTO / engineering leaders -> *"Book a technical consultation"* (`/contact?intent=technical`)
  - [x] Product owners -> *"Request a product demo"* (`/contact?intent=demo`)
  - [x] Procurement / security teams -> *"Request security information"* (`/contact?intent=security`)
  - [x] Partners / channel ecosystem -> *"Become a partner"* (`/contact?intent=partner`)
- [x] **Adopt exact Section 5 Homepage Hero Message & CTAs**:
  - Headline: *"Technology that moves your business forward."*
  - Copy: *"CoVision Infotech designs and builds intelligent software, AI-enabled workflows and cloud platforms that help organisations modernise operations, launch digital products and scale with confidence."*
  - CTAs: *"Discuss your project"* + *"Explore our products"*
  - Living Technology philosophy retained below as delivery philosophy section.

### Section 6: Recommended Website Structure & Navigation
- [x] **Implement all 8 top-level menu groups cleanly**:
  - [x] `Home` (`/`)
  - [x] `Services` (`/services` + 6 practices + `/ai`)
  - [x] `Products` (`/saas` + 5 product pages + `/saas#compare`)
  - [x] `Industries` (`/industries` backed by published CMS sectors)
  - [x] `Our Work` (`/case-studies`, `/case-studies/$slug`, `/clients`, `/living-tech`)
  - [x] `Resources` (`/insights`, `/blog`, `/resources`, `/videos`, `/categories/$slug`, `/authors/$slug`, `/about#faq`)
  - [x] `Company` (`/about`, `/security`, `/careers`, `/contact`)
  - [x] `Contact` (`/contact` supporting Project, Demo, Technical/Security, Partner & Support intents)
- [x] **Compact sticky header with clear logo, 6 top-level choices & standout `"Let's talk"` CTA** ([CoVisionNavbar.tsx](file:///d:/office/days/covision_website/apps/web/src/components/layout/CoVisionNavbar.tsx)).
- [x] **Focused dropdown menus** for multi-link categories while keeping `Industries` direct.
- [x] **Consistent header, footer, typography & CTA hierarchy** across all routes ([__root.tsx](file:///d:/office/days/covision_website/apps/web/src/routes/__root.tsx), [app.css](file:///d:/office/days/covision_website/apps/web/src/styles/app.css)).
- [x] **Mobile menu, `>= 44px` tap targets & persistent unobtrusive mobile quick-contact bar** ([CoVisionNavbar.tsx](file:///d:/office/days/covision_website/apps/web/src/components/layout/CoVisionNavbar.tsx), [MobileQuickContactBar.tsx](file:///d:/office/days/covision_website/apps/web/src/components/layout/MobileQuickContactBar.tsx)).
- [x] **Breadcrumbs on inner pages + footer legal/contact routes**: Reusable [Breadcrumbs.tsx](file:///d:/office/days/covision_website/apps/web/src/components/ui/Breadcrumbs.tsx) + `BreadcrumbList` JSON-LD across inner pages; [CoVisionFooter.tsx](file:///d:/office/days/covision_website/apps/web/src/components/layout/CoVisionFooter.tsx) includes legal entity, email, hours, trust/legal links & contact routes. *(Note: registered address, verified phone & social URLs remain empty cleanly pending `CLM-075`.)*

### Section 7: Recommended Homepage Layout & Visual Design Direction
- [x] **Follow 10-Section Homepage Architecture** ([index.tsx](file:///d:/office/days/covision_website/apps/web/src/routes/index.tsx)):
  1. [x] Header & Navigation ([CoVisionNavbar.tsx](file:///d:/office/days/covision_website/apps/web/src/components/layout/CoVisionNavbar.tsx))
  2. [x] Hero (`HeroEditorialLight.tsx` + 5 Buyer Pathways)
  3. [x] Trust Strip (`TRUST_PILLARS` showing 4 engagement principles; **pending real logos/badges once permissioned; the 4 pillars are practice statements registered as CLM-080..083 and still need owner verification**)
  4. [x] What We Do ([PracticePortfoliosSection.tsx](file:///d:/office/days/covision_website/apps/web/src/components/home/PracticePortfoliosSection.tsx) — 6 outcome-focused cards)
  5. [x] Featured Products ([SaaSProductShowcaseSection.tsx](file:///d:/office/days/covision_website/apps/web/src/components/shared/SaaSProductShowcaseSection.tsx) — status badges, previews, spec & demo CTAs)
  6. [x] How We Deliver ([LivingTechnologySection.tsx](file:///d:/office/days/covision_website/apps/web/src/components/home/LivingTechnologySection.tsx) + [EngineeringSynergySection.tsx](file:///d:/office/days/covision_website/apps/web/src/components/home/EngineeringSynergySection.tsx))
  7. [x] Selected Work ([OurWorkSpotlightSection.tsx](file:///d:/office/days/covision_website/apps/web/src/components/home/OurWorkSpotlightSection.tsx) — anonymised under NDA)
  8. [x] Why CoVision ([WhyChooseUsSection.tsx](file:///d:/office/days/covision_website/apps/web/src/components/home/WhyChooseUsSection.tsx))
  9. [x] Insights ([HomeInsightsSection.tsx](file:///d:/office/days/covision_website/apps/web/src/components/home/HomeInsightsSection.tsx))
  10. [x] Final CTA & Footer ([ArchitecturalContactSection.tsx](file:///d:/office/days/covision_website/apps/web/src/components/contact/ArchitecturalContactSection.tsx) + `CoVisionFooter.tsx`)
- [x] **Restrained enterprise palette & typographic scale** (`#FFFFFF`/`#F8FAFC` paper, `#0A1628` navy, `#0052cb` cobalt, single self-hosted sans-serif family `Inter Tight` (re-audit fix; `JetBrains Mono` kept only for small technical labels)).
- [ ] **Replace illustrative imagery with real product UI screenshots, team photos & project visuals** (`Section 7`): Curated bespoke WebP/JPG illustrations and interactive previews exist today; real product captures & team photography are **pending owner assets**.
- [x] **Consistent cards, radii, icons & restrained motion** (`Section 7`): Infinite scrolling marquees removed from `/` & `/services`, shimmer/glow blobs removed, `prefers-reduced-motion` implemented in [app.css](file:///d:/office/days/covision_website/apps/web/src/styles/app.css).
- [x] **Responsive verification across phone/tablet/desktop**: Verified `0` horizontal overflow at `1440px`, `375px`, and `320px`.

### Section 8: Product Strategy (Turn Names into Sellable Experiences)
- [x] **Build individual sellable pages answering all 6 buyer questions** for all 5 platforms ([saas.$slug.tsx](file:///d:/office/days/covision_website/apps/web/src/routes/saas.$slug.tsx), [saas-product-dossiers.ts](file:///d:/office/days/covision_website/apps/web/src/lib/saas-product-dossiers.ts)):
  - [x] `CoCommerce™` -> `/saas/cocommerce` (`Early Access`, CTA: *Request a commerce demo*)
  - [x] `CogniFlow AI™` -> `/saas/cogniflow-ai` (`Early Access`, workflow & HITL guardrails)
  - [x] `CoEdge Fabric™` -> `/saas/coedge-fabric` (`Pilot`, explicitly disclosed as managed edge/CDN service offering)
  - [x] `CoVision Lattice Studio™` -> `/saas/coui-studio` (`Available`, component foundry/tokens/accessibility)
  - [x] `DataPulse BI™` -> `/saas/datapulse-bi` (`Pilot`, connectors, streaming, dashboards & governance)
- [x] **Display explicit product maturity status everywhere (`Available` / `Early Access` / `Pilot` / `Planned`)**.
- [x] **Distinguish tested `Native` integrations vs `Custom Service` integrations** cleanly in UI table (`saas.$slug.tsx`).
- [x] **Publish per-product FAQs, onboarding steps, support route & directional release milestones** (`Readiness Center`, invented version numbers & dates removed per `CLM-042`).
- [ ] **Owner verification & real product assets (`CLM-040`–`CLM-044`)**: Confirm actual tested native connectors, attach real screenshots/short demo recordings/live demo environments, and replace directional release notes with real versioned changelogs/docs as products mature.

### Section 9: User-Friendly Features to Add
#### 9.1 Recently Viewed Pages
- [x] **Track non-sensitive title, URL, category & timestamp in first-party `localStorage`** ([recently-viewed.ts](file:///d:/office/days/covision_website/apps/web/src/lib/recently-viewed.ts)).
- [x] **Display last 3–5 unique pages (`MAX_RECENT_ITEMS = 5`) on homepage, product hub & resource hub** ([HeroEditorialLight.tsx](file:///d:/office/days/covision_website/apps/web/src/components/home/HeroEditorialLight.tsx), [ContinueExploringStrip.tsx](file:///d:/office/days/covision_website/apps/web/src/components/shared/ContinueExploringStrip.tsx), `RecentlyViewedWidget.tsx`).
- [x] **Strictly exclude sensitive/private paths** (`/contact`, `/enquiry`, `/admin`, `/preview`, `/api`, `/login`, `/payment`, `/checkout`, `/account`, `/portal` — unit tested in [recently-viewed.unit.test.ts](file:///d:/office/days/covision_website/apps/web/tests/recently-viewed.unit.test.ts)).
- [x] **Consent gating, GPC compliance, Clear History & disabled-storage fallback** ([cookie-consent.ts](file:///d:/office/days/covision_website/apps/web/src/lib/cookie-consent.ts), zero third-party ad sharing).

#### 9.2 Other High-Value Features
- [x] **Product comparison (`High`)**: Interactive side-by-side matrix at `/saas#compare` ([SaaSProductComparisonMatrix.tsx](file:///d:/office/days/covision_website/apps/web/src/components/shared/SaaSProductComparisonMatrix.tsx)).
- [x] **Product demo request (`High`)**: `/contact?intent=demo&product=...` pre-selects product & demo flow.
- [x] **Structured enquiry form (`High`)**: Multi-intent capture (`project`, `demo`, `technical`, `partner`, `support`) ([EnterpriseLeadForm.tsx](file:///d:/office/days/covision_website/apps/web/src/components/contact/EnterpriseLeadForm.tsx)).
- [x] **Global search (`Medium`)**: Keyboard-accessible `⌘K` / `Ctrl+K` overlay ([GlobalSearchModal.tsx](file:///d:/office/days/covision_website/apps/web/src/components/layout/GlobalSearchModal.tsx) + [/api/search](file:///d:/office/days/covision_website/apps/web/src/routes/api/search.ts)).
- [x] **Knowledge centre / FAQs (`Medium`)**: `/insights` hub + categorized searchable FAQ on `/about#faq` + product FAQs.
- [ ] **Meeting scheduler (`Medium`)**: Interactive progressive Mon–Fri IST/UTC consultation slot selector + optional external booking embed (`VITE_CALENDAR_BOOKING_URL`) live on `/contact`; **connect live Cal.com/Calendly URL once team calendar link is provisioned**.
- [ ] **Chat / support widget (`Low–Medium`)**: Deferred intentionally to avoid clutter; replaced by `Get support` route (`/contact?intent=support`) and mobile quick-contact bar ([MobileQuickContactBar.tsx](file:///d:/office/days/covision_website/apps/web/src/components/layout/MobileQuickContactBar.tsx)).
- [ ] **Language / region readiness (`Medium`)**: `IST (UTC+5:30)` + EU/US hours, `DD MMM YYYY` format, and SOW currency notes implemented (`/about`); **multi-language i18n deferred to `P3`**.

### Section 10: Service-Page Content Standard (8-Part Repeatable Template)
- [x] **Enforce consistent 8-part buyer flow UI across all 6 practices** ([service-page-standard.ts](file:///d:/office/days/covision_website/apps/web/src/lib/service-page-standard.ts), [services.$slug.tsx](file:///d:/office/days/covision_website/apps/web/src/routes/services.$slug.tsx), verified via [service-page-standard.unit.test.ts](file:///d:/office/days/covision_website/apps/web/tests/service-page-standard.unit.test.ts)):
  1. [x] Business problem in buyer's language
  2. [x] Measurable outcome dimensions (*Time*, *Cost*, *Reliability*, *Customer experience*, *Decision quality*)
  3. [x] Technical capabilities without jargon overload
  4. [x] 3–5 realistic buyer use cases per service
  5. [x] 6-stage delivery approach (*Discovery*, *Design*, *Build*, *Quality assurance*, *Deployment*, *Support*)
  6. [ ] Technology & integrations *(Section rendered cleanly in UI and legacy `'monolith'` tag + `'Lattice / monolith'` phrasing scrubbed from public runtime via `credibility-governance.ts`; **practice leads still need to audit & confirm supported tools in CMS — `CLM-061`**)*
  7. [x] Proof section (clearly labeled `Representative Architecture Scope` until client approvals arrive)
  8. [x] Contextual next-step CTA per service
- [ ] **Quarterly editorial copy review (`CLM-060`)**: Practice leads to sign off plain-language problem/outcome/use-case copy.

### Section 11: Trust, Proof & International Readiness
- [ ] **Company identity (`CLM-075`)**: `CoVision Infotech Private Limited` & `contact@covisioninfotech.com` live; **registered street address, verified telephone numbers, and registration details withheld publicly until owner confirmation**.
- [ ] **Leadership & team (`CLM-077`)**: 5 functional delivery accountability streams live at `/about#ownership` ([AboutGovernanceSection.tsx](file:///d:/office/days/covision_website/apps/web/src/components/about/AboutGovernanceSection.tsx)); **named leadership bios, roles, photos & LinkedIn URLs pending owner input**.
- [ ] **Portfolio & client references (`CLM-010`–`CLM-034`)**: Representative anonymised work & quotes live; **written client disclosure approvals pending**.
- [x] **Security overview & responsible disclosure (`CLM-078`)**: Live at `/security` ([security.tsx](file:///d:/office/days/covision_website/apps/web/src/routes/security.tsx)) with transparent practice disclosure (`1 business day` IST goal). *(Owner to confirm dedicated monitoring of security inbox.)*
- [x] **Delivery governance & commercial clarity (`CLM-079`)**: Published at `/about#ownership` and `/about#commercial` (4 engagement models, post-enquiry steps, SOW precedence). *(Pending delivery/legal review.)*
- [ ] **Legal & governance policies (`CLM-076`)**: Baseline `/legal/privacy-policy`, `/legal/cookie-notice`, `/legal/terms-of-use` (`/legal/terms-and-sla`), `/legal/accessibility-statement` live (`HTTP 200`, `noindex`) ([legal-policies.ts](file:///d:/office/days/covision_website/apps/web/src/lib/legal-policies.ts)); **formal legal counsel approval needed before indexing**.
- [x] **International business conventions**: Consistent business English, `DD MMM YYYY` dates, `IST (UTC+5:30)` time-zone baseline, no fabricated overseas offices.

### Section 12: Technical Robustness & Acceptance Targets
- [ ] **Performance & Core Web Vitals (`LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1` @ p75)**: Unified sans-serif font to `Inter Tight` + `.woff2` preloads (`CLS = 0.0000` in throttled 4G Chromium on `/`); **pending:** field INP & CrUX telemetry sampling on production.
- [ ] **Security & Headers**: HTTPS + HSTS live; Zod schema validation, in-memory + DB rate limits, sanitized HTML/SMTP headers, and encrypted Vercel secrets live; [apps/web/vercel.json](file:///d:/office/days/covision_website/apps/web/vercel.json) + Nitro `routeRules` emit `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and `CSP` (`0` production dependency vulnerabilities); **pending:** external security review/pentest & DB backup drill.
- [ ] **Accessibility (`Target WCAG 2.2 AA`)**: Focus ring, `scroll-padding-top`, `<MotionConfig reducedMotion="user">`, contrast fixes, and automated WCAG checks done (`0` heading skips, `0` missing alts/labels across `7` routes); **manual NVDA/VoiceOver QA remains**.
- [x] **SEO Foundations**: Unique titles/descriptions (`0` duplicates across `36` sitemap URLs), clean URLs, canonical tags, `/sitemap.xml`, `/robots.txt`, JSON-LD (`Organization`, `WebSite`, `ContactPage`, `Service`, `SoftwareApplication`, `FAQPage`, `CollectionPage`, `BreadcrumbList`), `/api/redirects` (with open-redirect guard), zero `localhost:8081` route fallbacks.
- [ ] **Reliability, Monitoring, Backups & Rollback**: `/api/health`, structured logs, CI ([ci.yml](file:///d:/office/days/covision_website/.github/workflows/ci.yml)), uptime workflow ([uptime-monitor.yml](file:///d:/office/days/covision_website/.github/workflows/uptime-monitor.yml)), SOP ([staging-release-and-recovery-sop.md](file:///d:/office/days/covision_website/docs/staging-release-and-recovery-sop.md)), `backup/main-08dec2026` & Vercel rollback live; **pending: Sentry DSN error monitoring & live Postgres backup-restore verification drill once cloud DB is provisioned.**
- [ ] **Analytics**: Opt-in cookie consent, GPC/DNT respect, and consent-gated CWV/event bridge live ([analytics.ts](file:///d:/office/days/covision_website/apps/web/src/lib/analytics.ts)); **GA4/Plausible measurement ID & Search Console pending.**
- [x] **Forms**: Client + server Zod validation, `websiteUrl` honeypot, rate limits, accessible error/success banners, and live Zoho SMTP + visitor auto-reply verified end-to-end (`COV-2026-CBDAF3` & `COV-2026-7E6A60`). *(Hosted Postgres persistence remains optional until cloud DB is provisioned.)*
- [x] **Maintainability**: Git branches (`staging`, `main`), Vercel Previews, Vitest, Oxlint, TypeScript checks & [.github/workflows/ci.yml](file:///d:/office/days/covision_website/.github/workflows/ci.yml) live and passing.
- [x] **Responsive Behaviour**: Tested live across `1440px`, `375px`, and `320px` in Chromium, Firefox, and WebKit (`0` horizontal overflow, `0` broken visible images).
- [ ] **Privacy**: Minimized collection, local-only opt-in storage, GPC respect & baseline policies live; **legal counsel & vendor DPA review (`Vercel`, `Zoho`) pending.**

### Section 13: SEO and Content Strategy
- [x] **Dedicated indexable page per service & product** (`6` services, `5` products, `/ai`, `/industries`) with distinct search intent and titles/headings.
- [x] **Internal cross-linking & focus pillars** between `/insights` (5 Section 13 authority pillars), `/services/$slug`, `/saas/$slug`, `/industries`, `/case-studies`, and `/contact`.
- [ ] **Consistent thought-leadership publishing across 5 pillars** (*AI & automation*, *Custom software*, *Cloud & engineering*, *Products*, *Customer outcomes*): Currently only `1` blog post exists in exported CMS snapshot (`cms-snapshot.json`) — editorial publishing cadence is **pending content team**.
- [ ] **Google Search Console & Analytics setup**: Verify `covisioninfotech.com` in Search Console, submit `/sitemap.xml`, and monitor queries/conversions.

### Section 14: Lead Generation and Conversion Design
- [x] **Implement all 5 visitor intent routes & dynamic fields** ([EnterpriseLeadForm.tsx](file:///d:/office/days/covision_website/apps/web/src/components/contact/EnterpriseLeadForm.tsx)):
  - [x] New software project -> *Discuss a project* (name, email, company, timeline, optional budget, summary)
  - [x] Interested in a product -> *Request a demo* (name, email, company, product, use case, meeting window)
  - [x] Technical/security review -> *Request technical information* (name, email, company, topic, requested doc/question)
  - [x] Partnership -> *Partner with us* (name, email, company, partner type, geography, idea)
  - [x] Customer support -> *Get support* (product/service, issue category, impact, contact details)
- [x] **Post-submission confirmation, reference code (`COV-...`), response window (`1 business day` IST) & monitored mailbox routing (`covisioninfotech@zohomail.in`)**.
- [ ] **Operational ownership confirmation (`CLM-050`–`CLM-051`)**: Live `/contact` Zoho notification + auto-reply verified (`COV-2026-CBDAF3` & `COV-2026-7E6A60`); confirm named human owners for each desk (`Business Owner`).

### Sections 15–16: Prioritised Roadmap (`P0`–`P3`), KPIs & Governance
- [x] **P0 & P1 Launch Essentials Implemented**: Claim hygiene, navigation, plain-language 10-section home, 6 service pages, 5 SaaS pages, 5-intent contact, `/industries`, `/security`, baseline legal pages, mobile layout, live cutover.
- [x] **P2 Differentiators Implemented**: Recently viewed, `#compare` product matrix, global search (`⌘K`), knowledge hub/FAQs, anonymised case studies.
- [ ] **P2/P3 Remaining Items**: Interactive meeting calendar & recorded product walkthrough videos (`P2`); customer portal, full docs hub, multilingual localization (`P3` — only if demand justifies).
- [ ] **Assign Section/KPI Owners & Activate Measurement (`Section 16`)**:
  - [ ] Track all 8 KPIs (*Qualified enquiry rate*, *Demo requests*, *Form abandonment*, *Engaged product visits*, *Recently viewed clicks*, *Field CWV*, *Search Console visibility*, *Quarterly freshness*).
  - [ ] Name explicit owners: **Business Owner** (claims/positioning), **Product Owners** (`5` SaaS pages), **Content Owner** (SEO), **Technical Owner** (security/CWV) + monthly KPI / quarterly claim review cadence (`Next review: 08 Mar 2027`).

### Section 17: Example Homepage Copy Direction
- [x] **Hero headline & buttons match**: *"Technology that moves your business forward."* + *"Discuss your project"* / *"Explore our products"*, paired with plain-language supporting copy.
- [x] **Services, Products & Why CoVision intros aligned**: exact Section 17 Services intro (re-audit fix), exact Section 17 Products intro ([SaaSProductShowcaseSection.tsx](file:///d:/office/days/covision_website/apps/web/src/components/shared/SaaSProductShowcaseSection.tsx)), exact Section 17 Why CoVision intro ([WhyChooseUsSection.tsx](file:///d:/office/days/covision_website/apps/web/src/components/home/WhyChooseUsSection.tsx)), and Copy Principle enforced across public copy.

### Section 18: Website Launch Checklist (All 15 Official Launch Checkboxes)
- [ ] **1. Company positioning and target audiences approved.** *(Implemented live; awaiting Business Owner formal sign-off — `CLM-060`.)*
- [ ] **2. All product names, descriptions, availability statuses and demos verified.** *(Implemented; awaiting Product Owner sign-off & real demo captures/sandboxes — `CLM-040`–`CLM-044`.)*
- [ ] **3. Every customer logo, testimonial and case study approved for publication.** *(All unapproved third parties strictly anonymised publicly until written permission — `CLM-010`–`CLM-034`.)*
- [x] **4. All numeric, SLA, performance and certification claims substantiated or removed.** *(Removed/softened via `credibility-governance.ts` & `docs/claim-register.md`.)*
- [x] **5. Homepage and all service/product pages reviewed for clarity and consistency.** *(10-section homepage, 8-part services, unified SaaS dossier template built & tested.)*
- [x] **6. Navigation, footer, breadcrumbs and mobile menu tested.** *(Verified live at `1440px`, `375px`, `320px` across Chromium, Firefox, WebKit.)*
- [x] **7. Recently viewed pages work, can be cleared and exclude sensitive routes.** *(Capped at 5, clearable, excludes `/contact`/`/admin`/`/api`/`/preview`, unit-tested.)*
- [x] **8. Forms tested end-to-end, including spam, validation, error and success states.** *(Verified live on `https://covisioninfotech.com/contact`: `COV-2026-CBDAF3` team Zoho INBOX + `COV-2026-7E6A60` auto-reply + `websiteUrl` honeypot guard; hosted Postgres DB persistence remains pending when VPS/cloud DB is attached.)*
- [ ] **9. Privacy, cookie, terms and contact information reviewed by the appropriate advisor.** *(Baseline notices live cleanly at `/legal/*` & `/security`; legal counsel review & physical street address/phone confirmation pending — `CLM-075`, `CLM-076`.)*
- [ ] **10. HTTPS, security headers, dependency updates, backups and monitoring verified.** *(HTTPS + all 5 security headers, `0` prod vulnerabilities, CI, uptime monitor workflow, and SOP live; **pending:** Sentry DSN alerting & live cloud Postgres backup-restore drill.)*
- [ ] **11. Accessibility checks completed for keyboard, focus, contrast, labels and screen readers.** *(Skip link, landmarks, `scroll-padding-top`, `:focus-visible`, contrast fixes, `MotionConfig`, and automated Chromium WCAG checks live; **pending:** manual NVDA/VoiceOver screen-reader QA.)*
- [ ] **12. Core Web Vitals and responsive performance checked on representative devices.** *(Responsive passed across Chromium/Firefox/WebKit; `CLS = 0.0000` & `LCP <= 2.5s` in throttled 4G Chromium; **pending:** production CrUX & field INP sampling.)*
- [x] **13. SEO titles, descriptions, sitemap, robots.txt, canonical URLs and redirects checked.** *(Live `/sitemap.xml` `36` URLs, `/robots.txt`, `0` duplicates, canonicals, JSON-LD, and redirects with open-redirect guard verified.)*
- [ ] **14. Analytics events and conversion goals validated without collecting unnecessary personal data.** *(Opt-in consent + GPC + first-party `analytics.ts` event bridge live; **pending:** GA4/Plausible measurement ID & Search Console connection.)*
- [ ] **15. Staging approval, production deployment, rollback and post-launch ownership documented.** *(Staging/main synced, [staging-release-and-recovery-sop.md](file:///d:/office/days/covision_website/docs/staging-release-and-recovery-sop.md) + `backup/main-08dec2026` rollback ready; **pending:** named Business/Product/SEO/Technical owner sign-offs.)*

### Sections 19–20: Reference Standards & Final Recommendation
- [ ] **Benchmark continuously against all 6 cited external standards**: Google Core Web Vitals (`web.dev/articles/vitals`), W3C WCAG 2.2 (`w3.org/TR/WCAG22/`), OWASP ASVS, Google Search Central SEO Starter Guide, Google Search Console, and Nielsen Norman Group UX heuristics.
- [ ] **Complete governance sequence before closing roadmap**: Sign off claims & product maturity (`CLM-001`–`CLM-079`) -> close open technical QA items (`CLS`, Vercel security headers, Analytics/Search Console, WCAG 2.2 audit, monitoring) -> publish verified proof assets over time.
