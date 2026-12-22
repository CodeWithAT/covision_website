# Phase 6 — Lead Management CRM Workflow Specification

**Service Implementation:** [apps/web/src/server/admin/leads-crm-service.ts](file:///d:/office/days/covision_website/apps/web/src/server/admin/leads-crm-service.ts)<br>
**Dashboard Module:** [apps/web/src/components/admin/LeadsCrmSection.tsx](file:///d:/office/days/covision_website/apps/web/src/components/admin/LeadsCrmSection.tsx)

---

## 1. Lead Lifecycle & Backward Compatibility

Primary CRM workflow stages:

1. `new` — Initial website or demo enquiry captured atomically with transactional outbox alerts.
2. `contacted` — Team outreach initiated with prospect.
3. `qualified` — Scope, fit, budget, and timeline validated.
4. `proposal_sent` — Architecture brief, SOW, or commercial proposal delivered.
5. `converted` — Engagement converted into an active customer project/retainer.
6. `lost` — Opportunity closed without conversion.

Legacy status constraint values (`reviewing`, `won`, `archived`, `spam`) remain valid in PostgreSQL check constraints (`leads_status_chk`, `lead_status_history_new_status_chk`) and filter controls so no historical records break.

---

## 2. Listing, Search, Filtering, Sorting & Pagination

`listLeadsAdmin()` executes parameterized Drizzle ORM SQL queries supporting:

- **Full-text substring matching (`ILIKE`)**: `referenceCode`, `fullName`, `workEmail`, `company`, `serviceInterest`.
- **Filters**:
  - `status`: specific stage pill or dropdown (`all` default)
  - `priority`: `low` | `normal` | `high` | `urgent`
  - `assignedAdminId`: specific active team member UUID or `unassigned`
  - `followUpFilter`: `all` | `scheduled` | `overdue`
  - `from` / `to`: created timestamp range bounds
- **Sorting (`sortBy` + `sortDir`)**: `created_at`, `updated_at`, `follow_up_at` (`NULLS LAST`), `status`, `priority`, `full_name`.
- **Pagination**: deterministic `page` & `pageSize` (default `15`, hard max `100`) returning `total`, `totalPages`, `statusCounts`, and `assignableAdmins` (`id`, `displayName`, `role`, `roleLabel` — omitting admin emails).

---

## 3. Transactional Detail Hydration & Status History Invariant

Every status update in `updateLeadAdminWorkflow()` executes inside `db.transaction`:

1. **Row Lock**: executes `SELECT ... FROM leads WHERE id = $1 FOR UPDATE` to eliminate concurrent transition races.
2. **Assignee Validation**: verifies any non-null `assignedAdminId` belongs to an active `admin_users` account (`isActive = true`).
3. **Immutable Status History**: whenever `status` transitions (or an explicit `statusNote` is attached to a status update), inserts a row in `lead_status_history` recording `previousStatus`, `newStatus`, `changedByAdminId`, `note`, and `createdAt`.
4. **Follow-Up Scheduling**: persists or clears `leads.followUpAt` (`timestamp with time zone`).
5. **Audit Trail**: emits sanitized metadata (`referenceCode`, `previousStatus`, `newStatus`, `priorityChanged`, `assigneeChanged`, `followUpChanged`) into `audit_logs`.

Internal notes (`addLeadInternalNote`) append records to `lead_notes` with author attribution and log only structural metadata (`leadId`, `referenceCode`, `noteId`, `noteLength`) into `audit_logs`.

---

## 4. Authorization Boundaries

- Viewing overview metrics or lead records requires `leads:read` (`super_admin`, `admin`, `sales_manager`, `viewer`).
- Updating lead status, priority, assignee, follow-up date, or posting internal notes requires `leads:write` (`super_admin`, `admin`, `sales_manager`).
- `viewer`, `marketing_admin`, and `editor` receive HTTP `403 FORBIDDEN` on any `PATCH /api/admin/leads*` or `POST /api/admin/leads/*/notes` call, and mutation controls are locked in the UI.
