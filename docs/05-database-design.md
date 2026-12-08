# 05 — Database Design & Ownership Model

**Status:** Phase 1 Design (Pending Approval)  
**Database Engine:** PostgreSQL 17 Alpine  
**Application ORM:** Drizzle ORM (`drizzle-orm@^0.45.4` + `pg` + `drizzle-kit`)

---

## 1. Strict Data Ownership Isolation

Two independent applications (**CMS** and **TanStack Start App**) must **never** read/write each other's internal tables directly.

- **PostgreSQL Instance:** Single PostgreSQL 17 server in staging and single instance in production.
- **Logical Database Separation:**
  - `covision_cms` (Owner: `cms_role`) — Managed **exclusively** by the Headless CMS ORM/migrations.
  - `covision_app` (Owner: `app_role`) — Managed **exclusively** by TanStack Start + Drizzle Kit migrations (`drizzle/`).
- **Network Access:** PostgreSQL listens **only** on the internal Docker network (`5432`), never bound to `0.0.0.0:5432` on the host in production.

---

## 2. `covision_app` Schema (Drizzle ORM — Application-Owned Data)

```mermaid
erDiagram
    leads ||--o{ lead_status_history : "tracks"
    leads ||--o{ notification_logs : "dispatches"
    admin_users ||--o{ admin_sessions : "owns"
    admin_users ||--o{ audit_logs : "performs"
    admin_users ||--o{ lead_status_history : "updates"

    leads {
        uuid id PK
        text reference_code UK "e.g. CV-2026-00042"
        text full_name
        text work_email
        text phone_number
        text company_name
        text inquiry_practice
        text budget_range
        text target_timeline
        text project_scope
        text estimated_budget
        boolean nda_required
        text source_type "contact_form | quick_banner | saas_demo"
        text source_page
        text status "new | qualified | nda_sent | proposal | won | archived | spam"
        text ip_hash "SHA-256 salted IP hash"
        text user_agent
        boolean is_duplicate
        timestamp created_at
        timestamp updated_at
    }

    lead_status_history {
        uuid id PK
        uuid lead_id FK
        text previous_status
        text new_status
        text internal_note
        uuid changed_by FK
        timestamp created_at
    }

    newsletter_subscriptions {
        uuid id PK
        text email UK
        text source_section
        text status "subscribed | unsubscribed | bounced"
        text unsubscribe_token UK
        text ip_hash
        timestamp consented_at
        timestamp created_at
    }

    notification_logs {
        uuid id PK
        uuid lead_id FK
        text channel "resend_email | webhook"
        text recipient
        text provider_message_id
        text delivery_status "queued | sent | failed"
        text error_message
        timestamp created_at
    }

    admin_users {
        uuid id PK
        text email UK
        text name
        text password_hash "Argon2id"
        text role "super_admin | ops_manager | lead_reviewer"
        boolean is_active
        timestamp last_login_at
        timestamp created_at
    }

    admin_sessions {
        uuid id PK
        uuid user_id FK
        text token_hash UK
        text ip_hash
        text user_agent
        timestamp expires_at
        timestamp created_at
    }

    audit_logs {
        uuid id PK
        uuid actor_id FK
        text actor_email
        text action "lead.status_updated | lead.exported | auth.login | cms.revalidated"
        text resource_type
        text resource_id
        jsonb metadata
        text ip_hash
        timestamp created_at
    }

    rate_limit_buckets {
        text key PK "route:ip_hash"
        integer hit_count
        timestamp window_reset_at
    }
```

### Key Indexes & Integrity Rules
- `leads(work_email, created_at)` index for fast 24h duplicate-inquiry detection without blocking legitimate repeat briefs.
- `leads(status, created_at DESC)` composite index for Ops Admin dashboard filtering.
- `leads(reference_code)` unique human-readable tracking ID generated server-side upon DB commit (replaces client `Math.random()` ID).
- `ip_hash`: Salted SHA-256 hash (`SERVER_LOG_SALT`) rather than raw IP retention where possible, supporting rate limiting and abuse triage while respecting GDPR minimization.

---

## 3. `covision_cms` Schema (CMS-Owned Data Boundary)

- All editorial collections, global singletons (`site_settings`, `navigation`, `footer`, `seo_defaults`), dynamic page blocks, media library metadata, authors, categories, tags, redirects, and version history tables reside exclusively inside `covision_cms`.
- Cross-references between `covision_app` and `covision_cms` (if any, such as `leads.source_page` or CMS slug) store **immutable string identifiers/slugs**, never cross-database SQL foreign keys.

---

## 4. Migration Workflow
- Development: Edit `src/server/db/schema/*.ts` -> run `npx drizzle-kit generate` -> review generated `.sql` migration file -> commit SQL to Git.
- Staging & Production: Execute `npx drizzle-kit migrate` inside a dedicated release step / init container **before** rolling the new `web` container live. Never use `drizzle-kit push` in staging or production.
