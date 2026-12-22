CREATE TABLE "analytics_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_name" varchar(64) NOT NULL,
	"page_path" varchar(160) DEFAULT '/' NOT NULL,
	"intent" varchar(48),
	"product_slug" varchar(96),
	"service_slug" varchar(96),
	"category" varchar(64),
	"metric_name" varchar(16),
	"metric_value" double precision,
	"metric_rating" varchar(24),
	"cta_location" varchar(80),
	"replayed" boolean DEFAULT false NOT NULL,
	"dedupe_key" varchar(120),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "analytics_events_name_created_idx" ON "analytics_events" USING btree ("event_name","created_at");--> statement-breakpoint
CREATE INDEX "analytics_events_path_created_idx" ON "analytics_events" USING btree ("page_path","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "analytics_events_name_dedupe_uidx" ON "analytics_events" USING btree ("event_name","dedupe_key") WHERE "analytics_events"."dedupe_key" IS NOT NULL;--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_role') THEN
    EXECUTE 'GRANT USAGE ON SCHEMA public TO app_role';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "analytics_events" TO app_role';
    EXECUTE 'REVOKE ALL ON TABLE "analytics_events" FROM PUBLIC';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "analytics_events" TO app_role';
  END IF;
END $$;