# Phase 3 API Boundaries, Auth & Observability (`covision_web`)

**Runtime Framework:** TanStack Start + Nitro (`node-server` preset, Node `v24.23.0`)  
**HTTP Layer Location:** `poc/web/src/routes/api/` & `poc/web/src/server/`

---

## 1. Clean Server Architecture Boundaries

| Domain | Server Module Directory | Responsibility |
|---|---|---|
| **CMS Read & Redirects** | [cms-client.ts](file:///d:/office/days/covision_website/poc/web/src/server/cms-client.ts), [content-api.ts](file:///d:/office/days/covision_website/poc/web/src/server/cms/content-api.ts) | Public CMS fetchers wrapped with `BoundedTtlLruCache`, timeout `AbortController`, and redirect lookup (`isSafeHttpOrRelativeUrl`). |
| **PostgreSQL Core** | [db.ts](file:///d:/office/days/covision_website/poc/web/src/server/db.ts), [server/db/*](file:///d:/office/days/covision_website/poc/web/src/server/db/schema.ts) | Pool lifecycle, Drizzle migrations, rate limiting, idempotency, hashed IP/token crypto, audit events, Postgres preview session/JTI store. |
| **Leads & Workflow** | [leads/service.ts](file:///d:/office/days/covision_website/poc/web/src/server/leads/service.ts) | Zod validation, transactional lead + history + outbox + audit writes, paginated/filtered admin queries, workflow transitions. |
| **Newsletter** | [newsletter/service.ts](file:///d:/office/days/covision_website/poc/web/src/server/newsletter/service.ts) | Double opt-in hashed tokens (`pending_verification -> active -> unsubscribed`) with outbox notification queueing. |
| **Outbox & Mail** | [mailer.ts](file:///d:/office/days/covision_website/poc/web/src/server/notifications/mailer.ts), [outbox-worker.ts](file:///d:/office/days/covision_website/poc/web/src/server/notifications/outbox-worker.ts) | Pluggable `MailTransport` (`LoggingMailTransport`, `WebhookHttpMailTransport`), `SKIP LOCKED` batch processing, exponential backoff, dead-letter handling. |
| **Admin Auth & RBAC** | [auth-service.ts](file:///d:/office/days/covision_website/poc/web/src/server/admin/auth-service.ts), [api-helpers.ts](file:///d:/office/days/covision_website/poc/web/src/server/http/api-helpers.ts) | `scrypt` authentication, hashed session cookies (`covision_admin_sid`), role checks (`401`/`403`), unified JSON error envelopes. |
| **Observability & Shutdown** | [correlation.ts](file:///d:/office/days/covision_website/poc/web/src/server/observability/correlation.ts), [logger.ts](file:///d:/office/days/covision_website/poc/web/src/server/observability/logger.ts), [shutdown.ts](file:///d:/office/days/covision_website/poc/web/src/server/observability/shutdown.ts) | Sanitized `X-Correlation-Id` propagation, structured JSON logs with secret redaction, graceful `SIGTERM`/`SIGINT` pool teardown. |

---

## 2. API Endpoint Contracts & Access Policies

| Endpoint | Methods | Authentication & Authorization | Key Safeguards |
|---|---|---|---|
| `/api/health` | `GET` | Public | Reports `covision_app` DB health, CMS `/healthz` dependency, bounded cache metrics, `X-Correlation-Id`. |
| `/api/ready` | `GET` | Public | Verifies schema migration completeness (`>= 10` public tables in `covision_app`), CMS + Storage readiness, shutdown state (`503` when shutting down). |
| `/api/leads` | `POST` (`GET -> 405`) | Public | Zod schema + `consentAccepted: true`, IP rate limit (`429`), `Idempotency-Key` (`201` new / `200` replay / `409` conflict), salted `ip_hash`. |
| `/api/newsletter` | `POST` | Public | Zod validation, IP rate limit (`429`), `202` response omitting verification/unsubscribe tokens cleanly. |
| `/api/newsletter/confirm` | `POST` | Public (opaque token) | Verifies SHA-256 token hash; clears confirmation token once confirmed (`404` invalid/reused). |
| `/api/newsletter/unsubscribe` | `POST` | Public (opaque token) | Marks `unsubscribed` + logs audit trail cleanly. |
| `/api/redirects` | `GET` | Public | Queries cached active CMS `redirects` safely (`isSafeHttpOrRelativeUrl`), returning `{ matched, redirect }`. |
| `/api/webhooks/cms-revalidate` | `POST` | HMAC-SHA256 + 5m timestamp | Constant-time signature verification; invalidates both article & modular content caches; records `audit_logs`. |
| `/api/preview/exchange`, `merge`, `exit` | `POST` | Signed 60s grant / `HttpOnly` preview cookie | One-time `jti` consumption in `covision_app`, origin checks, referrer suppression. |
| `/api/admin/auth/login`, `logout`, `me` | `POST`, `GET` | Rate-limited login / `covision_admin_sid` cookie | `scrypt` verification, `HttpOnly; SameSite=Strict` cookie, session revocation (`401` post-logout). |
| `/api/admin/leads` | `GET`, `PATCH` | `GET`: `super_admin\|admin\|sales_manager\|viewer`<br>`PATCH`: `super_admin\|admin\|sales_manager` | `viewer` mutations blocked with `403 FORBIDDEN`; strips `ipHash`/`userAgentHash` from GET responses. |
| `/api/admin/outbox` | `GET`, `POST` | `super_admin\|admin` only | `viewer` / `sales_manager` blocked (`403`); dispatches due outbox batch with correlation tracking. |

All production secrets (`CMS_SERVICE_EMAIL`, `CMS_SERVICE_PASSWORD`, `CMS_WEBHOOK_SECRET`, `CMS_PREVIEW_SECRET`, `PAYLOAD_SECRET`, `APP_DATABASE_URL`, admin tokens) remain strictly server-side; zero secrets appear inside `.output/public/assets/*.js`.
