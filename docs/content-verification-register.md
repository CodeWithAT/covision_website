# Business & Editorial Content Verification Register (Decision 3)

**Status:** Audit Baseline Created — Unverified Content Flagged Prior to Phase 4 Production Migration  
**Rules:** Unverified entries (`NEEDS_OWNER_CONFIRMATION` or `OBSOLETE`) MUST NOT be promoted as verified corporate facts on the final dynamic site until confirmed by business leadership.

---

## Status Legend
- `VERIFIED` — Confirmed from direct repository deliverables, legal verification files, or official directive.
- `NEEDS_OWNER_CONFIRMATION` — Present in existing SPA/mock files without independent factual proof; requires executive approval/correction prior to publishing in production CMS.
- `OBSOLETE` — Superseded prototype, temporary Vercel link, or unapproved placeholder requiring replacement or removal.

---

## 1. Contact Details, Channels & Physical Offices

| Item / Value in Current Codebase | Source File | Status | Verification / Action Required |
| :--- | :--- | :--- | :--- |
| Domain `https://covisioninfotech.com` | `index.html`, `Footer.tsx` | `VERIFIED` | Live production domain managed at GoDaddy |
| Legal Name `COVISION INFOTECH PRIVATE LIMITED` | `Footer.tsx:200`, `index.html:279` | `VERIFIED` | Matches corporate entity registration |
| Email `contact@covisioninfotech.com` | `Footer.tsx:84`, `ContactSection.tsx:66` | `NEEDS_OWNER_CONFIRMATION` | Confirm MX/inbox routing is live and monitored |
| Email `solutions@covisioninfotech.com` | `resendService.ts:116`, `index.html:277` | `NEEDS_OWNER_CONFIRMATION` | Confirm alias exists or unify to `contact@covisioninfotech.com` |
| Phone `+1 (415) 890-4820` ("North America & Global On-Call") | `ContactSection.tsx:73` | `NEEDS_OWNER_CONFIRMATION` | Looks like generated placeholder; verify real phone number before production |
| Offices `Palo Alto • London • Singapore`, `4 Tech Hubs`, `Palo Alto & London Desk` | `ContactSection.tsx:80, 206, 373` | `NEEDS_OWNER_CONFIRMATION` | Confirm actual physical/registered office addresses (e.g. India HQ + international desks) |

---

## 2. Social Profiles, Sister Company & Legal Documents

| Item / Value in Current Codebase | Source File | Status | Verification / Action Required |
| :--- | :--- | :--- | :--- |
| LinkedIn (`https://linkedin.com`) & Instagram (`https://instagram.com`) | `ContactSection.tsx:303, 316` | `OBSOLETE` | Generic homepage URLs, not official CoVision company profiles; replace with real company handles |
| Sister Company Link `https://cogni-media-web.vercel.app/` (`Cognitive Media` / `CogniVision Group`) | `Footer.tsx:47-66` | `OBSOLETE` | Temporary Vercel domain (`Decision 3`: do not publish as permanent destination; wait for official CogniMedia custom domain) |
| Privacy & Data Security modal (`SOC 2 Type II`, `GDPR`, `CCPA`, `ISO 27001`, `"Last reviewed: October 2026"`) | `Footer.tsx:254-371` | `NEEDS_OWNER_CONFIRMATION` | Legal review & official counsel sign-off required; publish on canonical `/privacy` route |
| Enterprise Terms & SLA modal (`99.99% SLA`, `15-Minute P1 escalation`, `60-Day Hypercare`) | `Footer.tsx:332-365` | `NEEDS_OWNER_CONFIRMATION` | Legal counsel verification of binding SLA/warranty terms; publish on canonical `/terms` route |

---

## 3. SaaS Products & Subdomains

| Product | Current Subdomain / URLs | Source File | Status | Action Required per Decision 3 |
| :--- | :--- | :--- | :--- | :--- |
| `CoCommerce™` | `commerce.covisioninfotech.com`, `docs.covisioninfotech.com/commerce` | `SaaSProductsSection.tsx:32, 50-51` | `OBSOLETE` (URLs) / `NEEDS_OWNER_CONFIRMATION` (Metrics `$240M+ GMV`) | Route internally to `/saas/cocommerce` until live product DNS subdomain is deployed |
| `CogniFlow AI™` | `ai.covisioninfotech.com`, `docs.covisioninfotech.com/cogniflow` | `SaaSProductsSection.tsx:57, 75-76` | `OBSOLETE` (URLs) / `NEEDS_OWNER_CONFIRMATION` (Metrics `88%`, `99.8%`) | Route internally to `/saas/cogniflow-ai` |
| `CoEdge Fabric™` | `edge.covisioninfotech.com`, `docs.covisioninfotech.com/coedge` | `SaaSProductsSection.tsx:82, 100-101` | `OBSOLETE` (URLs) / `NEEDS_OWNER_CONFIRMATION` (Metrics `120+ PoPs`, `78%`) | Route internally to `/saas/coedge-fabric` |
| `CoVision Lattice Studio™` | `ui.covisioninfotech.com`, `docs.covisioninfotech.com/lattice` | `SaaSProductsSection.tsx:107, 125-126` | `OBSOLETE` (URLs) | Route internally to `/saas/covision-lattice-studio` |
| `DataPulse BI™` | `bi.covisioninfotech.com`, `docs.covisioninfotech.com/datapulse` | `SaaSProductsSection.tsx:132, 150-151` | `OBSOLETE` (URLs) / `NEEDS_OWNER_CONFIRMATION` (Metrics `50,000+ evt/s`, `+24.6%`) | Route internally to `/saas/datapulse-bi` |

---

## 4. Service Claims, Certifications & Performance Statistics

| Claim / Statistic | Source File | Status | Required Action |
| :--- | :--- | :--- | :--- |
| `99.99%` / `99.995%` Uptime, `10x Developer Velocity`, `100% Zero-Debt Delivery` | `HeroEditorialLight.tsx:229-289`, `TechStackMatrix.tsx:126` | `NEEDS_OWNER_CONFIRMATION` | Confirm whether metrics represent SLA targets or measured outcomes; clarify copy honestly |
| `SOC-2 Type II Certified`, `ISO/IEC 27001 Certified`, `HIPAA Compliant`, `PCI-DSS Level 1 Ready` | `TechStackMatrix.tsx:464-468`, `llms.txt:38-40`, `index.html:211` | `NEEDS_OWNER_CONFIRMATION` | Critical legal/compliance verification: distinguish "Aligned/Ready architecture" vs formal third-party certification |
| AWS Advanced Tier / Microsoft Azure Solutions / GCP Premier / NVIDIA Inception Badges | `TechStackMatrix.tsx:54-71` | `NEEDS_OWNER_CONFIRMATION` | Confirm official active hyperscaler partner tiers before displaying partner badges |
| JSON-LD `AggregateRating` (`4.9/4.8`, `84`–`145` ratings) & `Offer price: "0"` | `index.html:94-185` | `OBSOLETE` | Remove unverified `AggregateRating` from JSON-LD immediately in target SSR app (violates Google visibility guidelines) |
| `50+ Enterprise Systems`, `4.8 PB monthly streamed`, `85,000+ sensors`, `15,000+ tx/sec` | `ServicesSection.tsx:35`, `IndustryFootprintSection.tsx:39, 81, 96` | `NEEDS_OWNER_CONFIRMATION` | Verify client/production volume metrics or reframe as capability benchmarks |

---

## 5. Clients, Case Studies & Testimonials

| Entry | Source File | Status | Action Required |
| :--- | :--- | :--- | :--- |
| Client list: `Puma`, `Fila`, `Silver Maharaja`, `Mango`, `Bertelsmann`, `Estée Lauder`, `Rugs USA`, `HMD` | `requirement/IT services.txt:217-228`, `mockData.ts`, `HeroEditorialLight.tsx`, `PillarClientsSection.tsx` | `NEEDS_OWNER_CONFIRMATION` | Listed in internal requirements doc, **except** `Bloomberg`, `Novartis`, `NovaPay Global`, `Aura Health AI` which appear added without requirement doc backing — confirm NDA/public logo usage rights for every logo |
| Case Studies (`NovaPay Global $1.2B/day`, `Puma Retail Suite`, `Aura Health AI HIPAA`) | `mockData.ts:494-549` | `NEEDS_OWNER_CONFIRMATION` | Confirm factual accuracy and client permission to publish; ensure per-study topology diagrams are authentic |
| Testimonials (`Marcus Vance - FinGlobal`, `Dr. Elena Rostova - Synapse AI`, `Siddharth Mehta - LogiCore`) | `mockData.ts:551-579` | `NEEDS_OWNER_CONFIRMATION` | Confirm whether these are placeholder names/avatars or real verifiable executive endorsements before publishing |

---

## 6. Authors & Publishing Taxonomy (Decision 3)

| Item | Target Value | Status | Governance Policy |
| :--- | :--- | :--- | :--- |
| Default Publishing Author | `CoVision Editorial Team` (Organization author profile at `/authors/covision-editorial-team`) | `VERIFIED` (Proposed provisional author per Decision 3; confirm naming with company) | **Do NOT invent fictional human author personas.** Add real individual authors only when confirmed by CoVision HR/editorial leads. |
| Default Localization | English (`en`) | `VERIFIED` | Approved launch language; schema designed for extensible multi-locale expansion later |
