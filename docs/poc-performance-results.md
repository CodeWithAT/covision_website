# Phase 2 & 2.1 POC Performance & Resource Measurement Report

**Branch:** `feat/tanstack-start-poc`  
**Host Environment:** Windows 10 + Docker Desktop `4.69.0` (`Engine 29.4.0` WSL2 Linux VM, `3.679 GiB` container memory limit ceiling observed in `docker stats`)  

> [!IMPORTANT]
> **Real-World Caveat:** All timings and memory measurements below were captured on a **single local developer workstation over `127.0.0.1` loopback HTTP** with `4` CMS articles and zero background internet traffic. **Production performance remains UNKNOWN** until multi-user load testing runs on target staging infrastructure over TLS/WAN with the full migrated media & D3/GSAP component tree.

---

## 1. Cold-Start vs Warm SSR Latency Breakdown

| Measurement Type | Scope & Condition | Observed Results (`127.0.0.1` Loopback) | Notes / Interpretation |
| :--- | :--- | :--- | :--- |
| **Container Cold Boot Startup** | `cms` Next.js 16 server readiness + Postgres initial migration (`Migrated: 20261202_101520_initial_schema`) | Ready in `198–449ms` (`Next.js`), initial schema migration `311ms` | Excludes Docker image build time (`~10s` `web`, `~70s` `cms`). |
| **Cold SSR / Cache `MISS` Latency** | First HTTP request after `covision_poc_web` restart or cold boot (`Cache: MISS`, uncached REST fetch `web -> cms -> postgres`) | `GET /`: **`69.33 ms`–`72.30 ms`** (prior pass); **`22.30 ms`** (post-rebuild first sample) | Verified `MISS` on first post-restart request -> `HIT` on second request (`blog.$slug`). |
| **Warm SSR / Cache `HIT` Latency** | 5 sequential cached requests through Caddy proxy (`:8080` -> `web:3000`) after final Phase 2.1 build | `GET /`: **`[7.42, 7.73, 6.06, 6.35, 8.42] ms`** (`avg 7.20 ms`); `GET /blog/living-technology-tanstack-start-poc`: **`[9.07, 5.83, 7.08, 6.40, 5.86] ms`** (`avg 6.85 ms`) | Reflects in-memory `Map` cache + Node 24 React SSR streaming without network latency. |
| **CMS Admin SSR Shell** | `GET http://127.0.0.1:8081/admin` | `HTTP 200`, `45,423` bytes | Dynamic authenticated Next.js admin route. |

---

## 2. Local Container Resource Usage (`docker stats --no-stream`)

| Container | Cold Idle (Post-Restart) | Active Post-API Suite | Post-Playwright E2E + Admin + Benchmark (Peak Observed) |
| :--- | :---: | :---: | :---: |
| `covision_poc_postgres` | `26.88 MiB` (`0.08%` CPU, `7` PIDs) | `50.55 MiB` (`0.04%` CPU, `7` PIDs) | `35.68 MiB` (`0.03%` CPU, `10` PIDs) |
| `covision_poc_minio` | `68.40 MiB` (`0.00%` CPU, `17` PIDs) | `80.38 MiB` (`0.05%` CPU, `19` PIDs) | `92.52 MiB` (`0.00%` CPU, `17` PIDs) |
| `covision_poc_cms` | `114.0 MiB` (`0.04%` CPU, `23` PIDs) | `156.8 MiB` (`0.30%` CPU, `23` PIDs) | `244.1 MiB` (`12.15%` CPU, `23` PIDs) |
| `covision_poc_web` | `40.13 MiB` (`0.03%` CPU, `11` PIDs) | `48.16 MiB` (`0.00%` CPU, `11` PIDs) | `53.14 MiB` (`0.00%` CPU, `11` PIDs) |
| `covision_poc_caddy` | `18.21 MiB` (`0.00%` CPU, `17` PIDs) | `20.21 MiB` (`0.00%` CPU, `17` PIDs) | `23.24 MiB` (`0.00%` CPU, `17` PIDs) |
| **5-Container Stack Total** | **`267.62 MiB`** | **`356.10 MiB`** | **`448.68 MiB`** |

---

## 3. Built Artifact & Docker Image Sizes

### 3.1 Final Client Bundle (`poc/web/.output/public/assets/` — Post Phase 2.1 CSS & Favicon Fix)

| Built Client Asset | Raw Size | Gzipped Size | Purpose |
| :--- | :---: | :---: | :--- |
| `index-*.js` | `349.42 kB` | `113.47 kB` | Core React 19 + TanStack Router hydration runtime |
| `index-*.css` (now matched identically in SSR manifest) | `18.09 kB` | `4.28 kB` | Tailwind v4 compiled styles |
| `preview.articles._slug-*.js` | `5.61 kB` | `2.12 kB` | Live Preview (`useLivePreview`) route chunk (preview-only) |
| `routes-*.js` | `2.87 kB` | `1.13 kB` | Home insights route chunk |
| `blog._slug-*.js` | `2.13 kB` | `0.98 kB` | Blog detail route chunk |
| `LexicalRenderer-*.js` | `1.75 kB` | `0.75 kB` | Rich-text renderer chunk |

### 3.2 Docker Images (`docker image ls`)

- `covision_website-web`: **`333 MB`** (lean Nitro output)
- `covision_website-cms`: **`1.76 GB`** (untrimmed `node_modules`; **Phase 3 target:** enable Next.js `output: 'standalone'`)
- `postgres:17-alpine`: `424 MB` | `cgr.dev/chainguard/minio:latest`: `236 MB` | `caddy:2-alpine`: `92 MB`

---

## 4. Production Performance Unknowns & Phase 3–5 Benchmark Plan

**What local POC results do NOT prove:**
1. **Real Internet / CDN TTFB & TLS Overhead:** Loopback `6–9 ms` warm SSR excludes DNS resolution, TLS handshakes, CDN edge caching, and client geo-latency.
2. **Full Migrated Application Weight:** The current `349 kB` client bundle excludes existing CoVision SPA visual libraries (`d3`, `topojson-client`, `gsap`, `lenis`, `framer-motion`) and full landing-page media assets. Naive eager migration could regress Core Web Vitals (`LCP`, `INP`, `TBT`).
3. **Concurrent Traffic & Memory Spikes:** `docker stats` observed `covision_poc_cms` rise from `114 MiB` idle to `244.1 MiB` during single-browser testing; concurrent editorial image uploads (`sharp` resizing) and uncached bot crawls (`cache misses` on 50+ pages) have **not** been load-tested.
4. **In-Memory Map Cache Eviction & Multi-Instance Coherence:** The POC `Map` cache in `cms-client.ts` is unbounded without LRU/TTL eviction and single-process only (not shared across horizontal web replicas without Redis or single-node deployment).

**Required Phase 3–5 Validation:**
- Run `k6` or `autocannon` load tests (`50–200` concurrent requests) and Lighthouse CI (throttled Moto G Power mobile profile) once CoVision landing sections and dynamic routes are migrated into TanStack Start.
- Size initial staging VPS at **2 vCPU / 4 GiB RAM** and production at **4 vCPU / 8 GiB RAM** with external managed S3/R2/Bunny object storage + CDN.
