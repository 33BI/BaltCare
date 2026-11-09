#!/usr/bin/env bash
set -euo pipefail

service="${POSTGRES_SERVICE:-postgres}"
db_user="${POSTGRES_USER:-baltcare}"
source_db="${POSTGRES_DB:-baltcare}"
restore_db="${source_db}_restore_check"
dump_file="$(mktemp)"
tables=(user doctor clinic service appointment review notification insurer audit_log)

psql_in() {
  docker compose exec -T "$service" psql -U "$db_user" -d "$1" -tA -c "$2"
}

cleanup() {
  rm -f "$dump_file"
  docker compose exec -T "$service" psql -U "$db_user" -d postgres -c "drop database if exists ${restore_db}" >/dev/null
}
trap cleanup EXIT

docker compose exec -T "$service" pg_dump -U "$db_user" -Fc "$source_db" >"$dump_file"
echo "dump size: $(wc -c <"$dump_file") bytes"

docker compose exec -T "$service" psql -U "$db_user" -d postgres -c "drop database if exists ${restore_db}" >/dev/null
docker compose exec -T "$service" psql -U "$db_user" -d postgres -c "create database ${restore_db}" >/dev/null
docker compose exec -T "$service" pg_restore -U "$db_user" -d "$restore_db" --no-owner <"$dump_file"

status=0
for table in "${tables[@]}"; do
  original="$(psql_in "$source_db" "select count(*) from \"${table}\"")"
  restored="$(psql_in "$restore_db" "select count(*) from \"${table}\"")"
  if [ "$original" = "$restored" ]; then
    echo "ok   ${table}: ${restored}"
  else
    echo "FAIL ${table}: source ${original}, restored ${restored}"
    status=1
  fi
done

constraints="$(psql_in "$restore_db" "select count(*) from pg_constraint where contype = 'x'")"
echo "exclusion constraints restored: ${constraints}"
if [ "$constraints" -lt 2 ]; then
  echo "FAIL exclusion constraints missing"
  status=1
fi

exit "$status"
