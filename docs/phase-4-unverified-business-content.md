# Phase 4 — Unverified, Conflicting & Obsolete Business Content Register

> Purpose: Explicit leadership sign-off ledger. Every unverified, conflicting, placeholder, or obsolete claim from the legacy static codebase is quarantined in **Draft** or **Global Admin-Only Metadata** (`_status: 'draft'` / `NEEDS_OWNER_CONFIRMATION` / `OBSOLETE`) and blocked from anonymous public API responses.

---

## 1. Contact, Legal & Social Items Flagged / Quarantined

| Category | Extracted Value | Source Location | Status | Blocker / Action Required for Sign-Off |
|---|---|---|---|---|
| Verified Primary Email | `contact@covisioninfotech.com` | `Footer.tsx`, `ContactSection.tsx`, `index.html` | `VERIFIED` | Publicly exposed in `CompanyInformation`. |
| Secondary Desk Email | `solutions@covisioninfotech.com` | `index.html` (`#seo-prerender`) | `NEEDS_OWNER_CONFIRMATION` | Redacted anonymously; confirm active inbox before publishing. |
| Telephone Line | `+1 (415) 890-4820` | `ContactSection.tsx` | `NEEDS_OWNER_CONFIRMATION` | Redacted anonymously; confirm whether synthetic placeholder or real phone line. |
| Regional Offices & Hubs | `Palo Alto • London • Singapore`; `4 Global Tech Hubs` | `ContactSection.tsx`, `HeroEditorialLight.tsx` | `NEEDS_OWNER_CONFIRMATION` | Street addresses missing; redacted anonymously until registered addresses supplied. |
| Social URLs | `https://linkedin.com`, `https://instagram.com` | `ContactSection.tsx` | `OBSOLETE` | Generic homepage links rather than CoVision company handles; supply official URLs. |
| Sister Domain Banner | `Cognitive Media` (`https://cogni-media-web.vercel.app/`) | `Footer.tsx` | `OBSOLETE` | Temporary Vercel preview link stripped anonymously; confirm official production domain or remove. |
| Legal Governance & Terms | `Privacy & Data Security` & `Enterprise Terms & SLA` (`Last reviewed: October 2026`) | `Footer.tsx` modals | `NEEDS_OWNER_CONFIRMATION` | Saved as draft pages `legal-privacy-policy` & `legal-terms-and-sla`; require legal review and formal dates. |

---

## 2. Internal Source Conflicts Detected During Migration

| Conflict Topic | Conflicting Values & Locations | Quarantine Record | Resolution Needed |
|---|---|---|---|
| **Enquiry Response SLA** | `"Response < 2h"` (`ContactSection.tsx`) vs `"Guaranteed 4-Hour Response"` (`GetInTouchBanner.tsx`) | `stat-sla-conflict-response` & `CompanyInformation.slaCommitments` | Owner must pick one binding commercial response target. |
| **Post-Launch Warranty** | `"60-Day Complimentary Hypercare Warranty"` (`Footer.tsx` & `FAQ_DATA #5`) vs `"90-day warranty & hypercare"` (`TechStackMatrix.tsx`) | `stat-warranty-conflict-days` & `CompanyInformation.slaCommitments` | Reconcile contract warranty period (`60` vs `90` days). |
| **Uptime SLA Figure** | `"99.99%"` (`HeroEditorialLight`, `Services`, `Footer`, `index.html`) vs `"99.995%"` (`TechStackMatrix.tsx`) vs `"99.999%"` (`CASE_STUDIES.novapay-global`) | `Statistics` (`draft`) | Standardize SLA guarantee wording across hero, MSA, and services. |
| **NovaPay Daily Volume Metric** | `"$1.2B daily throughput"` (`mockData.CASE_STUDIES` headline & commented `STRATEGIC_SPOTLIGHTS`) vs `"$4.2M Cloud Infrastructure Savings"` (`results[]`) vs `"$4.2B+"` in earlier Phase 1 summary note | `cs-novapay-global` (`draft`) | Verify exact audited client metric or redact named brand. |
| **Puma Scale Metric** | `"38% Mobile Conversion"` / `"140 retail outlets"` (`mockData.CASE_STUDIES`) vs `"4.2M+ Peak Shoppers Handled"` (commented `STRATEGIC_SPOTLIGHTS`) vs `"120K+ req/sec"` (earlier note) | `cs-puma-omnichannel` & `archive-legacy-sections` (`draft`) | Verify permitted client metrics or anonymize case study. |
| **Analytics Platform Count** | Showcase UI text states `"14+ platforms"` whereas `mockData.analyticsArsenal.tools` lists `16` named platforms | `service-data-analytics` (`verificationNotes`) | Align UI marketing badge with exact `16` items or curated subset. |
| **HTML FAQ Copy Defect** | `"automated failover motherboards"` in JSON-LD `FAQPage` Question #4 (`index.html:214`) | `faq-html-4` (`draft`) | Replace unintended phrasing before publishing schema FAQ. |

---

## 3. Unverified Client, Proof, Partner & SaaS Inventory (All Quarantined as Drafts)

1. **Named Client Brands (`15` + `1` product `Apto HRMS Suite` + `4` vertical placeholders):** `Puma`, `NovaPay Global`, `Fila`, `Silver Maharaja`, `Bloomberg`, `Novartis`, `Mango`, `Bertelsmann Group`, `Estée Lauder Companies`, `Rugs USA`, `HMD Global`, `Aura Health AI`, `FinGlobal Technologies (London)`, `Synapse AI Systems (San Francisco)`, `LogiCore Global (Singapore)`. All saved as `_status: 'draft'` until logo/usage permissions are confirmed.
2. **Case Studies (`3`) & Testimonials (`3` + `3` avatar portraits):** Held strictly as `_status: 'draft'` (`_status: 'draft'`, `0` anonymous API results).
3. **Proprietary SaaS Platforms (`5`):** Subdomains (`commerce|ai|edge|ui|bi.covisioninfotech.com`), `docs.covisioninfotech.com/*`, `$240M+ GMV`, `50,000+ events/sec`, `120+ PoPs`, `< 15ms` held as `_status: 'draft'`; `productUrl` normalized to `/saas/<slug>`.
4. **Cloud Partner Badges & Security Certifications:** `AWS Advanced Tier Partner`, `Microsoft Azure Solutions Partner`, `Google Cloud Premier Partner`, `NVIDIA Inception`, `SOC 2 Type II`, `ISO 27001`, `HIPAA`, `PCI-DSS Level 1` in `TechStackMatrix.tsx` & `TestimonialsAndProof.tsx` quarantined in draft solution `delivery-pods-and-governance-matrix` & draft `Statistics`/`FAQs`.
5. **Provisional Editorial Author:** `CoVision Editorial Team` flagged `NEEDS_OWNER_CONFIRMATION`; zero staff bios invented.
6. **Obsolete / Replaced Artifacts (`OBSOLETE` / Archived Drafts):** `ECOMMERCE_SUITE_DATA` (`5` offerings), `FAQ_DATA #3` (`360° eCommerce Suite`), commented `Hero.tsx` (`/globe.mp4`), commented `DEFINING_PILLARS` (`5`), commented `STRATEGIC_SPOTLIGHTS` (`3`), and `cogni-media-web.vercel.app`.
