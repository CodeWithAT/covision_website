# CoVision Infotech Website — Remaining Actions & Launch Handoff Document

**Prepared:** 10 December 2026  
**Live Production URL:** `https://covisioninfotech.com/` (Vercel Deployment `dpl_F9a8BvnV4oEtsqq2ezxW53oYMrDy`, Commit `fa53fbc`)  
**Source Roadmap:** `CoVision_Infotech_Website_Review_and_Improvement_Roadmap.docx` (Sections 1–20 & Section 19 Reference Standards)  
**Supporting Trackers:** [CoVision_Website_Roadmap_Tracker.xlsx](file:///d:/office/days/covision_website/docs/CoVision_Website_Roadmap_Tracker.xlsx) | [roadmap-implementation-checklist.md](file:///d:/office/days/covision_website/docs/roadmap-implementation-checklist.md) | [claim-register.md](file:///d:/office/days/covision_website/docs/claim-register.md)

---

## 1. Executive Status Summary

Engineering implementation of the website redesign and technical hardening is **complete and verified live**.

| Metric / Verification Area | Current Verified State |
| :--- | :--- |
| **Tracker Progress (145 Action Items)** | **105 Done** (`72.4%`) · **37 Pending** (Owner / Legal / Content / External Infra) · **3 Deferred (`P3`)** |
| **Section 18 Launch Gate (15 Official Items)** | **6 Done** (`#4, #5, #6, #7, #8, #13`) · **9 Pending** (Owner Approvals, Legal, Manual Screen-Reader QA, External Analytics/DB) |
| **Automated Test Suite (`vitest run`)** | **15 test files passed · 77 passed \| 4 skipped (`81` total)** *(4 skipped Postgres tests are gated on `TEST_DATABASE_URL`)* |
| **Static Typecheck, Lint & Governance Audit** | `tsc --noEmit`: `0` errors · `oxlint`: `0` warnings (`151` files) · Hardcoded claim audit: `0` violations (`137` files) · `npm audit --omit=dev`: `0` vulnerabilities |
| **Live Production Verification** | `/api/health`: `healthy` · Full crawl: `36/36` sitemap URLs & `42/42` internal links (`0` broken) · Contact E2E & Zoho auto-reply (`COV-2026-CBDAF3`, `COV-2026-7E6A60`) verified · Security headers & `/.well-known/security.txt` live |

> [!IMPORTANT]
> No unverified SLA, security certification, client logo, performance metric, or unconfirmed contact detail is exposed publicly. Softened wording and anonymised placeholders remain automatically enforced in code until formal written approvals are recorded in [claim-register.md](file:///d:/office/days/covision_website/docs/claim-register.md).

---

## 2. What Is Left — Cleanly Grouped by Owner

### A. Business Owner & Executive Leadership (`11` Pending Tracker Items + Launch Gate `#1, #3, #15`)

| Tracker # | Required Action | Why It Matters / Reference |
| :--- | :--- | :--- |
| `#055` | Verify the **4 Trust Strip pillars** on Homepage (`CLM-080`–`CLM-083`) or supply replacement trust statements. | Roadmap Sec 7, [claim-register.md](file:///d:/office/days/covision_website/docs/claim-register.md) |
| `#056` | Collect written customer permissions before adding real client logos or partner badges to the Trust Strip. | `CLM-010`–`CLM-034`, Roadmap Sec 4 & 7 |
| `#017` | Obtain signed customer release letters to un-anonymise currently masked case studies and testimonials. | Launch Gate `#3`, `CLM-010`–`CLM-034` |
| `#094` | Confirm and supply official **registered postal address** and **verified business telephone number(s)** (`CLM-075`). | Roadmap Sec 11 |
| `#097` | Confirm and supply **company registration identifiers** (e.g., CIN / GST) suitable for public Trust / About pages. | Roadmap Sec 11 |
| `#052` | Provide verified official corporate social profile URLs (LinkedIn, GitHub, etc.) for the global footer (`CLM-075`). | Roadmap Sec 6 |
| `#096` | Provide real **executive leadership names, roles, biographies, headshots, and LinkedIn profiles** (`CLM-077`) to upgrade the 5 accountability streams on `/about`. | Roadmap Sec 11 |
| `#132` | Confirm named human owners and SLA monitoring roster for the 5 enquiry desks (`project`, `demo`, `technical`, `partner`, `support` — `CLM-050`/`051`). | Roadmap Sec 14 & 16 |
| `#137`, `#140` | Name explicit **Business, Product, Content, and Technical owners** and establish monthly KPI + quarterly claim review governance. | Roadmap Sec 16, Launch Gate `#15` |
| `#135`, `#142`, `#143`, `#145` | Record formal sign-off in sequence (**claims -> sitemap/content -> final design**), complete Phase 5 post-launch reviews, and run quarterly Claim Register sign-off (next review: `08 Mar 2027`). | Roadmap Sec 18 & 20, Launch Gate `#1` |

---

### B. Product Owners & Practice Leads (`7` Active + `3` Deferred P3 Items + Launch Gate `#2`)

| Tracker # | Required Action | Current Codebase State |
| :--- | :--- | :--- |
| `#072` | Review and sign off the official maturity labels across all **5 SaaS platforms** (`CLM-040`). | Currently live as: `CoVision Lattice Studio™` (`Available`), `CoCommerce™` & `CogniFlow AI™` (`Early Access`), `CoEdge Fabric™` & `DataPulse BI™` (`Pilot`). |
| `#073` | Verify tested **Native integrations vs. Custom Service integrations** per product (`CLM-040`). | Structured comparison matrix live on `/saas#compare` and individual product pages. |
| `#009`, `#063` | Provide **real product UI screenshots, team photographs, and short guided demo recordings/sandboxes** (`CLM-041`–`043`). | Interactive previews and curated 4K visuals are live today; real captures swap in via CMS without layout changes. |
| `#028` | Document reproducible load/benchmark environment, date, and test methodology before publishing any numeric performance claims. | Numeric claims stay softened until methodology is recorded in [claim-register.md](file:///d:/office/days/covision_website/docs/claim-register.md). |
| `#075` | Publish **versioned release notes and full product documentation** as product maturity progresses (`CLM-042`). | Structured Readiness Center & directional milestones live cleanly without invented version tags. |
| `#091` | **Practice Leads:** Audit the supported technology lists per service practice inside CMS (`CLM-061`). | Codebase now strips legacy `"monolith"` tags and `"Lattice / monolith"` copy at runtime; CMS source cleanup remains recommended. |
| `#084`, `#086`, `#136` *(Deferred P3)* | Evaluate live chat widget, multi-language localization, customer portal, docs hub, and partner portal only when international traffic/demand justifies. | Replaced cleanly today by `/contact?intent=support`, mobile quick-contact bar, and IST/UTC documentation. |

---

### C. Legal Counsel & Security Compliance (`4` Pending Items + Launch Gate `#9`)

| Tracker # | Required Action | Notes |
| :--- | :--- | :--- |
| `#102` | Review and legally approve the 4 baseline policies (`/legal/privacy-policy`, `/legal/cookie-notice`, `/legal/terms-of-use`, `/legal/accessibility-statement`) and commercial engagement wording on `/about#commercial` (`CLM-076`, `CLM-079`). | Legal routes currently carry `noindex, nofollow` working-baseline status until Counsel signs off. |
| `#026` | Supply valid, current compliance certificates/reports (issuer, scope, entity, validity date) before restoring any `SOC 2 Type II`, `ISO 27001`, `HIPAA`, or `PCI-DSS` claims (`CLM-020`–`023`). | Public pages intentionally display `-aligned` engineering wording + explicit non-attestation banner on `/security`. |
| `#098` | Draft and approve **product-specific SaaS terms** for each commercial software platform. | Only the 4 baseline site policies exist today. |
| `#125` | Complete Data Processing Agreement (**DPA**) & privacy vendor review for hosting (**Vercel**) and mail transport (**Zoho**). | Required for GDPR/CCPA procurement reviews. |

---

### D. Content & SEO Owner (`3` Pending Items)

| Tracker # | Required Action | Current Codebase State |
| :--- | :--- | :--- |
| `#128` | Publish recurring articles across all **5 Section 13 focus pillars** (*AI & automation*, *Custom software*, *Cloud & engineering*, *Products*, *Customer outcomes*). | `5` Focus Pillar cards with canonical internal links live on `/insights`; CMS snapshot currently contains `1` published article. |
| `#129` | Verify `https://covisioninfotech.com/` in **Google Search Console**, set `VITE_GSC_VERIFICATION` in Vercel, and submit `https://covisioninfotech.com/sitemap.xml`. | `<meta name="google-site-verification">` support is already wired in [__root.tsx](file:///d:/office/days/covision_website/apps/web/src/routes/__root.tsx). |
| `#139` | Review Search Console organic queries, impressions, branded vs. non-branded traffic, and quarterly content freshness monthly. | Roadmap Sec 13 & 16 KPI governance. |

---

### E. Engineering / External Infrastructure & Manual QA (`8` Pending Items + Launch Gate `#10, #11, #12, #14`)

All codebase integrations, API routes, and scripts for these items are already implemented and tested; only external credentials, cloud database provisioning, or manual human QA remain:

| Tracker # | Remaining Step | Already Built & Live Ready |
| :--- | :--- | :--- |
| `#115` *(Gate `#11`)* | Execute **manual screen-reader walkthrough** (`NVDA` on Windows / `VoiceOver` on macOS) across key user journeys. | Automated WCAG 2.2 checks (`scroll-padding-top`, `2px` `:focus-visible`, `min-h-[44px]` mobile bar, `MotionConfig reducedMotion="user"`, zero `onPaste=` lock, contrast tokens) all pass (`77/77` unit tests). |
| `#105` *(Gate `#12`)* | Review **real-device field INP & CrUX p75** metrics once sufficient live visitor traffic accumulates. | Unified `Inter Tight` `.woff2` (`CLS = 0`), passive `PerformanceObserver` (`LCP`/`INP`/`CLS`) forwarding to `/api/telemetry` verified. |
| `#120`, `#138` *(Gate `#14`)* | Add external `VITE_GA_MEASUREMENT_ID` or `VITE_PLAUSIBLE_DOMAIN` in Vercel (and whitelist origin in `vercel.json` / `vite.config.ts` CSP) if external analytics dashboard is desired. | Consent banner (`GPC`/`DNT` compliant), zero-PII `trackAnalyticsEvent`, `/api/telemetry` runtime log beacon, and dynamic opt-in SDK loader ([analytics.ts](file:///d:/office/days/covision_website/apps/web/src/lib/analytics.ts)) are already live. |
| `#118` *(Gate `#10`)* | Optionally add external **Sentry DSN** for automated pager/email error alerting. | 30-min GitHub Actions `17`-path uptime + header + SSR integrity monitor ([uptime-monitor.yml](file:///d:/office/days/covision_website/.github/workflows/uptime-monitor.yml)), `GlobalErrorView`, and zero-PII `client_error` telemetry are already live. |
| `#111`, `#123` *(Gate `#10`)* | Provision managed **PostgreSQL** (`DATABASE_URL` / `CMS_DATABASE_URL`) + **Payload CMS Admin**, then run one isolated backup-restore & recovery verification drill. | Drizzle migrations + down scripts, [db-recovery-drill.mjs](file:///d:/office/days/covision_website/apps/web/scripts/db-recovery-drill.mjs) (`npm run db:verify-recovery`), [apps/web/.env.example](file:///d:/office/days/covision_website/apps/web/.env.example), and [staging-release-and-recovery-sop.md](file:///d:/office/days/covision_website/docs/staging-release-and-recovery-sop.md) are ready. |
| Optional Booking Link | Optionally configure `VITE_CALENDAR_BOOKING_URL` (Cal.com / Calendly) in Vercel for direct calendar self-booking. | Built-in progressive Mon–Fri IST/UTC call-slot scheduler ([booking-slots.ts](file:///d:/office/days/covision_website/apps/web/src/lib/booking-slots.ts)) is already live on `/contact`. |
| `#010`, `#144` | Meta roll-up checks covering the items above (`real-device CrUX`, `Search Console`, `manual NVDA/VoiceOver`, external approvals). | Source audit, CI, security headers, SEO, forms, and OWASP ASVS tests already passing. |

---

## 3. Section 18 Official Launch Checklist Status (`6 / 15` Done · `9 / 15` Pending)

| # | Launch Checklist Item | Status | Owner | Summary |
| :-: | :--- | :---: | :--- | :--- |
| `1` | Company positioning and target audiences approved | `Pending` | Business Owner | Implemented live; awaiting formal sign-off (`CLM-060`) |
| `2` | All product names, descriptions, availability statuses and demos verified | `Pending` | Product Owner | Pages live; awaiting Owner confirmation & real screenshots/demos |
| `3` | Every customer logo, testimonial and case study approved for publication | `Pending` | Business Owner | Unapproved names & numbers safely anonymised today |
| `4` | All numeric, SLA, performance and certification claims substantiated or removed | **`Done ☑`** | Dev | Enforced via `credibility-governance.ts` & `claim-register.md` |
| `5` | Homepage and all service/product pages reviewed for clarity and consistency | **`Done ☑`** | Dev | 10-section homepage, 8-part services & unified SaaS template live |
| `6` | Navigation, footer, breadcrumbs and mobile menu tested | **`Done ☑`** | Dev | Verified at `1440px`, `375px`, `320px` across Chromium/Firefox/WebKit |
| `7` | Recently viewed pages work, can be cleared and exclude sensitive routes | **`Done ☑`** | Dev | Capped at 5, consent-gated, clearable, excludes sensitive paths |
| `8` | Forms tested end-to-end, including spam, validation, error and success states | **`Done ☑`** | Dev | Live Zoho inbox (`COV-2026-CBDAF3`) + auto-reply (`COV-2026-7E6A60`) + honeypot verified |
| `9` | Privacy, cookie, terms and contact information reviewed by the appropriate advisor | `Pending` | Legal | Working policies live (`noindex`); Counsel review + office address/phone pending |
| `10` | HTTPS, security headers, dependency updates, backups and monitoring verified | `Pending` | Dev | HSTS, 5 security headers, `security.txt`, CI, `0` vulns & uptime monitor live; managed DB drill & Sentry DSN pending |
| `11` | Accessibility checks completed for keyboard, focus, contrast, labels and screen readers | `Pending` | Dev | Automated WCAG 2.2 checks pass; manual NVDA/VoiceOver walkthrough pending |
| `12` | Core Web Vitals and responsive performance checked on representative devices | `Pending` | Dev | `CLS = 0` & responsive pass; field CrUX p75 traffic sampling pending |
| `13` | SEO titles, descriptions, sitemap, robots.txt, canonical URLs and redirects checked | **`Done ☑`** | Dev | `36/36` sitemap URLs & `42/42` internal links clean (`0` broken / `0` duplicates) |
| `14` | Analytics events and conversion goals validated without collecting unnecessary personal data | `Pending` | Dev | Zero-PII `/api/telemetry` beacon live; GA4/Plausible ID & Search Console pending |
| `15` | Staging approval, production deployment, rollback and post-launch ownership documented | `Pending` | Business Owner | Staging/main SOP & rollback ready; written team ownership sign-off pending |

---

## 4. Vercel Environment Variables Reference

Full template: [apps/web/.env.example](file:///d:/office/days/covision_website/apps/web/.env.example)

- **Active Mail Transport:** `SMTP_USER`, `SMTP_PASS` (optional `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_FROM`), `LEADS_NOTIFICATION_EMAIL`
- **Optional Self-Service Upgrades (No Code Rewrite Needed):**
  - `VITE_GSC_VERIFICATION` — Google Search Console verification meta tag
  - `VITE_CALENDAR_BOOKING_URL` — Cal.com / Calendly scheduling link inside `/contact`
  - `VITE_GA_MEASUREMENT_ID` or `VITE_PLAUSIBLE_DOMAIN` — Consent-gated external analytics *(add domain to CSP when enabling)*
  - `DATABASE_URL` / `CMS_INTERNAL_URL` — Live PostgreSQL & Payload CMS admin connection
