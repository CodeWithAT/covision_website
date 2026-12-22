CREATE TABLE "worker_heartbeats" (
	"worker_id" varchar(120) PRIMARY KEY NOT NULL,
	"hostname" varchar(160) NOT NULL,
	"pid" integer NOT NULL,
	"status" varchar(24) DEFAULT 'running' NOT NULL,
	"provider_mode" varchar(48) NOT NULL,
	"poll_interval_ms" integer NOT NULL,
	"batch_size" integer NOT NULL,
	"last_poll_at" timestamp with time zone,
	"last_success_at" timestamp with time zone,
	"batches_processed" integer DEFAULT 0 NOT NULL,
	"claimed_total" integer DEFAULT 0 NOT NULL,
	"sent_total" integer DEFAULT 0 NOT NULL,
	"retried_total" integer DEFAULT 0 NOT NULL,
	"dead_lettered_total" integer DEFAULT 0 NOT NULL,
	"consecutive_errors" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "worker_heartbeats_status_chk" CHECK ("worker_heartbeats"."status" IN ('running', 'degraded', 'stopped'))
);
--> statement-breakpoint
CREATE INDEX "worker_heartbeats_updated_idx" ON "worker_heartbeats" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "notification_outbox_processing_idx" ON "notification_outbox" USING btree ("status","updated_at");--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_role') THEN
    EXECUTE 'GRANT USAGE ON SCHEMA public TO app_role';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_role';
    EXECUTE 'GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_role';
    EXECUTE 'REVOKE ALL ON TABLE "lead_notes", "worker_heartbeats" FROM PUBLIC';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "lead_notes", "worker_heartbeats" TO app_role';
  END IF;
END $$;
