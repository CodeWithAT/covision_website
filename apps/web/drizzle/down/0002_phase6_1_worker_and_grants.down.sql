DROP INDEX IF EXISTS "notification_outbox_processing_idx";
DROP INDEX IF EXISTS "worker_heartbeats_updated_idx";
DROP TABLE IF EXISTS "worker_heartbeats" CASCADE;
