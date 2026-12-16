#!/usr/bin/env bash
# Fail if live DATABASE_URL schema drifts from prisma/schema.prisma.
# Used as pre-deploy gate on main (Neon production) so code never ships ahead of DB.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "error: DATABASE_URL is required (Neon target to check against)." >&2
  echo "hint: local .env = Neon development only — does NOT cover production." >&2
  exit 1
fi

# Log host only (never password). Helps catch wrong-DB mistakes.
host="$(
  node -e '
    try {
      const u = new URL(process.env.DATABASE_URL);
      process.stdout.write(u.hostname);
    } catch {
      process.stdout.write("(unparseable)");
    }
  '
)"
echo "Checking schema sync against host: ${host}"

if [[ "$host" == *"ep-noisy-darkness"* ]]; then
  echo "warn: host looks like Neon *development* (ep-noisy-darkness…)." >&2
  echo "warn: production gate must use Neon *main* (ep-cool-mud…)." >&2
fi

DEPRECATED_LIST="$ROOT/scripts/deprecated-db-columns.txt"

# True when every statement in the diff is `ALTER TABLE "T" DROP COLUMN "C";`
# for a Table.Column listed in scripts/deprecated-db-columns.txt.
only_allowlisted_drops() {
  local sql="$1" line table column found=0
  [[ -f "$DEPRECATED_LIST" ]] || return 1
  while IFS= read -r line; do
    [[ -z "${line// }" || "$line" == --* ]] && continue
    # Prisma CLI info lines share the output with the SQL.
    [[ "$line" == "Loaded Prisma config"* || "$line" == "Prisma config detected"* ]] && continue
    if [[ "$line" =~ ^ALTER\ TABLE\ \"([A-Za-z0-9_]+)\"\ DROP\ COLUMN\ \"([A-Za-z0-9_]+)\"\;$ ]]; then
      table="${BASH_REMATCH[1]}"; column="${BASH_REMATCH[2]}"
      grep -qxF "${table}.${column}" "$DEPRECATED_LIST" || return 1
      found=1
    else
      return 1
    fi
  done <"$sql"
  [[ "$found" == 1 ]]
}

tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT

set +e
npx prisma migrate diff \
  --from-url "$DATABASE_URL" \
  --to-schema-datamodel prisma/schema.prisma \
  --script \
  --exit-code >"$tmp" 2>&1
code=$?
set -e

case "$code" in
  0)
    echo "OK: database matches prisma/schema.prisma"
    exit 0
    ;;
  2)
    # Expand/contract: a column removed from the schema but still read by the
    # build currently live can stay in the DB until post-deploy-contract.sh drops
    # it. Tolerate drift made ONLY of drops of allowlisted columns, unless strict.
    if [[ "${SCHEMA_SYNC_STRICT:-0}" != "1" ]] && only_allowlisted_drops "$tmp"; then
      echo "OK (pending contract): only deprecated columns left to drop after deploy:"
      grep -E '^ALTER TABLE' "$tmp" | sed 's/^/  /'
      exit 0
    fi
    echo "FAIL: schema drift — database is behind (or ahead of) prisma/schema.prisma" >&2
    echo "---- SQL that would bring DB → schema ----" >&2
    cat "$tmp" >&2
    echo "------------------------------------------" >&2
    echo "Before release: prisma db push against Neon main DIRECT URL (not pooler, not local .env)." >&2
    echo "See DEPLOY.md § Schema drift / wrong DB." >&2
    exit 1
    ;;
  *)
    echo "FAIL: prisma migrate diff errored (exit ${code})" >&2
    cat "$tmp" >&2
    exit 1
    ;;
esac
