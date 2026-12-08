# Phase 3 Media Storage Abstraction & Slim Standalone CMS Container

**Storage Driver Model:** Provider-independent S3-compatible interface (`minio-poc | s3 | r2-s3`)  
**CMS Build Output:** Next.js `output: 'standalone'` (`node server.js`)

---

## 1. Provider-Independent Storage Abstraction

Implemented in [adapter.ts](file:///d:/office/days/covision_website/poc/cms/src/lib/storage/adapter.ts) and consumed cleanly by [payload.config.ts](file:///d:/office/days/covision_website/poc/cms/src/payload.config.ts) and [healthz/route.ts](file:///d:/office/days/covision_website/poc/cms/src/app/healthz/route.ts):

- **Environment Resolution (`resolveMediaStorageConfig()`):** Reads vendor-neutral `STORAGE_PROVIDER`, `STORAGE_ENDPOINT`, `STORAGE_BUCKET`, `STORAGE_REGION`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY`, `STORAGE_FORCE_PATH_STYLE`, and `STORAGE_PUBLIC_BASE_URL` with backwards-compatible fallback to local `MINIO_*` settings. Zero cloud vendor keys or proprietary SDKs are hardcoded.
- **Key Sanitization (`sanitizeStorageKey()`):** Strips null bytes, normalizes path separators, and blocks `.` / `..` directory traversal segments.
- **CDN / Public URL Builder (`buildPublicMediaUrl()`):** Generates configurable public asset URLs when `STORAGE_PUBLIC_BASE_URL` / `MINIO_PUBLIC_URL` is configured, or falls back to CMS proxy paths (`/api/media/file/<key>`).
- **Lifecycle & Health Checks (`S3CompatibleStorageAdapter`):** Provides `ensureBucketReady()`, `checkHealth()` (`HeadBucketCommand` latency & status), `putObject()`, `headObject()`, and `deleteObject()`.
- **Upload Security ([Media.ts](file:///d:/office/days/covision_website/poc/cms/src/collections/Media.ts), [upload-security.ts](file:///d:/office/days/covision_website/poc/cms/src/lib/upload-security.ts)):** Binary magic-byte inspection (`PNG`, `JPEG`, `WebP`), strict SVG/HTML/XML rejection, extension-to-signature verification, `5 MiB` upload cap (`413`), Caddy `@mediaUpload` `6MB` limit, Sharp `8192x8192` / `67M` pixel safety caps, and `thumbnail` (`400x250`), `card` (`800x500`), `og` (`1200x630`) resizing.
- **CMS `/favicon.ico` ([favicon.ico/route.ts](file:///d:/office/days/covision_website/poc/cms/src/app/favicon.ico/route.ts)):** Serves cached SVG favicon (`HTTP 200`), eliminating admin browser console `404` requests.

---

## 2. Slim Standalone CMS Optimization (`1.79 GB -> 419 MB`)

Updated [next.config.mjs](file:///d:/office/days/covision_website/poc/cms/next.config.mjs) (`output: 'standalone'`, `serverExternalPackages: ['sharp', 'pg']`) and [poc/cms/Dockerfile](file:///d:/office/days/covision_website/poc/cms/Dockerfile) to trace and copy `.next/standalone`, `.next/static`, and `src/migrations` instead of the full build `node_modules` tree (also binding `ENV HOSTNAME=0.0.0.0`, `PORT=3001`):

| Metric | Pre-Optimization (Phase 2/3C) | Post-Standalone (Phase 3E) | Delta |
|---|---|---|---|
| `covision_website-cms:latest` image size | `1.79 GB` | **`419 MB`** | **`-76.6%` (`-1.37 GB`)** |
| `covision_website-web:latest` image size | `334 MB` | **`334 MB`** | Stable |
| Standalone CMS startup + `/healthz` | `healthy` | `healthy` (`standalone: true`, `database.ok: true`, `storage.ok: true`, `latencyMs: 4`) | Verified |
| Native `sharp` image resize inside standalone | Working | Verified (`phase3e-sharp-*.png` -> `*-400x250.png` uploaded to MinIO) | Verified |
| Container restart persistence (`restart cms`) | Working | Verified (media metadata + S3 binary `HTTP 200` after restart) | Verified |
