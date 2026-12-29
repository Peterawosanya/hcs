#!/usr/bin/env bash
# Run on a separate backup worker with libpq credentials and an age public recipient.
set -euo pipefail
umask 077
: "${PGHOST:?set PGHOST}" "${PGDATABASE:?set PGDATABASE}" "${PGSSLROOTCERT:?set PGSSLROOTCERT}"
: "${HCS_BACKUP_DIR:?private backup directory}" "${HCS_BACKUP_RECIPIENT:?age public recipient}"
export PGSSLMODE=verify-full
dest="$(mktemp -d "$HCS_BACKUP_DIR/heritage-$(date -u +%Y%m%dT%H%M%SZ)-XXXXXXXX")"
pg_dump --no-password --format=custom --no-owner --no-acl |
  age -r "$HCS_BACKUP_RECIPIENT" -o "$dest/backup.partial"
mv "$dest/backup.partial" "$dest/backup.dump.age"
(cd "$dest" && sha256sum backup.dump.age > SHA256SUMS)
printf 'Backup complete %s\n' "$dest"