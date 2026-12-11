#!/usr/bin/env bash
# Runs the migration, seed and database tests against a throwaway local
# Postgres (15+). Needs the Postgres server binaries (initdb, pg_ctl).
# Usage: bash scripts/test-db.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGBIN="${PGBIN:-$(dirname "$(command -v initdb 2>/dev/null || ls /usr/lib/postgresql/*/bin/initdb | tail -1)")}"
DATA="$(mktemp -d)"
PORT="${PGPORT_TEST:-54329}"
AS=""
if [ "$(id -u)" = "0" ]; then AS="runuser -u postgres --"; chown postgres "$DATA"; fi

cleanup() { $AS "$PGBIN/pg_ctl" -D "$DATA" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DATA"; }
trap cleanup EXIT

$AS "$PGBIN/initdb" -D "$DATA" -U postgres --auth=trust >/dev/null
$AS "$PGBIN/pg_ctl" -D "$DATA" -o "-p $PORT -k $DATA -c listen_addresses=''" -l "$DATA/log" -w start >/dev/null

PSQL=(psql -h "$DATA" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -f "$ROOT/tests/db/supabase-stubs.sql"
export PGOPTIONS="-c client_min_messages=warning"
"${PSQL[@]}" -f "$ROOT/supabase/migrations/0001_init.sql"
"${PSQL[@]}" -f "$ROOT/supabase/migrations/0001_init.sql"   # migration must be re-runnable
"${PSQL[@]}" -f "$ROOT/supabase/migrations/0002_snack_range.sql"
"${PSQL[@]}" -f "$ROOT/supabase/migrations/0002_snack_range.sql"
"${PSQL[@]}" -f "$ROOT/supabase/migrations/0003_pack_options.sql"
"${PSQL[@]}" -f "$ROOT/supabase/migrations/0003_pack_options.sql"
"${PSQL[@]}" -f "$ROOT/supabase/migrations/0004_makhana.sql"
"${PSQL[@]}" -f "$ROOT/supabase/migrations/0004_makhana.sql"
"${PSQL[@]}" -f "$ROOT/supabase/seed.sql"
"${PSQL[@]}" -f "$ROOT/supabase/seed.sql"   # seed must be re-runnable
PGOPTIONS="" "${PSQL[@]}" -f "$ROOT/tests/db/rls.test.sql" 2>&1 | sed 's/^psql:[^ ]* NOTICE:  /  /'
