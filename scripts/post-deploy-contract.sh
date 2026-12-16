#!/usr/bin/env bash
# Post-deploy "contract" step: drop columns listed in scripts/deprecated-db-columns.txt
# once the new build (which no longer reads them) is live. Idempotent (IF EXISTS).
# Then re-runs the schema gate in strict mode: DB must now match prisma/schema.prisma.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "error: DATABASE_URL is required (Neon target to contract)." >&2
  exit 1
fi

LIST="$ROOT/scripts/deprecated-db-columns.txt"
sql=""
while IFS= read -r line; do
  [[ -z "${line// }" || "$line" == \#* ]] && continue
  if [[ ! "$line" =~ ^([A-Za-z0-9_]+)\.([A-Za-z0-9_]+)$ ]]; then
    echo "error: bad entry in deprecated-db-columns.txt: $line" >&2
    exit 1
  fi
  sql+="ALTER TABLE \"${BASH_REMATCH[1]}\" DROP COLUMN IF EXISTS \"${BASH_REMATCH[2]}\";"$'\n'
done <"$LIST"

if [[ -z "$sql" ]]; then
  echo "Nothing to contract."
else
  echo "Dropping deprecated columns:"
  printf '%s' "$sql" | sed 's/^/  /'
  printf '%s' "$sql" | npx prisma db execute --stdin --url "$DATABASE_URL"
fi

SCHEMA_SYNC_STRICT=1 bash scripts/check-schema-sync.sh
