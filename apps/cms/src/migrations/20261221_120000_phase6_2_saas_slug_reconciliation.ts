import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

const LEGACY_ARCHIVAL_NOTE =
  '[Phase 6.2] Archived pre-Phase-5.2 placeholder slug without deletion; superseded by canonical SaaS platforms (multi-tenant-crm, enterprise-hrms-ats, wealthfound).'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "saas_products"
    SET
      "_status" = 'draft',
      "verification_status" = 'OBSOLETE',
      "sort_order" = CASE
        WHEN COALESCE("sort_order", 0) < 90 THEN 90 + "id"
        ELSE "sort_order"
      END,
      "verification_notes" = CASE
        WHEN COALESCE("verification_notes", '') LIKE '%[Phase 6.2]%' THEN "verification_notes"
        WHEN NULLIF(TRIM(COALESCE("verification_notes", '')), '') IS NULL THEN ${LEGACY_ARCHIVAL_NOTE}
        ELSE "verification_notes" || E'\n' || ${LEGACY_ARCHIVAL_NOTE}
      END,
      "updated_at" = NOW()
    WHERE "slug" IN ('cocommerce', 'cogniflow-ai', 'coedge-fabric', 'coui-studio', 'datapulse-bi')
      AND (
        "_status" IS DISTINCT FROM 'draft'
        OR "verification_status" IS DISTINCT FROM 'OBSOLETE'
        OR COALESCE("verification_notes", '') NOT LIKE '%[Phase 6.2]%'
      );
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // Non-destructive rollback: restore verification_status to NEEDS_OWNER_CONFIRMATION while keeping drafts unpublished.
  await db.execute(sql`
    UPDATE "saas_products"
    SET
      "_status" = 'draft',
      "verification_status" = 'NEEDS_OWNER_CONFIRMATION',
      "updated_at" = NOW()
    WHERE "slug" IN ('cocommerce', 'cogniflow-ai', 'coedge-fabric', 'coui-studio', 'datapulse-bi')
      AND "verification_status" = 'OBSOLETE';
  `)
}
