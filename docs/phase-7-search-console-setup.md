# Phase 7 — Search Console & Bing Webmaster Setup Guide

> **Current Verification Status:** **NOT VERIFIED** — Domain ownership has **NOT** been verified with Google Search Console or Bing Webmaster Tools in this staging phase. GoDaddy DNS has **NOT** been modified.

---

## 1. Strict DNS & Production Boundary Notice

- GoDaddy DNS for `covisioninfotech.com` was **intentionally untouched** during Phase 7 engineering work.
- Do **not** claim ownership verification until one of the verification records below is added with explicit engineering/management approval and confirmed inside Google Search Console / Bing Webmaster Tools.

---

## 2. Google Search Console (GSC) Readiness & Verification Options

### Option A — Domain Property via DNS TXT Record (Recommended for Full Domain Coverage)
Once you click **Add Property -> Domain (`covisioninfotech.com`)** in Google Search Console, Google issues a unique verification TXT value:

| Record Type | Host / Name | Value (Issued by GSC UI) | TTL | Action Status |
| :--- | :--- | :--- | :--- | :--- |
| `TXT` | `@` | `google-site-verification=<PASTE_EXACT_GSC_TOKEN_HERE>` | `3600` (or `600`) | **Awaiting Explicit Approval** |

> [!IMPORTANT]
> Wait for explicit stakeholder approval before logging into GoDaddy DNS to add this `TXT` record. Do **not** alter existing `A`, `CNAME`, `MX` (Zoho Mail), or SPF/DKIM records.

### Option B — URL-Prefix Property via Built-In HTML Meta Verification Tag (Zero DNS Changes)
`apps/web/src/routes/__root.tsx` already supports automatic rendering of `<meta name="google-site-verification" content="..." />` whenever `VITE_GSC_VERIFICATION` is configured:
1. Obtain the HTML tag `content` token from GSC (`https://covisioninfotech.com`).
2. Set `VITE_GSC_VERIFICATION=<exact_token>` at build time / runtime environment configuration and redeploy.
3. Click **Verify** in Google Search Console.

---

## 3. Bing Webmaster Tools & IndexNow Setup

1. Open Bing Webmaster Tools -> **Add Site (`https://covisioninfotech.com`)** (or import once GSC is verified).
2. Download / generate either:
   - Bing CNAME/TXT verification record (requires explicit GoDaddy DNS approval), OR
   - `INDEXNOW_KEY` token: generate a 32-character hex/alphanumeric key and configure:
     - `INDEXNOW_KEY=<your-32-char-key>`
     - `INDEXNOW_ENABLED=true`
     - `PUBLIC_WEB_URL=https://covisioninfotech.com`
3. CoVision Infotech automatically serves the verification key file at:
   - `https://covisioninfotech.com/<INDEXNOW_KEY>.txt` (implemented via `apps/web/src/routes/{$token}[.]txt.ts`).
   - Whenever Payload CMS publishes/unpublishes approved content through `/api/webhooks/cms-revalidate`, the server automatically submits the canonical public URLs to `https://api.indexnow.org/indexnow` (`apps/web/src/server/seo/indexnow.ts`).

---

## 4. Post-Verification Sitemap Submission Checklist

Only after production launch (`covisioninfotech.com` live + property verified):
1. Open Google Search Console -> **Indexing -> Sitemaps**.
2. Submit exact URL: `https://covisioninfotech.com/sitemap.xml`.
3. Open Bing Webmaster Tools -> **Sitemaps** -> Submit `https://covisioninfotech.com/sitemap.xml`.
4. Confirm status reports `Success` and `Discovered URLs > 0` without redirect errors or blocked-by-robots warnings.
5. Spot-check canonical indexing via **URL Inspection** for:
   - `https://covisioninfotech.com/`
   - `https://covisioninfotech.com/services/software-engineering`
   - `https://covisioninfotech.com/saas/multi-tenant-crm`
   - `https://covisioninfotech.com/blog/living-technology-tanstack-start-poc`

---

## 5. Ongoing Crawl & Indexing Monitoring Plan

1. **Weekly Index Coverage Audit:** Review `Pages` report in GSC (`Indexed` vs `Excluded by 'noindex'`, `Redirect`, `Not found (404)`, `Crawled - currently not indexed`).
2. **Core Web Vitals Field Report:** Compare GSC CrUX **Core Web Vitals (Mobile & Desktop)** against CoVision's first-party RUM web vitals inside `/admin` -> **Search & Analytics**.
3. **Zero Fabricated Reporting Rule:** `/admin` -> **Search & Analytics** deliberately displays **Not Connected — Pending domain TXT verification and Search Console API credentials** until GSC Service Account / OAuth read-only credentials are explicitly configured.
