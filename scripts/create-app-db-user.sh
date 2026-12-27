#!/bin/bash
# Creates (or updates) the limited database user the web app connects with.
# It can read and write rows but cannot change tables or run server commands.
# Reads DB_NAME, APP_DB_USER and APP_DB_PASSWORD from the given .env file.
set -euo pipefail

set -a
source "${1:-.env}"
set +a
: "${DB_NAME:?}" "${APP_DB_USER:?}" "${APP_DB_PASSWORD:?}"

# the password goes in over stdin, never on a command line
docker exec -i "$DB_NAME" psql -v ON_ERROR_STOP=1 -q -U "$DB_NAME" -d "$DB_NAME" <<SQL
\\set app_user '$APP_DB_USER'
\\set app_password '$APP_DB_PASSWORD'
SELECT format('CREATE ROLE %I', :'app_user')
  WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = :'app_user') \\gexec
ALTER ROLE :"app_user" LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD :'app_password';
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO :"app_user";
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO :"app_user";
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO :"app_user";
REVOKE ALL ON "_prisma_migrations" FROM :"app_user";
-- tables added by future migrations
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO :"app_user";
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO :"app_user";
SQL
echo "Database user '$APP_DB_USER' is ready."
