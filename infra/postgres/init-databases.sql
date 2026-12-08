-- Isolated PostgreSQL databases and least-privilege roles for CoVision Phase 2 POC
-- Runs automatically on first PostgreSQL container initialization (/docker-entrypoint-initdb.d)

CREATE ROLE cms_role WITH LOGIN PASSWORD 'cms_poc_dev_password_2026';
CREATE DATABASE covision_cms OWNER cms_role;

CREATE ROLE app_role WITH LOGIN PASSWORD 'app_poc_dev_password_2026';
CREATE DATABASE covision_app OWNER app_role;

REVOKE ALL ON DATABASE covision_cms FROM PUBLIC;
REVOKE ALL ON DATABASE covision_app FROM PUBLIC;

GRANT ALL PRIVILEGES ON DATABASE covision_cms TO cms_role;
GRANT ALL PRIVILEGES ON DATABASE covision_app TO app_role;

\connect covision_cms
GRANT ALL ON SCHEMA public TO cms_role;

\connect covision_app
GRANT ALL ON SCHEMA public TO app_role;
