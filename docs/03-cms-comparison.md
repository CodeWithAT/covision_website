# 03 — Headless CMS Comparison & Evaluation

**Status:** Verified against 2026 Official Documentation (Phase 1)

---

## 1. Candidates Evaluated

1. **Strapi 5 Community Edition** (MIT open-source core)
2. **Directus** (MSCL — Monospace Sustainable Core License, successor to BSL 1.1)
3. **Sanity** (MIT Studio UI + Proprietary SaaS Content Lake)
4. **Custom CMS** (Built in-house on TanStack Start + Drizzle)
5. **Payload CMS 3** (Alternative MIT open-source code-first headless CMS with native PostgreSQL/Drizzle)

---

## 2. Full Capability & Governance Decision Matrix

| Criterion | Strapi 5 Community | Directus (Self-Hosted) | Sanity | Custom CMS | Payload CMS 3 (Decoupled Container) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **License Type** | **MIT** (Core) `[Verified]` | **MSCL** (Core limits apply; OIG grant for `<$5M` rev & `<50` staff) `[Verified]` | **MIT** (Studio only) / **Proprietary SaaS** (Content Lake) `[Verified]` | CoVision Proprietary | **MIT** (Core CMS, unlimited seats/collections) `[Verified]` |
| **Commercial Restrictions** | None on Community; Growth (`$45/mo+`) / Enterprise paywalls advanced governance `[Verified]` | Hard limits on Core: **3 Admin seats, 25 collections, 5 flows** unless OIG eligible or `$499–$588+/mo` Team `[Verified]` | Usage quotas + per-seat Growth (`$15/seat/mo`) `[Verified]` | None | None on Core; Enterprise SSO/official Audit Logs plugin paid (custom hooks buildable in MIT) `[Verified]` |
| **Self-Hosting (Docker/Linux)** | **Full** (Node.js container) | **Full** (Node.js container) | **No** (Content Lake cannot be self-hosted) `[Verified]` | **Full** | **Full** (Standalone Node container) |
| **PostgreSQL Compatibility** | **Native** (via Knex) | **Native / First-Class SQL introspection** | **No** (No BYODB; Content Lake only) `[Verified]` | **Native** (Drizzle ORM) | **Native** (`@payloadcms/db-postgres` via **Drizzle ORM**) `[Verified]` |
| **Operating Cost (Self-Hosted)** | Infra only ($0 license) | $0 under Core limits/OIG; **$499–$588+/mo** if scaling past limits | Free quota tier, then **$15/seat/mo + overages** | Infra only (high dev maintenance cost) | Infra only ($0 license) |
| **Content Modeling & Dynamic Page Builder** | Visual Content-Type Builder + **Dynamic Zones** | Direct SQL schema + M2A flexible builder | GROQ schemas + array blocks | Manual Drizzle tables + custom UI | Git-versioned TS schemas + **Blocks** field |
| **Blog & Video Publishing** | Full (Rich text + relation + media/video URL models) | Full (WYSIWYG/Markdown + M2M relations) | Full (Portable Text) | High dev effort to build media/rich-text UI | Full (**Lexical structured JSON** + media + video metadata/transcript models) |
| **Draft & Publish** | **Included (Community MIT)** `[Verified]` | Custom status field / Flows (Core limit: 5 Flows) | **Included** | Must build manually | **Included (MIT)** (`versions: { drafts: true }` + `_status`) `[Verified]` |
| **Content History (Version Rollback)** | **NOT in Community** (Paywalled in Growth `$45+/mo`) `[Verified]` | **Included** (Revisions table) | Limited by cloud tier retention (3 days free) | Must build revision snapshots | **Included (MIT)** (Full document versions & restore) `[Verified]` |
| **Editorial Workflows** | Multi-stage Review Workflows **Enterprise-only**; RBAC Writer/Publisher split works in Community `[Verified]` | Visual Flows (capped at 5 in free Core tier) `[Verified]` | Custom workflows Enterprise/Growth | Must build state machine + UI | Custom `reviewStatus` workflow + hooks/RBAC in TS (Official Workflow UI is Enterprise) `[Verified]` |
| **Live Preview Functionality** | Native Admin Live Preview **Growth/Enterprise only**; custom URL preview possible `[Verified]` | Split-pane Live Preview via URL config | Visual Editing / Presentation tool | Must build preview frame | **Included (MIT)** (`iframe` Live Preview via `postMessage` + external `@payloadcms/live-preview-react`) `[Verified]` |
| **Multi-User Permissions (RBAC)** | **Included (Community MIT)** — custom roles & field/action grants `[Verified]` | Advanced RBAC (SSO in Team+) | Custom roles restricted to Growth/Enterprise | Must build full auth/RBAC | **Included (MIT)** — granular row & field-level TypeScript access rules `[Verified]` |
| **Localization (i18n)** | **Included (Community MIT)** — unlimited locales `[Verified]` | Field-level translation tables | Plugin-based / document/field level | Complex custom schema/UI | **Included (MIT)** — native unlimited **field-level** localization `[Verified]` |
| **REST & GraphQL APIs** | REST built-in; GraphQL via `@strapi/plugin-graphql` (no GraphQL media upload) `[Verified]` | Built-in REST & GraphQL | GROQ & GraphQL APIs | Must build & maintain manually | **Built-in REST, GraphQL & typed SDK** |
| **Media Management & Object Storage** | Built-in Media Library + `@strapi/provider-upload-aws-s3` `[Verified]` | Built-in File Library + S3 driver | Managed Sanity Asset CDN only | Must build upload/crop/picker UI | Upload collections + `@payloadcms/storage-s3` (S3/R2/MinIO/Bunny S3) `[Verified]` |
| **Import/Export & Backups** | Built-in encrypted CLI (`strapi export` / `strapi import`) + `pg_dump` `[Verified]` | Schema snapshots CLI + `pg_dump` | Dataset CLI export (cloud tarballs) | `pg_dump` + custom seed scripts | Standard `pg_dump` + JSON seed scripts (Drizzle migrations) |
| **Security & Maintenance** | Separate Koa/Node server; regular Strapi security releases; SSO/Audit Logs Enterprise-only | Single Node binary; MSCL telemetry defaults on Core | SaaS-managed backend; token management | Highest security surface area (own Auth/XSS/CSRF) | Isolated container; MIT audit hooks (`afterChange`) buildable; runs Next.js internally `[Verified]` |
| **Resource Footprint (RAM)** | ~512 MB – 1 GB idle/prod | ~256 MB – 512 MB | N/A (SaaS) | Minimal (~150 MB merged) | ~512 MB – 1 GB (Next.js standalone server) `[Verified]` |
| **TanStack Start Integration** | Clean decoupled HTTP/GraphQL fetch + webhooks | Clean HTTP/GraphQL fetch + Flows webhooks | External `@sanity/client` | Direct server functions (high maintenance) | Clean decoupled REST/GraphQL fetch + `afterChange` cache-purge webhook |
| **Long-Term Vendor Dependency** | **Very Low** (MIT) | **Moderate-High** (MSCL commercial thresholds) | **High** (Proprietary Content Lake cloud) | **Zero** (100% custom code debt) | **Very Low** (MIT code-first TS + PostgreSQL) |

---

## 3. Architectural Verdict & Conditional Recommendation

1. **Sanity Eliminated:** Cannot self-host Content Lake and cannot use PostgreSQL. Fails core independence and DB ownership constraints.
2. **Directus Eliminated:** MSCL license caps (3 Admin users, 25 collections, 5 flows; `<$5M` revenue cap on Open Innovation Grant; `$499+/mo` Team tier) conflict with scaling a vendor-independent commercial consultancy without surprise licensing cliffs.
3. **Custom CMS Eliminated for Editorial Content:** Building RBAC, rich text editor, media library, field-level i18n, revision history, and live preview from scratch duplicates battle-tested OSS engines and adds excessive timeline & security risk. (Custom admin UI is reserved **only** for Application-owned Leads/Inquiries/Ops inside TanStack Start).
4. **Winner Selection Between the Two MIT Contenders:**
   - **Recommended Primary Selection: Payload CMS 3 (`MIT`) deployed strictly as an isolated Headless CMS backend container** (`cms` container) while **TanStack Start runs 100% of the public application** (`web` container).
     - **Why:** Payload 3 is the *only* candidate delivering **Content History / Rollbacks, Native Live Preview, Draft/Publish, Blocks Page Builder, Field-Level Localization, Granular RBAC, S3 storage, and Native PostgreSQL via Drizzle ORM** cleanly under **MIT with zero feature paywalls**.
     - **Explicit Trade-off Flagged:** Payload 3 runs Next.js internally inside the `cms` container (separate from the TanStack Start `web` container).
   - **Clean Zero-Next.js Fallback: Strapi 5 Community (`MIT`)**.
     - **When to pick Fallback:** If corporate constraint dictates zero Next.js anywhere in any backend container as well, deploy **Strapi 5 Community (MIT)**. Accepts Strapi Community's lack of native Content History & in-admin Live Preview (mitigated by custom TanStack Start draft preview route + PostgreSQL PITR/backups + webhook logging, or adding a Strapi Growth license `$45+/mo` later).
