#!/usr/bin/env bash
# Use a dedicated isolated cluster and an empty disposable database only.
set -euo pipefail
: "${PGHOST:?isolated test host}" "${PGDATABASE:?empty drill database}" "${PGSSLROOTCERT:?CA file}"
: "${HCS_RESTORE_IDENTITY:?age private identity path}" "${1:?backup directory}"
[[ "$PGDATABASE" =~ ^heritage_drill_[a-zA-Z0-9_]+$ ]] || exit 2
export PGSSLMODE=verify-full
cd "$1"
sha256sum --check SHA256SUMS
[[ "$(psql -XwAtc "SELECT count(*) FROM pg_tables WHERE schemaname='public'")" == 0 ]] || exit 3
age -d -i "$HCS_RESTORE_IDENTITY" backup.dump.age |
  pg_restore --no-password --no-owner --no-acl --single-transaction --dbname="$PGDATABASE"
psql -Xw -v ON_ERROR_STOP=1 -c "SELECT count(*) FROM hcs_users" -c "SELECT count(*) FROM hcs_profiles" -c "SELECT count(*) FROM hcs_audit"