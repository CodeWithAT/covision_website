# Phase 6 — Enterprise Admin Operations Architecture

**Branch:** `staging`<br>
**Application Route:** `/admin` ([apps/web/src/routes/admin.tsx](file:///d:/office/days/covision_website/apps/web/src/routes/admin.tsx))<br>
**CMS Boundary:** Separate Payload CMS Studio (default `PUBLIC_CMS_URL/admin`, e.g., `http://localhost:8081/admin`)

---

## 1. Architectural Separation: Operations CRM vs Payload CMS

Phase 6 introduces a dedicated CoVision Operations & CRM console at `/admin` inside the existing TanStack Start + PostgreSQL + Drizzle ORM stack (`apps/web`), intentionally separated from Payload CMS content editing (`apps/cms`):

| Boundary | Operations Console (`/admin`) | Payload CMS (`apps/cms`) |
| --- | --- | --- |
| **Primary Purpose** | Lead CRM workflows, Newsletter compliance & CSV export, Notification outbox monitoring & retry, Audit log inspection, Team RBAC | Website pages, Services, SaaS products, Case studies, Blog articles, Videos, FAQs, Navigation, Footer, Media assets |
| **Database** | `covision_app` PostgreSQL (11 Drizzle-managed tables) | `covision_cms` PostgreSQL (Payload collections & globals) |
| **Identity System** | `admin_users` + `admin_sessions` (`covision_admin_sid` cookie, `scrypt` password hashes) | Payload `users` collection (`admin`, `editor`, `service` roles, Payload auth cookies / API keys) |
| **Shared SSO?** | **No.** Authentication systems are intentionally distinct; administrators sign in separately to Payload CMS. | **No.** Verified in [apps/cms/src/collections/Users.ts](file:///d:/office/days/covision_website/apps/cms/src/collections/Users.ts). |
| **Navigation Link** | Secure header & sidebar `Payload CMS Admin` link (`target="_blank" rel="noopener noreferrer"`) resolved server-side via `resolvePayloadCmsAdminUrl()` | Links back to public web / preview endpoints via preview token exchange |

Public marketing chrome (`CoVisionNavbar`, `CoVisionFooter`, `RecentlyViewedWidget`, `CookieConsentBanner`, `MobileQuickContactBar`, and telemetry/Lenis hooks) is suppressed on `/admin` via `hidePublicChrome` in [apps/web/src/routes/__root.tsx](file:///d:/office/days/covision_website/apps/web/src/routes/__root.tsx).

---

## 2. Database Schema & Migrations

Migration [0001_phase6_crm_operations.sql](file:///d:/office/days/covision_website/apps/web/drizzle/0001_phase6_crm_operations.sql) extends the baseline schema ([0000_initial_covision_app_schema.sql](file:///d:/office/days/covision_website/apps/web/drizzle/0000_initial_covision_app_schema.sql)) with full reversible rollback support in [0001_phase6_crm_operations.down.sql](file:///d:/office/days/covision_website/apps/web/drizzle/down/0001_phase6_crm_operations.down.sql):

1. **`admin_users`**: expanded role check constraint to include `marketing_admin` alongside `super_admin`, `admin`, `sales_manager`, `editor`, and `viewer`.
2. **`leads`**:
   - Added `follow_up_at` (`timestamp with time zone`) with B-tree index `leads_follow_up_idx`.
   - Added B-tree index `leads_assigned_idx` on `assigned_admin_id`.
   - Expanded `leads_status_chk` and `lead_status_history_new_status_chk` to support `new`, `contacted`, `qualified`, `proposal_sent`, `converted`, `lost` plus backward-compatible `reviewing`, `won`, `archived`, `spam`.
3. **`lead_notes`**: added dedicated timestamped internal notes table referencing `leads(id)` (`ON DELETE CASCADE`) and `admin_users(id)` (`ON DELETE SET NULL`), indexed via `lead_notes_lead_created_idx`.

Total schema footprint: **11 PostgreSQL tables** (`admin_users`, `admin_sessions`, `leads`, `lead_status_history`, `lead_notes`, `newsletter_subscriptions`, `notification_outbox`, `notification_logs`, `audit_logs`, `idempotency_records`, `rate_limit_buckets`).

---

## 3. Backend Modules & API Endpoints

### Server Domain Services (`apps/web/src/server/admin/`)

- [permissions.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/permissions.ts): Fine-grained permission matrix (`ADMIN_PERMISSIONS`) mapping roles to explicit capabilities.
- [http-guard.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/http-guard.ts): `requireAdminPermission()`, `validateAdminCsrf()`, `parseAdminJsonBody()`, `adminJsonOk()`, `adminJsonError()` applying `Cache-Control: no-store, private, max-age=0` and `X-Content-Type-Options: nosniff`.
- [dashboard-service.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/dashboard-service.ts): Real-time PostgreSQL aggregations for KPI cards, follow-up backlog, conversion summary, outbox/delivery counts, newsletter counts, and permission-scoped `recentEnquiries`.
- [leads-crm-service.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/leads-crm-service.ts): Searchable, filterable, sortable, paginated Lead listing; Lead detail hydration; transactional workflow updates with mandatory `lead_status_history`; internal notes persistence.
- [newsletter-admin-service.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/newsletter-admin-service.ts): Subscriber search/filter/pagination, detail view with outbox status, double opt-in safe status updates (`unsubscribe` / `mark_bounced`), formula-safe CSV export.
- [notifications-admin-service.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/notifications-admin-service.ts): Outbox & attempt inspection distinguishing `verified_delivered` vs `simulated_only`, credential-safe runtime reporting, locked duplicate-safe manual retries.
- [audit-service.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/audit-service.ts): Read-only audit ledger query with recursive secret/PII redaction (`sanitizeAuditMetadata`).
- [user-service.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/user-service.ts): Safe assignee listing and Super Admin account provisioning/updating with self-lockout prevention and instant session revocation.

### REST Routes (`apps/web/src/routes/api/admin/`)

| Endpoint | Methods | Required Permission | Purpose |
| --- | --- | --- | --- |
| `/api/admin/auth/login` | `POST` | Public + CSRF + Rate Limit | Authenticates email/password, issues `HttpOnly; SameSite=Strict` cookie |
| `/api/admin/auth/me` | `GET` | `dashboard:view` | Validates active session, returns role permissions & `cmsAdminUrl` |
| `/api/admin/auth/logout` | `POST` | Session + CSRF | Revokes DB session and expires cookie |
| `/api/admin/overview` | `GET` | `dashboard:view` | Real PostgreSQL KPIs, optional `from`/`to` scope, conditional `recentEnquiries` |
| `/api/admin/leads` | `GET`, `PATCH` | `leads:read`, `leads:write` | Filtered/paginated lead listing + workflow update |
| `/api/admin/leads/$id` | `GET`, `PATCH` | `leads:read`, `leads:write` | Full lead detail, history, notes, notifications & workflow mutation |
| `/api/admin/leads/$id/notes` | `POST` | `leads:write` | Appends internal team note to `lead_notes` |
| `/api/admin/newsletter` | `GET` | `newsletter:read` | Paginated subscriber listing and status aggregates |
| `/api/admin/newsletter/$id` | `GET`, `PATCH` | `newsletter:read`, `newsletter:write` | Subscriber detail view and unsubscribe/bounced compliance action |
| `/api/admin/newsletter/export` | `GET` | `newsletter:export` | Streams audited RFC 4180 formula-sanitized CSV download |
| `/api/admin/notifications` | `GET` | `notifications:read` | Paginated outbox items + attempt logs + transport runtime state |
| `/api/admin/notifications/retry` | `POST` | `notifications:retry` | Locked duplicate-safe retry of eligible `failed` / `dead_letter` job |
| `/api/admin/outbox` | `GET`, `POST` | `notifications:read`, `notifications:retry` | Outbox counts and manual worker queue flush |
| `/api/admin/audit-logs` | `GET` (`405` on write) | `audit:read` | Immutable audit trail listing |
| `/api/admin/users` | `GET`, `POST`, `PATCH` | `users:read`, `users:manage` | Team directory and Super Admin user/role management |

---

## 4. UI Architecture & CoVision Design System

Built inside `apps/web/src/components/admin/` using shared reusable primitives ([AdminUiPrimitives.tsx](file:///d:/office/days/covision_website/apps/web/src/components/admin/AdminUiPrimitives.tsx)):

- **Zero duplicate components:** `AdminKpiCard`, `AdminFilterToolbar`, `AdminDataTable`, `AdminPaginationBar`, `AdminDetailDialog`, `AdminStatusBadge`, and `AdminFeedbackBanner` power every dashboard tab uniformly.
- **Theme Fidelity:** Defaults to CoVision Light Mode (`#FFFFFF` / `#F8FAFC` / `#0A1628` / `#0052cb`) and transitions cleanly via `ThemeToggleButton` to CoVision Dark Navy-Teal (`#0B132B` / `#1C2541` / `#3A506B` / `#7CD5C7`), keeping client bundles strictly free of server-only `pg`/`node:*` dependencies via [admin-constants.ts](file:///d:/office/days/covision_website/apps/web/src/lib/admin-constants.ts).
- **Empty, Loading, Error & Success States:** Every panel renders skeleton placeholders during queries, helpful empty states with reset actions, actionable error retry banners, and keyboard-accessible drawers (`role="dialog"`, `aria-modal="true"`, `Escape` close + focus return).
- **SEO & Indexing Protection:** [vite.config.ts](file:///d:/office/days/covision_website/apps/web/vite.config.ts) injects `X-Robots-Tag: noindex, nofollow, noarchive` and `Cache-Control: no-store` on `/admin/**`, reinforced by route `<meta name="robots" ...>` headers.
