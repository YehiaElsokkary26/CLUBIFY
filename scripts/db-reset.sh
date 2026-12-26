#!/usr/bin/env bash
# Re-creates the CLUBIFY tables in the local Supabase (supabase/local) and
# loads the seed data. Everything in the public schema is dropped first.
# If DEMO_PASSWORD is set, the demo accounts are then created through
# Supabase Auth (scripts/create-demo-accounts.mjs).
# Usage: DEMO_PASSWORD=... npm run db:reset
set -euo pipefail
cd "$(dirname "$0")/.."

COMPOSE="docker compose -f supabase/local/docker-compose.yml"
PSQL="$COMPOSE exec -T db psql -U postgres -d postgres -v ON_ERROR_STOP=1 -q"

echo "Waiting for the database..."
for _ in $(seq 1 60); do
  if $COMPOSE exec -T db pg_isready -U postgres -h localhost >/dev/null 2>&1; then break; fi
  sleep 1
done

# roles.sql only runs for a new database, so set this here for older ones
$COMPOSE exec -T db psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1 -qc \
  "ALTER USER supabase_storage_admin WITH PASSWORD 'postgres'"

echo "Waiting for Storage to create its tables..."
for _ in $(seq 1 60); do
  if $PSQL -tAc "select 1 from information_schema.columns where table_schema='storage' and table_name='buckets' and column_name='allowed_mime_types'" 2>/dev/null | grep -q 1; then break; fi
  sleep 1
done

echo "Waiting for Auth to create its tables..."
for _ in $(seq 1 60); do
  if $PSQL -tAc "select to_regclass('auth.identities') is not null" 2>/dev/null | grep -q t; then break; fi
  sleep 1
done

echo "Dropping old data..."
$PSQL <<'SQL'
DELETE FROM auth.users;
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON SCHEMA public TO postgres, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES    TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;
SQL

for f in supabase/migrations/*.sql; do
  echo "Applying $f"
  { echo "SET client_min_messages = warning;"; cat "$f"; } | $PSQL -f -
done

echo "Loading supabase/seed.sql"
{ echo "SET client_min_messages = warning;"; cat supabase/seed.sql; } | $PSQL -f -

# Pick up gateway settings added since the gateway was started
$COMPOSE exec -T gateway nginx -s reload >/dev/null 2>&1 || true

# Tell the REST API to reload the schema
$PSQL -c "NOTIFY pgrst, 'reload schema';"

if [ -n "${DEMO_PASSWORD:-}" ]; then
  echo "Creating demo accounts..."
  node --experimental-strip-types scripts/create-demo-accounts.mjs
else
  echo "No DEMO_PASSWORD set, so no demo accounts were created."
  echo "Run: DEMO_PASSWORD=... npm run db:demo-accounts"
fi
echo "Done."
