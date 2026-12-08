import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_media_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum_pages_page_type" AS ENUM('standard', 'legal', 'archive');
  CREATE TYPE "public"."enum_pages_visibility_state" AS ENUM('active', 'hidden_commented', 'archived_route', 'draft_legal');
  CREATE TYPE "public"."enum_pages_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum__pages_v_version_page_type" AS ENUM('standard', 'legal', 'archive');
  CREATE TYPE "public"."enum__pages_v_version_visibility_state" AS ENUM('active', 'hidden_commented', 'archived_route', 'draft_legal');
  CREATE TYPE "public"."enum__pages_v_version_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum_services_visibility_state" AS ENUM('active', 'hidden_commented', 'archived_route', 'draft_legal');
  CREATE TYPE "public"."enum_services_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum__services_v_version_visibility_state" AS ENUM('active', 'hidden_commented', 'archived_route', 'draft_legal');
  CREATE TYPE "public"."enum__services_v_version_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum_solutions_visibility_state" AS ENUM('active', 'hidden_commented', 'archived_route', 'draft_legal');
  CREATE TYPE "public"."enum_solutions_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum__solutions_v_version_visibility_state" AS ENUM('active', 'hidden_commented', 'archived_route', 'draft_legal');
  CREATE TYPE "public"."enum__solutions_v_version_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum_industries_visibility_state" AS ENUM('active', 'hidden_commented', 'archived_route', 'draft_legal');
  CREATE TYPE "public"."enum_industries_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum__industries_v_version_visibility_state" AS ENUM('active', 'hidden_commented', 'archived_route', 'draft_legal');
  CREATE TYPE "public"."enum__industries_v_version_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum_clients_entity_kind" AS ENUM('enterprise_brand', 'product_ecosystem', 'industry_vertical_placeholder');
  CREATE TYPE "public"."enum_clients_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__clients_v_version_entity_kind" AS ENUM('enterprise_brand', 'product_ecosystem', 'industry_vertical_placeholder');
  CREATE TYPE "public"."enum__clients_v_version_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum__clients_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_testimonials_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__testimonials_v_version_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum__testimonials_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_faqs_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum_faqs_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__faqs_v_version_category" AS ENUM('general', 'services', 'products', 'security', 'pricing');
  CREATE TYPE "public"."enum__faqs_v_version_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum__faqs_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_statistics_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__statistics_v_version_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum__statistics_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_footer_sister_brand_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum_company_information_secondary_emails_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum_company_information_regional_hubs_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TYPE "public"."enum_company_information_sla_commitments_verification_status" AS ENUM('VERIFIED', 'NEEDS_OWNER_CONFIRMATION', 'OBSOLETE');
  CREATE TABLE "media_alias_paths" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"path" varchar NOT NULL
  );
  
  CREATE TABLE "services_metrics" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"value" varchar
  );
  
  CREATE TABLE "_services_v_version_metrics" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"value" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "solutions_metrics" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"value" varchar
  );
  
  CREATE TABLE "_solutions_v_version_metrics" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"value" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "saas_products_metrics" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"value" varchar
  );
  
  CREATE TABLE "_saas_products_v_version_metrics" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"value" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "industries_specs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar
  );
  
  CREATE TABLE "industries_metrics" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"value" varchar
  );
  
  CREATE TABLE "_industries_v_version_specs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_industries_v_version_metrics" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"value" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_clients_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_external_id" varchar,
  	"version_name" varchar,
  	"version_slug" varchar,
  	"version_entity_kind" "enum__clients_v_version_entity_kind" DEFAULT 'enterprise_brand',
  	"version_sector" varchar,
  	"version_scale" varchar,
  	"version_impact" varchar,
  	"version_sort_order" numeric DEFAULT 0,
  	"version_logo_id" integer,
  	"version_website_url" varchar,
  	"version_industry_id" integer,
  	"version_featured_on_homepage" boolean DEFAULT false,
  	"version_verification_status" "enum__clients_v_version_verification_status" DEFAULT 'NEEDS_OWNER_CONFIRMATION',
  	"version_verification_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__clients_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_testimonials_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_external_id" varchar,
  	"version_quote" varchar,
  	"version_author_name" varchar,
  	"version_author_role" varchar,
  	"version_company_name" varchar,
  	"version_avatar_id" integer,
  	"version_client_id" integer,
  	"version_service_id" integer,
  	"version_featured" boolean DEFAULT false,
  	"version_sort_order" numeric DEFAULT 0,
  	"version_verification_status" "enum__testimonials_v_version_verification_status" DEFAULT 'NEEDS_OWNER_CONFIRMATION',
  	"version_verification_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__testimonials_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_faqs_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_external_id" varchar,
  	"version_question" varchar,
  	"version_answer" jsonb,
  	"version_category" "enum__faqs_v_version_category" DEFAULT 'general',
  	"version_source_group" varchar,
  	"version_sort_order" numeric DEFAULT 0,
  	"version_verification_status" "enum__faqs_v_version_verification_status" DEFAULT 'NEEDS_OWNER_CONFIRMATION',
  	"version_verification_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__faqs_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_statistics_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_external_id" varchar,
  	"version_label" varchar,
  	"version_metric_value" varchar,
  	"version_unit_or_suffix" varchar,
  	"version_context" varchar,
  	"version_source_section" varchar,
  	"version_sort_order" numeric DEFAULT 0,
  	"version_verification_status" "enum__statistics_v_version_verification_status" DEFAULT 'NEEDS_OWNER_CONFIRMATION',
  	"version_verification_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__statistics_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "homepage_assurances" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL
  );
  
  CREATE TABLE "company_information_secondary_emails" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"verification_status" "enum_company_information_secondary_emails_verification_status" DEFAULT 'NEEDS_OWNER_CONFIRMATION' NOT NULL
  );
  
  CREATE TABLE "company_information_regional_hubs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"markets" varchar,
  	"verification_status" "enum_company_information_regional_hubs_verification_status" DEFAULT 'NEEDS_OWNER_CONFIRMATION' NOT NULL
  );
  
  CREATE TABLE "company_information_sla_commitments" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"value" varchar NOT NULL,
  	"conflict_note" varchar,
  	"verification_status" "enum_company_information_sla_commitments_verification_status" DEFAULT 'NEEDS_OWNER_CONFIRMATION' NOT NULL
  );
  
  ALTER TABLE "clients" ALTER COLUMN "name" DROP NOT NULL;
  ALTER TABLE "clients" ALTER COLUMN "slug" DROP NOT NULL;
  ALTER TABLE "clients" ALTER COLUMN "verification_status" DROP NOT NULL;
  ALTER TABLE "testimonials" ALTER COLUMN "quote" DROP NOT NULL;
  ALTER TABLE "testimonials" ALTER COLUMN "author_name" DROP NOT NULL;
  ALTER TABLE "testimonials" ALTER COLUMN "verification_status" DROP NOT NULL;
  ALTER TABLE "faqs" ALTER COLUMN "question" DROP NOT NULL;
  ALTER TABLE "faqs" ALTER COLUMN "answer" DROP NOT NULL;
  ALTER TABLE "faqs" ALTER COLUMN "category" DROP NOT NULL;
  ALTER TABLE "statistics" ALTER COLUMN "label" DROP NOT NULL;
  ALTER TABLE "statistics" ALTER COLUMN "metric_value" DROP NOT NULL;
  ALTER TABLE "statistics" ALTER COLUMN "verification_status" DROP NOT NULL;
  ALTER TABLE "company_information" ALTER COLUMN "legal_entity_name" SET DEFAULT 'CoVision Infotech Private Limited';
  ALTER TABLE "media" ADD COLUMN "source_path" varchar;
  ALTER TABLE "media" ADD COLUMN "sha256" varchar;
  ALTER TABLE "media" ADD COLUMN "original_size_bytes" numeric;
  ALTER TABLE "media" ADD COLUMN "verification_status" "enum_media_verification_status" DEFAULT 'VERIFIED' NOT NULL;
  ALTER TABLE "pages" ADD COLUMN "external_id" varchar;
  ALTER TABLE "pages" ADD COLUMN "page_type" "enum_pages_page_type" DEFAULT 'standard';
  ALTER TABLE "pages" ADD COLUMN "visibility_state" "enum_pages_visibility_state" DEFAULT 'active';
  ALTER TABLE "pages" ADD COLUMN "source_component" varchar;
  ALTER TABLE "pages" ADD COLUMN "verification_status" "enum_pages_verification_status" DEFAULT 'VERIFIED';
  ALTER TABLE "pages" ADD COLUMN "verification_notes" varchar;
  ALTER TABLE "_pages_v" ADD COLUMN "version_external_id" varchar;
  ALTER TABLE "_pages_v" ADD COLUMN "version_page_type" "enum__pages_v_version_page_type" DEFAULT 'standard';
  ALTER TABLE "_pages_v" ADD COLUMN "version_visibility_state" "enum__pages_v_version_visibility_state" DEFAULT 'active';
  ALTER TABLE "_pages_v" ADD COLUMN "version_source_component" varchar;
  ALTER TABLE "_pages_v" ADD COLUMN "version_verification_status" "enum__pages_v_version_verification_status" DEFAULT 'VERIFIED';
  ALTER TABLE "_pages_v" ADD COLUMN "version_verification_notes" varchar;
  ALTER TABLE "services" ADD COLUMN "external_id" varchar;
  ALTER TABLE "services" ADD COLUMN "service_number" varchar;
  ALTER TABLE "services" ADD COLUMN "sort_order" numeric DEFAULT 0;
  ALTER TABLE "services" ADD COLUMN "tagline" varchar;
  ALTER TABLE "services" ADD COLUMN "sla" varchar;
  ALTER TABLE "services" ADD COLUMN "detailed_modal_body" jsonb;
  ALTER TABLE "services" ADD COLUMN "visibility_state" "enum_services_visibility_state" DEFAULT 'active';
  ALTER TABLE "services" ADD COLUMN "source_component" varchar;
  ALTER TABLE "services" ADD COLUMN "verification_status" "enum_services_verification_status" DEFAULT 'VERIFIED';
  ALTER TABLE "services" ADD COLUMN "verification_notes" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_external_id" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_service_number" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_sort_order" numeric DEFAULT 0;
  ALTER TABLE "_services_v" ADD COLUMN "version_tagline" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_sla" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_detailed_modal_body" jsonb;
  ALTER TABLE "_services_v" ADD COLUMN "version_visibility_state" "enum__services_v_version_visibility_state" DEFAULT 'active';
  ALTER TABLE "_services_v" ADD COLUMN "version_source_component" varchar;
  ALTER TABLE "_services_v" ADD COLUMN "version_verification_status" "enum__services_v_version_verification_status" DEFAULT 'VERIFIED';
  ALTER TABLE "_services_v" ADD COLUMN "version_verification_notes" varchar;
  ALTER TABLE "solutions" ADD COLUMN "external_id" varchar;
  ALTER TABLE "solutions" ADD COLUMN "badge" varchar;
  ALTER TABLE "solutions" ADD COLUMN "sort_order" numeric DEFAULT 0;
  ALTER TABLE "solutions" ADD COLUMN "tagline" varchar;
  ALTER TABLE "solutions" ADD COLUMN "visibility_state" "enum_solutions_visibility_state" DEFAULT 'active';
  ALTER TABLE "solutions" ADD COLUMN "source_component" varchar;
  ALTER TABLE "solutions" ADD COLUMN "verification_status" "enum_solutions_verification_status" DEFAULT 'NEEDS_OWNER_CONFIRMATION';
  ALTER TABLE "solutions" ADD COLUMN "verification_notes" varchar;
  ALTER TABLE "_solutions_v" ADD COLUMN "version_external_id" varchar;
  ALTER TABLE "_solutions_v" ADD COLUMN "version_badge" varchar;
  ALTER TABLE "_solutions_v" ADD COLUMN "version_sort_order" numeric DEFAULT 0;
  ALTER TABLE "_solutions_v" ADD COLUMN "version_tagline" varchar;
  ALTER TABLE "_solutions_v" ADD COLUMN "version_visibility_state" "enum__solutions_v_version_visibility_state" DEFAULT 'active';
  ALTER TABLE "_solutions_v" ADD COLUMN "version_source_component" varchar;
  ALTER TABLE "_solutions_v" ADD COLUMN "version_verification_status" "enum__solutions_v_version_verification_status" DEFAULT 'NEEDS_OWNER_CONFIRMATION';
  ALTER TABLE "_solutions_v" ADD COLUMN "version_verification_notes" varchar;
  ALTER TABLE "saas_products" ADD COLUMN "external_id" varchar;
  ALTER TABLE "saas_products" ADD COLUMN "badge" varchar;
  ALTER TABLE "saas_products" ADD COLUMN "sort_order" numeric DEFAULT 0;
  ALTER TABLE "saas_products" ADD COLUMN "hero_image_id" integer;
  ALTER TABLE "saas_products" ADD COLUMN "legacy_unverified_url" varchar;
  ALTER TABLE "saas_products" ADD COLUMN "legacy_demo_url" varchar;
  ALTER TABLE "saas_products" ADD COLUMN "legacy_docs_url" varchar;
  ALTER TABLE "saas_products" ADD COLUMN "verification_notes" varchar;
  ALTER TABLE "saas_products" ADD COLUMN "architecture_summary" jsonb;
  ALTER TABLE "_saas_products_v" ADD COLUMN "version_external_id" varchar;
  ALTER TABLE "_saas_products_v" ADD COLUMN "version_badge" varchar;
  ALTER TABLE "_saas_products_v" ADD COLUMN "version_sort_order" numeric DEFAULT 0;
  ALTER TABLE "_saas_products_v" ADD COLUMN "version_hero_image_id" integer;
  ALTER TABLE "_saas_products_v" ADD COLUMN "version_legacy_unverified_url" varchar;
  ALTER TABLE "_saas_products_v" ADD COLUMN "version_legacy_demo_url" varchar;
  ALTER TABLE "_saas_products_v" ADD COLUMN "version_legacy_docs_url" varchar;
  ALTER TABLE "_saas_products_v" ADD COLUMN "version_verification_notes" varchar;
  ALTER TABLE "_saas_products_v" ADD COLUMN "version_architecture_summary" jsonb;
  ALTER TABLE "industries" ADD COLUMN "external_id" varchar;
  ALTER TABLE "industries" ADD COLUMN "subtitle" varchar;
  ALTER TABLE "industries" ADD COLUMN "sort_order" numeric DEFAULT 0;
  ALTER TABLE "industries" ADD COLUMN "visibility_state" "enum_industries_visibility_state" DEFAULT 'active';
  ALTER TABLE "industries" ADD COLUMN "source_component" varchar;
  ALTER TABLE "industries" ADD COLUMN "verification_status" "enum_industries_verification_status" DEFAULT 'NEEDS_OWNER_CONFIRMATION';
  ALTER TABLE "industries" ADD COLUMN "verification_notes" varchar;
  ALTER TABLE "_industries_v" ADD COLUMN "version_external_id" varchar;
  ALTER TABLE "_industries_v" ADD COLUMN "version_subtitle" varchar;
  ALTER TABLE "_industries_v" ADD COLUMN "version_sort_order" numeric DEFAULT 0;
  ALTER TABLE "_industries_v" ADD COLUMN "version_visibility_state" "enum__industries_v_version_visibility_state" DEFAULT 'active';
  ALTER TABLE "_industries_v" ADD COLUMN "version_source_component" varchar;
  ALTER TABLE "_industries_v" ADD COLUMN "version_verification_status" "enum__industries_v_version_verification_status" DEFAULT 'NEEDS_OWNER_CONFIRMATION';
  ALTER TABLE "_industries_v" ADD COLUMN "version_verification_notes" varchar;
  ALTER TABLE "case_studies" ADD COLUMN "external_id" varchar;
  ALTER TABLE "case_studies" ADD COLUMN "sort_order" numeric DEFAULT 0;
  ALTER TABLE "case_studies" ADD COLUMN "legacy_category" varchar;
  ALTER TABLE "case_studies" ADD COLUMN "metric_value" varchar;
  ALTER TABLE "case_studies" ADD COLUMN "metric_label" varchar;
  ALTER TABLE "case_studies" ADD COLUMN "verification_notes" varchar;
  ALTER TABLE "_case_studies_v" ADD COLUMN "version_external_id" varchar;
  ALTER TABLE "_case_studies_v" ADD COLUMN "version_sort_order" numeric DEFAULT 0;
  ALTER TABLE "_case_studies_v" ADD COLUMN "version_legacy_category" varchar;
  ALTER TABLE "_case_studies_v" ADD COLUMN "version_metric_value" varchar;
  ALTER TABLE "_case_studies_v" ADD COLUMN "version_metric_label" varchar;
  ALTER TABLE "_case_studies_v" ADD COLUMN "version_verification_notes" varchar;
  ALTER TABLE "clients" ADD COLUMN "external_id" varchar;
  ALTER TABLE "clients" ADD COLUMN "entity_kind" "enum_clients_entity_kind" DEFAULT 'enterprise_brand';
  ALTER TABLE "clients" ADD COLUMN "sector" varchar;
  ALTER TABLE "clients" ADD COLUMN "scale" varchar;
  ALTER TABLE "clients" ADD COLUMN "impact" varchar;
  ALTER TABLE "clients" ADD COLUMN "sort_order" numeric DEFAULT 0;
  ALTER TABLE "clients" ADD COLUMN "verification_notes" varchar;
  ALTER TABLE "clients" ADD COLUMN "_status" "enum_clients_status" DEFAULT 'draft';
  ALTER TABLE "testimonials" ADD COLUMN "external_id" varchar;
  ALTER TABLE "testimonials" ADD COLUMN "avatar_id" integer;
  ALTER TABLE "testimonials" ADD COLUMN "sort_order" numeric DEFAULT 0;
  ALTER TABLE "testimonials" ADD COLUMN "verification_notes" varchar;
  ALTER TABLE "testimonials" ADD COLUMN "_status" "enum_testimonials_status" DEFAULT 'draft';
  ALTER TABLE "faqs" ADD COLUMN "external_id" varchar;
  ALTER TABLE "faqs" ADD COLUMN "source_group" varchar;
  ALTER TABLE "faqs" ADD COLUMN "verification_status" "enum_faqs_verification_status" DEFAULT 'NEEDS_OWNER_CONFIRMATION';
  ALTER TABLE "faqs" ADD COLUMN "verification_notes" varchar;
  ALTER TABLE "faqs" ADD COLUMN "_status" "enum_faqs_status" DEFAULT 'draft';
  ALTER TABLE "technologies" ADD COLUMN "external_id" varchar;
  ALTER TABLE "statistics" ADD COLUMN "external_id" varchar;
  ALTER TABLE "statistics" ADD COLUMN "source_section" varchar;
  ALTER TABLE "statistics" ADD COLUMN "verification_notes" varchar;
  ALTER TABLE "statistics" ADD COLUMN "_status" "enum_statistics_status" DEFAULT 'draft';
  ALTER TABLE "blog_posts" ADD COLUMN "external_id" varchar;
  ALTER TABLE "_blog_posts_v" ADD COLUMN "version_external_id" varchar;
  ALTER TABLE "video_posts" ADD COLUMN "external_id" varchar;
  ALTER TABLE "_video_posts_v" ADD COLUMN "version_external_id" varchar;
  ALTER TABLE "authors" ADD COLUMN "external_id" varchar;
  ALTER TABLE "authors" ADD COLUMN "verification_notes" varchar;
  ALTER TABLE "categories" ADD COLUMN "external_id" varchar;
  ALTER TABLE "tags" ADD COLUMN "external_id" varchar;
  ALTER TABLE "resources" ADD COLUMN "external_id" varchar;
  ALTER TABLE "_resources_v" ADD COLUMN "version_external_id" varchar;
  ALTER TABLE "redirects" ADD COLUMN "external_id" varchar;
  ALTER TABLE "footer" ADD COLUMN "last_legal_review_label" varchar;
  ALTER TABLE "footer" ADD COLUMN "sister_brand_label" varchar;
  ALTER TABLE "footer" ADD COLUMN "sister_brand_tagline" varchar;
  ALTER TABLE "footer" ADD COLUMN "sister_brand_url" varchar;
  ALTER TABLE "footer" ADD COLUMN "sister_brand_verification_status" "enum_footer_sister_brand_verification_status" DEFAULT 'OBSOLETE';
  ALTER TABLE "media_alias_paths" ADD CONSTRAINT "media_alias_paths_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_metrics" ADD CONSTRAINT "services_metrics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_version_metrics" ADD CONSTRAINT "_services_v_version_metrics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "solutions_metrics" ADD CONSTRAINT "solutions_metrics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."solutions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_solutions_v_version_metrics" ADD CONSTRAINT "_solutions_v_version_metrics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_solutions_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "saas_products_metrics" ADD CONSTRAINT "saas_products_metrics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."saas_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_saas_products_v_version_metrics" ADD CONSTRAINT "_saas_products_v_version_metrics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_saas_products_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "industries_specs" ADD CONSTRAINT "industries_specs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."industries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "industries_metrics" ADD CONSTRAINT "industries_metrics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."industries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_industries_v_version_specs" ADD CONSTRAINT "_industries_v_version_specs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_industries_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_industries_v_version_metrics" ADD CONSTRAINT "_industries_v_version_metrics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_industries_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_clients_v" ADD CONSTRAINT "_clients_v_parent_id_clients_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_clients_v" ADD CONSTRAINT "_clients_v_version_logo_id_media_id_fk" FOREIGN KEY ("version_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_clients_v" ADD CONSTRAINT "_clients_v_version_industry_id_industries_id_fk" FOREIGN KEY ("version_industry_id") REFERENCES "public"."industries"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_testimonials_v" ADD CONSTRAINT "_testimonials_v_parent_id_testimonials_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."testimonials"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_testimonials_v" ADD CONSTRAINT "_testimonials_v_version_avatar_id_media_id_fk" FOREIGN KEY ("version_avatar_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_testimonials_v" ADD CONSTRAINT "_testimonials_v_version_client_id_clients_id_fk" FOREIGN KEY ("version_client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_testimonials_v" ADD CONSTRAINT "_testimonials_v_version_service_id_services_id_fk" FOREIGN KEY ("version_service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_faqs_v" ADD CONSTRAINT "_faqs_v_parent_id_faqs_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."faqs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_statistics_v" ADD CONSTRAINT "_statistics_v_parent_id_statistics_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."statistics"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "homepage_assurances" ADD CONSTRAINT "homepage_assurances_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."homepage"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "company_information_secondary_emails" ADD CONSTRAINT "company_information_secondary_emails_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."company_information"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "company_information_regional_hubs" ADD CONSTRAINT "company_information_regional_hubs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."company_information"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "company_information_sla_commitments" ADD CONSTRAINT "company_information_sla_commitments_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."company_information"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "media_alias_paths_order_idx" ON "media_alias_paths" USING btree ("_order");
  CREATE INDEX "media_alias_paths_parent_id_idx" ON "media_alias_paths" USING btree ("_parent_id");
  CREATE INDEX "services_metrics_order_idx" ON "services_metrics" USING btree ("_order");
  CREATE INDEX "services_metrics_parent_id_idx" ON "services_metrics" USING btree ("_parent_id");
  CREATE INDEX "_services_v_version_metrics_order_idx" ON "_services_v_version_metrics" USING btree ("_order");
  CREATE INDEX "_services_v_version_metrics_parent_id_idx" ON "_services_v_version_metrics" USING btree ("_parent_id");
  CREATE INDEX "solutions_metrics_order_idx" ON "solutions_metrics" USING btree ("_order");
  CREATE INDEX "solutions_metrics_parent_id_idx" ON "solutions_metrics" USING btree ("_parent_id");
  CREATE INDEX "_solutions_v_version_metrics_order_idx" ON "_solutions_v_version_metrics" USING btree ("_order");
  CREATE INDEX "_solutions_v_version_metrics_parent_id_idx" ON "_solutions_v_version_metrics" USING btree ("_parent_id");
  CREATE INDEX "saas_products_metrics_order_idx" ON "saas_products_metrics" USING btree ("_order");
  CREATE INDEX "saas_products_metrics_parent_id_idx" ON "saas_products_metrics" USING btree ("_parent_id");
  CREATE INDEX "_saas_products_v_version_metrics_order_idx" ON "_saas_products_v_version_metrics" USING btree ("_order");
  CREATE INDEX "_saas_products_v_version_metrics_parent_id_idx" ON "_saas_products_v_version_metrics" USING btree ("_parent_id");
  CREATE INDEX "industries_specs_order_idx" ON "industries_specs" USING btree ("_order");
  CREATE INDEX "industries_specs_parent_id_idx" ON "industries_specs" USING btree ("_parent_id");
  CREATE INDEX "industries_metrics_order_idx" ON "industries_metrics" USING btree ("_order");
  CREATE INDEX "industries_metrics_parent_id_idx" ON "industries_metrics" USING btree ("_parent_id");
  CREATE INDEX "_industries_v_version_specs_order_idx" ON "_industries_v_version_specs" USING btree ("_order");
  CREATE INDEX "_industries_v_version_specs_parent_id_idx" ON "_industries_v_version_specs" USING btree ("_parent_id");
  CREATE INDEX "_industries_v_version_metrics_order_idx" ON "_industries_v_version_metrics" USING btree ("_order");
  CREATE INDEX "_industries_v_version_metrics_parent_id_idx" ON "_industries_v_version_metrics" USING btree ("_parent_id");
  CREATE INDEX "_clients_v_parent_idx" ON "_clients_v" USING btree ("parent_id");
  CREATE INDEX "_clients_v_version_version_external_id_idx" ON "_clients_v" USING btree ("version_external_id");
  CREATE INDEX "_clients_v_version_version_slug_idx" ON "_clients_v" USING btree ("version_slug");
  CREATE INDEX "_clients_v_version_version_logo_idx" ON "_clients_v" USING btree ("version_logo_id");
  CREATE INDEX "_clients_v_version_version_industry_idx" ON "_clients_v" USING btree ("version_industry_id");
  CREATE INDEX "_clients_v_version_version_updated_at_idx" ON "_clients_v" USING btree ("version_updated_at");
  CREATE INDEX "_clients_v_version_version_created_at_idx" ON "_clients_v" USING btree ("version_created_at");
  CREATE INDEX "_clients_v_version_version__status_idx" ON "_clients_v" USING btree ("version__status");
  CREATE INDEX "_clients_v_created_at_idx" ON "_clients_v" USING btree ("created_at");
  CREATE INDEX "_clients_v_updated_at_idx" ON "_clients_v" USING btree ("updated_at");
  CREATE INDEX "_clients_v_latest_idx" ON "_clients_v" USING btree ("latest");
  CREATE INDEX "_testimonials_v_parent_idx" ON "_testimonials_v" USING btree ("parent_id");
  CREATE INDEX "_testimonials_v_version_version_external_id_idx" ON "_testimonials_v" USING btree ("version_external_id");
  CREATE INDEX "_testimonials_v_version_version_avatar_idx" ON "_testimonials_v" USING btree ("version_avatar_id");
  CREATE INDEX "_testimonials_v_version_version_client_idx" ON "_testimonials_v" USING btree ("version_client_id");
  CREATE INDEX "_testimonials_v_version_version_service_idx" ON "_testimonials_v" USING btree ("version_service_id");
  CREATE INDEX "_testimonials_v_version_version_updated_at_idx" ON "_testimonials_v" USING btree ("version_updated_at");
  CREATE INDEX "_testimonials_v_version_version_created_at_idx" ON "_testimonials_v" USING btree ("version_created_at");
  CREATE INDEX "_testimonials_v_version_version__status_idx" ON "_testimonials_v" USING btree ("version__status");
  CREATE INDEX "_testimonials_v_created_at_idx" ON "_testimonials_v" USING btree ("created_at");
  CREATE INDEX "_testimonials_v_updated_at_idx" ON "_testimonials_v" USING btree ("updated_at");
  CREATE INDEX "_testimonials_v_latest_idx" ON "_testimonials_v" USING btree ("latest");
  CREATE INDEX "_faqs_v_parent_idx" ON "_faqs_v" USING btree ("parent_id");
  CREATE INDEX "_faqs_v_version_version_external_id_idx" ON "_faqs_v" USING btree ("version_external_id");
  CREATE INDEX "_faqs_v_version_version_updated_at_idx" ON "_faqs_v" USING btree ("version_updated_at");
  CREATE INDEX "_faqs_v_version_version_created_at_idx" ON "_faqs_v" USING btree ("version_created_at");
  CREATE INDEX "_faqs_v_version_version__status_idx" ON "_faqs_v" USING btree ("version__status");
  CREATE INDEX "_faqs_v_created_at_idx" ON "_faqs_v" USING btree ("created_at");
  CREATE INDEX "_faqs_v_updated_at_idx" ON "_faqs_v" USING btree ("updated_at");
  CREATE INDEX "_faqs_v_latest_idx" ON "_faqs_v" USING btree ("latest");
  CREATE INDEX "_statistics_v_parent_idx" ON "_statistics_v" USING btree ("parent_id");
  CREATE INDEX "_statistics_v_version_version_external_id_idx" ON "_statistics_v" USING btree ("version_external_id");
  CREATE INDEX "_statistics_v_version_version_updated_at_idx" ON "_statistics_v" USING btree ("version_updated_at");
  CREATE INDEX "_statistics_v_version_version_created_at_idx" ON "_statistics_v" USING btree ("version_created_at");
  CREATE INDEX "_statistics_v_version_version__status_idx" ON "_statistics_v" USING btree ("version__status");
  CREATE INDEX "_statistics_v_created_at_idx" ON "_statistics_v" USING btree ("created_at");
  CREATE INDEX "_statistics_v_updated_at_idx" ON "_statistics_v" USING btree ("updated_at");
  CREATE INDEX "_statistics_v_latest_idx" ON "_statistics_v" USING btree ("latest");
  CREATE INDEX "homepage_assurances_order_idx" ON "homepage_assurances" USING btree ("_order");
  CREATE INDEX "homepage_assurances_parent_id_idx" ON "homepage_assurances" USING btree ("_parent_id");
  CREATE INDEX "company_information_secondary_emails_order_idx" ON "company_information_secondary_emails" USING btree ("_order");
  CREATE INDEX "company_information_secondary_emails_parent_id_idx" ON "company_information_secondary_emails" USING btree ("_parent_id");
  CREATE INDEX "company_information_regional_hubs_order_idx" ON "company_information_regional_hubs" USING btree ("_order");
  CREATE INDEX "company_information_regional_hubs_parent_id_idx" ON "company_information_regional_hubs" USING btree ("_parent_id");
  CREATE INDEX "company_information_sla_commitments_order_idx" ON "company_information_sla_commitments" USING btree ("_order");
  CREATE INDEX "company_information_sla_commitments_parent_id_idx" ON "company_information_sla_commitments" USING btree ("_parent_id");
  ALTER TABLE "saas_products" ADD CONSTRAINT "saas_products_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_saas_products_v" ADD CONSTRAINT "_saas_products_v_version_hero_image_id_media_id_fk" FOREIGN KEY ("version_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "testimonials" ADD CONSTRAINT "testimonials_avatar_id_media_id_fk" FOREIGN KEY ("avatar_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "media_source_path_idx" ON "media" USING btree ("source_path");
  CREATE UNIQUE INDEX "media_sha256_idx" ON "media" USING btree ("sha256");
  CREATE UNIQUE INDEX "pages_external_id_idx" ON "pages" USING btree ("external_id");
  CREATE INDEX "_pages_v_version_version_external_id_idx" ON "_pages_v" USING btree ("version_external_id");
  CREATE UNIQUE INDEX "services_external_id_idx" ON "services" USING btree ("external_id");
  CREATE INDEX "_services_v_version_version_external_id_idx" ON "_services_v" USING btree ("version_external_id");
  CREATE UNIQUE INDEX "solutions_external_id_idx" ON "solutions" USING btree ("external_id");
  CREATE INDEX "_solutions_v_version_version_external_id_idx" ON "_solutions_v" USING btree ("version_external_id");
  CREATE UNIQUE INDEX "saas_products_external_id_idx" ON "saas_products" USING btree ("external_id");
  CREATE INDEX "saas_products_hero_image_idx" ON "saas_products" USING btree ("hero_image_id");
  CREATE INDEX "_saas_products_v_version_version_external_id_idx" ON "_saas_products_v" USING btree ("version_external_id");
  CREATE INDEX "_saas_products_v_version_version_hero_image_idx" ON "_saas_products_v" USING btree ("version_hero_image_id");
  CREATE UNIQUE INDEX "industries_external_id_idx" ON "industries" USING btree ("external_id");
  CREATE INDEX "_industries_v_version_version_external_id_idx" ON "_industries_v" USING btree ("version_external_id");
  CREATE UNIQUE INDEX "case_studies_external_id_idx" ON "case_studies" USING btree ("external_id");
  CREATE INDEX "_case_studies_v_version_version_external_id_idx" ON "_case_studies_v" USING btree ("version_external_id");
  CREATE UNIQUE INDEX "clients_external_id_idx" ON "clients" USING btree ("external_id");
  CREATE INDEX "clients__status_idx" ON "clients" USING btree ("_status");
  CREATE UNIQUE INDEX "testimonials_external_id_idx" ON "testimonials" USING btree ("external_id");
  CREATE INDEX "testimonials_avatar_idx" ON "testimonials" USING btree ("avatar_id");
  CREATE INDEX "testimonials__status_idx" ON "testimonials" USING btree ("_status");
  CREATE UNIQUE INDEX "faqs_external_id_idx" ON "faqs" USING btree ("external_id");
  CREATE INDEX "faqs__status_idx" ON "faqs" USING btree ("_status");
  CREATE UNIQUE INDEX "technologies_external_id_idx" ON "technologies" USING btree ("external_id");
  CREATE UNIQUE INDEX "statistics_external_id_idx" ON "statistics" USING btree ("external_id");
  CREATE INDEX "statistics__status_idx" ON "statistics" USING btree ("_status");
  CREATE UNIQUE INDEX "blog_posts_external_id_idx" ON "blog_posts" USING btree ("external_id");
  CREATE INDEX "_blog_posts_v_version_version_external_id_idx" ON "_blog_posts_v" USING btree ("version_external_id");
  CREATE UNIQUE INDEX "video_posts_external_id_idx" ON "video_posts" USING btree ("external_id");
  CREATE INDEX "_video_posts_v_version_version_external_id_idx" ON "_video_posts_v" USING btree ("version_external_id");
  CREATE UNIQUE INDEX "authors_external_id_idx" ON "authors" USING btree ("external_id");
  CREATE UNIQUE INDEX "categories_external_id_idx" ON "categories" USING btree ("external_id");
  CREATE UNIQUE INDEX "tags_external_id_idx" ON "tags" USING btree ("external_id");
  CREATE UNIQUE INDEX "resources_external_id_idx" ON "resources" USING btree ("external_id");
  CREATE INDEX "_resources_v_version_version_external_id_idx" ON "_resources_v" USING btree ("version_external_id");
  CREATE UNIQUE INDEX "redirects_external_id_idx" ON "redirects" USING btree ("external_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media_alias_paths" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "services_metrics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_services_v_version_metrics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "solutions_metrics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_solutions_v_version_metrics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "saas_products_metrics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_saas_products_v_version_metrics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "industries_specs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "industries_metrics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_industries_v_version_specs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_industries_v_version_metrics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_clients_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_testimonials_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_faqs_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_statistics_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "homepage_assurances" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "company_information_secondary_emails" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "company_information_regional_hubs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "company_information_sla_commitments" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "media_alias_paths" CASCADE;
  DROP TABLE "services_metrics" CASCADE;
  DROP TABLE "_services_v_version_metrics" CASCADE;
  DROP TABLE "solutions_metrics" CASCADE;
  DROP TABLE "_solutions_v_version_metrics" CASCADE;
  DROP TABLE "saas_products_metrics" CASCADE;
  DROP TABLE "_saas_products_v_version_metrics" CASCADE;
  DROP TABLE "industries_specs" CASCADE;
  DROP TABLE "industries_metrics" CASCADE;
  DROP TABLE "_industries_v_version_specs" CASCADE;
  DROP TABLE "_industries_v_version_metrics" CASCADE;
  DROP TABLE "_clients_v" CASCADE;
  DROP TABLE "_testimonials_v" CASCADE;
  DROP TABLE "_faqs_v" CASCADE;
  DROP TABLE "_statistics_v" CASCADE;
  DROP TABLE "homepage_assurances" CASCADE;
  DROP TABLE "company_information_secondary_emails" CASCADE;
  DROP TABLE "company_information_regional_hubs" CASCADE;
  DROP TABLE "company_information_sla_commitments" CASCADE;
  ALTER TABLE "saas_products" DROP CONSTRAINT "saas_products_hero_image_id_media_id_fk";
  
  ALTER TABLE "_saas_products_v" DROP CONSTRAINT "_saas_products_v_version_hero_image_id_media_id_fk";
  
  ALTER TABLE "testimonials" DROP CONSTRAINT "testimonials_avatar_id_media_id_fk";
  
  DROP INDEX "media_source_path_idx";
  DROP INDEX "media_sha256_idx";
  DROP INDEX "pages_external_id_idx";
  DROP INDEX "_pages_v_version_version_external_id_idx";
  DROP INDEX "services_external_id_idx";
  DROP INDEX "_services_v_version_version_external_id_idx";
  DROP INDEX "solutions_external_id_idx";
  DROP INDEX "_solutions_v_version_version_external_id_idx";
  DROP INDEX "saas_products_external_id_idx";
  DROP INDEX "saas_products_hero_image_idx";
  DROP INDEX "_saas_products_v_version_version_external_id_idx";
  DROP INDEX "_saas_products_v_version_version_hero_image_idx";
  DROP INDEX "industries_external_id_idx";
  DROP INDEX "_industries_v_version_version_external_id_idx";
  DROP INDEX "case_studies_external_id_idx";
  DROP INDEX "_case_studies_v_version_version_external_id_idx";
  DROP INDEX "clients_external_id_idx";
  DROP INDEX "clients__status_idx";
  DROP INDEX "testimonials_external_id_idx";
  DROP INDEX "testimonials_avatar_idx";
  DROP INDEX "testimonials__status_idx";
  DROP INDEX "faqs_external_id_idx";
  DROP INDEX "faqs__status_idx";
  DROP INDEX "technologies_external_id_idx";
  DROP INDEX "statistics_external_id_idx";
  DROP INDEX "statistics__status_idx";
  DROP INDEX "blog_posts_external_id_idx";
  DROP INDEX "_blog_posts_v_version_version_external_id_idx";
  DROP INDEX "video_posts_external_id_idx";
  DROP INDEX "_video_posts_v_version_version_external_id_idx";
  DROP INDEX "authors_external_id_idx";
  DROP INDEX "categories_external_id_idx";
  DROP INDEX "tags_external_id_idx";
  DROP INDEX "resources_external_id_idx";
  DROP INDEX "_resources_v_version_version_external_id_idx";
  DROP INDEX "redirects_external_id_idx";
  ALTER TABLE "clients" ALTER COLUMN "name" SET NOT NULL;
  ALTER TABLE "clients" ALTER COLUMN "slug" SET NOT NULL;
  ALTER TABLE "clients" ALTER COLUMN "verification_status" SET NOT NULL;
  ALTER TABLE "testimonials" ALTER COLUMN "quote" SET NOT NULL;
  ALTER TABLE "testimonials" ALTER COLUMN "author_name" SET NOT NULL;
  ALTER TABLE "testimonials" ALTER COLUMN "verification_status" SET NOT NULL;
  ALTER TABLE "faqs" ALTER COLUMN "question" SET NOT NULL;
  ALTER TABLE "faqs" ALTER COLUMN "answer" SET NOT NULL;
  ALTER TABLE "faqs" ALTER COLUMN "category" SET NOT NULL;
  ALTER TABLE "statistics" ALTER COLUMN "label" SET NOT NULL;
  ALTER TABLE "statistics" ALTER COLUMN "metric_value" SET NOT NULL;
  ALTER TABLE "statistics" ALTER COLUMN "verification_status" SET NOT NULL;
  ALTER TABLE "company_information" ALTER COLUMN "legal_entity_name" SET DEFAULT 'CoVision Infotech';
  ALTER TABLE "media" DROP COLUMN "source_path";
  ALTER TABLE "media" DROP COLUMN "sha256";
  ALTER TABLE "media" DROP COLUMN "original_size_bytes";
  ALTER TABLE "media" DROP COLUMN "verification_status";
  ALTER TABLE "pages" DROP COLUMN "external_id";
  ALTER TABLE "pages" DROP COLUMN "page_type";
  ALTER TABLE "pages" DROP COLUMN "visibility_state";
  ALTER TABLE "pages" DROP COLUMN "source_component";
  ALTER TABLE "pages" DROP COLUMN "verification_status";
  ALTER TABLE "pages" DROP COLUMN "verification_notes";
  ALTER TABLE "_pages_v" DROP COLUMN "version_external_id";
  ALTER TABLE "_pages_v" DROP COLUMN "version_page_type";
  ALTER TABLE "_pages_v" DROP COLUMN "version_visibility_state";
  ALTER TABLE "_pages_v" DROP COLUMN "version_source_component";
  ALTER TABLE "_pages_v" DROP COLUMN "version_verification_status";
  ALTER TABLE "_pages_v" DROP COLUMN "version_verification_notes";
  ALTER TABLE "services" DROP COLUMN "external_id";
  ALTER TABLE "services" DROP COLUMN "service_number";
  ALTER TABLE "services" DROP COLUMN "sort_order";
  ALTER TABLE "services" DROP COLUMN "tagline";
  ALTER TABLE "services" DROP COLUMN "sla";
  ALTER TABLE "services" DROP COLUMN "detailed_modal_body";
  ALTER TABLE "services" DROP COLUMN "visibility_state";
  ALTER TABLE "services" DROP COLUMN "source_component";
  ALTER TABLE "services" DROP COLUMN "verification_status";
  ALTER TABLE "services" DROP COLUMN "verification_notes";
  ALTER TABLE "_services_v" DROP COLUMN "version_external_id";
  ALTER TABLE "_services_v" DROP COLUMN "version_service_number";
  ALTER TABLE "_services_v" DROP COLUMN "version_sort_order";
  ALTER TABLE "_services_v" DROP COLUMN "version_tagline";
  ALTER TABLE "_services_v" DROP COLUMN "version_sla";
  ALTER TABLE "_services_v" DROP COLUMN "version_detailed_modal_body";
  ALTER TABLE "_services_v" DROP COLUMN "version_visibility_state";
  ALTER TABLE "_services_v" DROP COLUMN "version_source_component";
  ALTER TABLE "_services_v" DROP COLUMN "version_verification_status";
  ALTER TABLE "_services_v" DROP COLUMN "version_verification_notes";
  ALTER TABLE "solutions" DROP COLUMN "external_id";
  ALTER TABLE "solutions" DROP COLUMN "badge";
  ALTER TABLE "solutions" DROP COLUMN "sort_order";
  ALTER TABLE "solutions" DROP COLUMN "tagline";
  ALTER TABLE "solutions" DROP COLUMN "visibility_state";
  ALTER TABLE "solutions" DROP COLUMN "source_component";
  ALTER TABLE "solutions" DROP COLUMN "verification_status";
  ALTER TABLE "solutions" DROP COLUMN "verification_notes";
  ALTER TABLE "_solutions_v" DROP COLUMN "version_external_id";
  ALTER TABLE "_solutions_v" DROP COLUMN "version_badge";
  ALTER TABLE "_solutions_v" DROP COLUMN "version_sort_order";
  ALTER TABLE "_solutions_v" DROP COLUMN "version_tagline";
  ALTER TABLE "_solutions_v" DROP COLUMN "version_visibility_state";
  ALTER TABLE "_solutions_v" DROP COLUMN "version_source_component";
  ALTER TABLE "_solutions_v" DROP COLUMN "version_verification_status";
  ALTER TABLE "_solutions_v" DROP COLUMN "version_verification_notes";
  ALTER TABLE "saas_products" DROP COLUMN "external_id";
  ALTER TABLE "saas_products" DROP COLUMN "badge";
  ALTER TABLE "saas_products" DROP COLUMN "sort_order";
  ALTER TABLE "saas_products" DROP COLUMN "hero_image_id";
  ALTER TABLE "saas_products" DROP COLUMN "legacy_unverified_url";
  ALTER TABLE "saas_products" DROP COLUMN "legacy_demo_url";
  ALTER TABLE "saas_products" DROP COLUMN "legacy_docs_url";
  ALTER TABLE "saas_products" DROP COLUMN "verification_notes";
  ALTER TABLE "saas_products" DROP COLUMN "architecture_summary";
  ALTER TABLE "_saas_products_v" DROP COLUMN "version_external_id";
  ALTER TABLE "_saas_products_v" DROP COLUMN "version_badge";
  ALTER TABLE "_saas_products_v" DROP COLUMN "version_sort_order";
  ALTER TABLE "_saas_products_v" DROP COLUMN "version_hero_image_id";
  ALTER TABLE "_saas_products_v" DROP COLUMN "version_legacy_unverified_url";
  ALTER TABLE "_saas_products_v" DROP COLUMN "version_legacy_demo_url";
  ALTER TABLE "_saas_products_v" DROP COLUMN "version_legacy_docs_url";
  ALTER TABLE "_saas_products_v" DROP COLUMN "version_verification_notes";
  ALTER TABLE "_saas_products_v" DROP COLUMN "version_architecture_summary";
  ALTER TABLE "industries" DROP COLUMN "external_id";
  ALTER TABLE "industries" DROP COLUMN "subtitle";
  ALTER TABLE "industries" DROP COLUMN "sort_order";
  ALTER TABLE "industries" DROP COLUMN "visibility_state";
  ALTER TABLE "industries" DROP COLUMN "source_component";
  ALTER TABLE "industries" DROP COLUMN "verification_status";
  ALTER TABLE "industries" DROP COLUMN "verification_notes";
  ALTER TABLE "_industries_v" DROP COLUMN "version_external_id";
  ALTER TABLE "_industries_v" DROP COLUMN "version_subtitle";
  ALTER TABLE "_industries_v" DROP COLUMN "version_sort_order";
  ALTER TABLE "_industries_v" DROP COLUMN "version_visibility_state";
  ALTER TABLE "_industries_v" DROP COLUMN "version_source_component";
  ALTER TABLE "_industries_v" DROP COLUMN "version_verification_status";
  ALTER TABLE "_industries_v" DROP COLUMN "version_verification_notes";
  ALTER TABLE "case_studies" DROP COLUMN "external_id";
  ALTER TABLE "case_studies" DROP COLUMN "sort_order";
  ALTER TABLE "case_studies" DROP COLUMN "legacy_category";
  ALTER TABLE "case_studies" DROP COLUMN "metric_value";
  ALTER TABLE "case_studies" DROP COLUMN "metric_label";
  ALTER TABLE "case_studies" DROP COLUMN "verification_notes";
  ALTER TABLE "_case_studies_v" DROP COLUMN "version_external_id";
  ALTER TABLE "_case_studies_v" DROP COLUMN "version_sort_order";
  ALTER TABLE "_case_studies_v" DROP COLUMN "version_legacy_category";
  ALTER TABLE "_case_studies_v" DROP COLUMN "version_metric_value";
  ALTER TABLE "_case_studies_v" DROP COLUMN "version_metric_label";
  ALTER TABLE "_case_studies_v" DROP COLUMN "version_verification_notes";
  ALTER TABLE "clients" DROP COLUMN "external_id";
  ALTER TABLE "clients" DROP COLUMN "entity_kind";
  ALTER TABLE "clients" DROP COLUMN "sector";
  ALTER TABLE "clients" DROP COLUMN "scale";
  ALTER TABLE "clients" DROP COLUMN "impact";
  ALTER TABLE "clients" DROP COLUMN "sort_order";
  ALTER TABLE "clients" DROP COLUMN "verification_notes";
  ALTER TABLE "clients" DROP COLUMN "_status";
  ALTER TABLE "testimonials" DROP COLUMN "external_id";
  ALTER TABLE "testimonials" DROP COLUMN "avatar_id";
  ALTER TABLE "testimonials" DROP COLUMN "sort_order";
  ALTER TABLE "testimonials" DROP COLUMN "verification_notes";
  ALTER TABLE "testimonials" DROP COLUMN "_status";
  ALTER TABLE "faqs" DROP COLUMN "external_id";
  ALTER TABLE "faqs" DROP COLUMN "source_group";
  ALTER TABLE "faqs" DROP COLUMN "verification_status";
  ALTER TABLE "faqs" DROP COLUMN "verification_notes";
  ALTER TABLE "faqs" DROP COLUMN "_status";
  ALTER TABLE "technologies" DROP COLUMN "external_id";
  ALTER TABLE "statistics" DROP COLUMN "external_id";
  ALTER TABLE "statistics" DROP COLUMN "source_section";
  ALTER TABLE "statistics" DROP COLUMN "verification_notes";
  ALTER TABLE "statistics" DROP COLUMN "_status";
  ALTER TABLE "blog_posts" DROP COLUMN "external_id";
  ALTER TABLE "_blog_posts_v" DROP COLUMN "version_external_id";
  ALTER TABLE "video_posts" DROP COLUMN "external_id";
  ALTER TABLE "_video_posts_v" DROP COLUMN "version_external_id";
  ALTER TABLE "authors" DROP COLUMN "external_id";
  ALTER TABLE "authors" DROP COLUMN "verification_notes";
  ALTER TABLE "categories" DROP COLUMN "external_id";
  ALTER TABLE "tags" DROP COLUMN "external_id";
  ALTER TABLE "resources" DROP COLUMN "external_id";
  ALTER TABLE "_resources_v" DROP COLUMN "version_external_id";
  ALTER TABLE "redirects" DROP COLUMN "external_id";
  ALTER TABLE "footer" DROP COLUMN "last_legal_review_label";
  ALTER TABLE "footer" DROP COLUMN "sister_brand_label";
  ALTER TABLE "footer" DROP COLUMN "sister_brand_tagline";
  ALTER TABLE "footer" DROP COLUMN "sister_brand_url";
  ALTER TABLE "footer" DROP COLUMN "sister_brand_verification_status";
  DROP TYPE "public"."enum_media_verification_status";
  DROP TYPE "public"."enum_pages_page_type";
  DROP TYPE "public"."enum_pages_visibility_state";
  DROP TYPE "public"."enum_pages_verification_status";
  DROP TYPE "public"."enum__pages_v_version_page_type";
  DROP TYPE "public"."enum__pages_v_version_visibility_state";
  DROP TYPE "public"."enum__pages_v_version_verification_status";
  DROP TYPE "public"."enum_services_visibility_state";
  DROP TYPE "public"."enum_services_verification_status";
  DROP TYPE "public"."enum__services_v_version_visibility_state";
  DROP TYPE "public"."enum__services_v_version_verification_status";
  DROP TYPE "public"."enum_solutions_visibility_state";
  DROP TYPE "public"."enum_solutions_verification_status";
  DROP TYPE "public"."enum__solutions_v_version_visibility_state";
  DROP TYPE "public"."enum__solutions_v_version_verification_status";
  DROP TYPE "public"."enum_industries_visibility_state";
  DROP TYPE "public"."enum_industries_verification_status";
  DROP TYPE "public"."enum__industries_v_version_visibility_state";
  DROP TYPE "public"."enum__industries_v_version_verification_status";
  DROP TYPE "public"."enum_clients_entity_kind";
  DROP TYPE "public"."enum_clients_status";
  DROP TYPE "public"."enum__clients_v_version_entity_kind";
  DROP TYPE "public"."enum__clients_v_version_verification_status";
  DROP TYPE "public"."enum__clients_v_version_status";
  DROP TYPE "public"."enum_testimonials_status";
  DROP TYPE "public"."enum__testimonials_v_version_verification_status";
  DROP TYPE "public"."enum__testimonials_v_version_status";
  DROP TYPE "public"."enum_faqs_verification_status";
  DROP TYPE "public"."enum_faqs_status";
  DROP TYPE "public"."enum__faqs_v_version_category";
  DROP TYPE "public"."enum__faqs_v_version_verification_status";
  DROP TYPE "public"."enum__faqs_v_version_status";
  DROP TYPE "public"."enum_statistics_status";
  DROP TYPE "public"."enum__statistics_v_version_verification_status";
  DROP TYPE "public"."enum__statistics_v_version_status";
  DROP TYPE "public"."enum_footer_sister_brand_verification_status";
  DROP TYPE "public"."enum_company_information_secondary_emails_verification_status";
  DROP TYPE "public"."enum_company_information_regional_hubs_verification_status";
  DROP TYPE "public"."enum_company_information_sla_commitments_verification_status";`)
}
