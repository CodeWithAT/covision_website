# 04 — Target System Architecture

**Status:** Phase 1 Target Architecture (Pending Approval)

---

## 1. High-Level Container & Network Topology

```mermaid
flowchart LR
    DNS["GoDaddy DNS\n(A / AAAA / CNAME\nNot Modified in Phase 0/1)"] --> Proxy["Caddy v2 Reverse Proxy\n:80 / :443 HTTP/3 TLS"]

    subgraph Docker["Docker Compose Network (Private Bridge)"]
        Proxy -->|"covisioninfotech.com\nwww redirect"| Web["TanStack Start SSR App\n(Node 22.22+ / Vite 8\nPort 3000)"]
        Proxy -->|"cms.covisioninfotech.com\n(Protected /admin & CMS API)"| CMS["Headless CMS Container\n(Payload 3 MIT or Strapi 5\nPort 3001)"]

        Web <-->|"Internal HTTP + Server Cache\nCMS_API_TOKEN (server-only)"| CMS
        CMS -->|"afterChange Webhook\nHMAC-SHA256 Signed"| Web

        Web <-->|"Drizzle ORM (app_role)"| PG[("PostgreSQL 17\n- DB: covision_app\n- DB: covision_cms")]
        CMS <-->|"Drizzle/Knex (cms_role)"| PG

        CMS -->|"Upload / Manage Assets"| Storage["Object Storage\n(S3-Compatible / R2 / Bunny Storage)"]
    end

    Web -->|"REST API (server-only\nRESEND_API_KEY)"| Resend["Resend Transactional Email"]
    Web -->|"Ping New/Updated URLs"| IndexNow["Bing IndexNow API"]
    Web -->|"Verify Tokens"| Turnstile["Cloudflare Turnstile\nAnti-Bot Verification"]
    Storage -->|"HTTPS Delivery & Transforms"| CDN["CDN Edge\n(Bunny Pull Zone / Cloud CDN)"]
```

---

## 2. Responsibility Boundaries (Strict Separation of Concerns)

| Layer | Component | Responsibilities | Forbidden Responsibilities |
| :--- | :--- | :--- | :--- |
| **Edge / TLS** | Caddy v2 | Automatic HTTPS certs, HTTP->HTTPS & `www`->apex `301` redirects, gzip/zstd compression, security headers (`HSTS`, `X-Frame-Options`, CSP baseline), upstream health checks | Executing application business logic or holding DB credentials |
| **Public Web & App Backend** | TanStack Start (`web`) | SSR HTML rendering, TanStack Router clean URLs, `loader` data orchestration, Server Functions / API routes (`/api/contact`, `/api/newsletter`, `/api/cms-revalidate`, `/api/health`, `/admin/*`), JSON-LD generation, dynamic `/sitemap.xml`, custom `/robots.txt`, Drizzle writes to `covision_app` | Modifying `covision_cms` tables directly; exposing server secrets in `VITE_*` variables |
| **Editorial CMS** | Payload CMS 3 (or Strapi 5) (`cms`) | Editorial authoring, Dynamic Page Builder blocks, Blog/Vlog/Resource creation, Draft/Publish, Content History, Live Preview, Media Library uploads, RBAC for marketing/editors, firing signed webhooks on publish/unpublish | Storing customer leads/PII inquiries, executing frontend UI layouts, accepting unauthenticated public writes |
| **Relational Data** | PostgreSQL 17 (`postgres`) | Separate logical databases (`covision_cms` vs `covision_app`), PITR/WAL or automated nightly `pg_dump`, non-superuser scoped roles (`cms_role`, `app_role`) | Storing raw large video/image blobs (`bytea`) |
| **Media & Video Delivery** | S3-compatible / Bunny Storage + CDN | Immutable media storage, dynamic image transforms (`width`, `format=webp|avif`), HLS/MP4 video streaming & captions | Exposing bucket write keys to the browser |

---

## 3. Caching & Webhook Revalidation Flow

1. **SSR Page Requests (`GET /blog/my-article`):**
   - TanStack Start loader fetches published CMS payload over internal Docker network (`http://cms:3001/api/...`) with short-lived in-memory / TanStack server response cache (`stale-while-revalidate` + `Cache-Tag` / `Map` LRU cache keyed by collection + slug).
2. **Publishing Event in CMS:**
   - Editor clicks **Publish** in CMS (`/admin`).
   - CMS `afterChange` hook fires authenticated webhook `POST http://web:3000/api/webhooks/cms-revalidate` signed with `HMAC-SHA256` (`CMS_WEBHOOK_SECRET`).
   - TanStack Start purges affected route keys immediately, regenerates sitemap entries on next request, and optionally pings **Bing IndexNow** for newly published/updated URLs.
3. **Draft Preview Request (`GET /api/preview` or `/blog/$slug?preview=true`):**
   - Requires valid HMAC-signed preview token or authenticated CMS session cookie; sets `Cache-Control: no-store` and `X-Robots-Tag: noindex, nofollow`, ensuring unpublished drafts never leak into search engines or public caches.
