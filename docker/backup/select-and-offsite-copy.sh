#!/usr/bin/env bash
#
# select-and-offsite-copy.sh — issue #213.
#
# Thin glue, not backup logic: selects the newest eligible backup artifact
# under $BACKUP_DIR and the newest list of executed erasures, each with its
# verifiable sidecars, then hands them unmodified
# to apps/cms/deploy/backup/offsite-copy.sh (bind-mounted at /scripts, never
# copied/forked). The selection algorithm itself — `find` with `-print0`,
# not a `ls`/glob pipeline — is copied from apps/cms/deploy/backup/
# restore-drill.sh's own `select_backup()`, the ONE place upstream already
# solved "pick the newest eligible artifact" correctly: a `ls -1t
# label_*.dump label_*.dump.age` pipeline breaks under `set -e -o pipefail`
# the moment either glob matches nothing (an unmatched glob is passed to
# `ls` as a literal filename, `ls` exits non-zero for the missing one, and
# pipefail then poisons the whole pipeline's exit status even though `head`
# itself succeeded) — exactly the shape of bug apps/cms/deploy/cron/
# awcms.crontab's own inline one-liner avoids only because that crontab
# entry does NOT run under `set -e`. This script does, so it uses the safe
# algorithm instead of the fragile one.
#
# Env:
#   BACKUP_DIR     default /backup (matches the compose service's own mount).
#   BACKUP_LABEL   default awcms-one — must match backup-postgres.sh's own
#                  BACKUP_LABEL, or nothing will be selected.
set -euo pipefail

die() {
  printf 'select-and-offsite-copy: %s\n' "$*" >&2
  exit 1
}

backup_dir="${BACKUP_DIR:-/backup}"
label="${BACKUP_LABEL:-awcms-one}"

[ -d "$backup_dir" ] || die "BACKUP_DIR does not exist: $backup_dir"

# Prints the newest file of $backup_dir that matches one of the given names.
newest_of() {
  local newest="" newest_mtime=0 candidate mtime
  while IFS= read -r -d '' candidate; do
    mtime="$(stat -c %Y "$candidate" 2>/dev/null || stat -f %m "$candidate" 2>/dev/null)"
    if [ "$mtime" -gt "$newest_mtime" ]; then
      newest="$candidate"
      newest_mtime="$mtime"
    fi
  done < <(find "$backup_dir" -maxdepth 1 -type f \( -name "$1" -o -name "$2" \) -print0)
  printf '%s' "$newest"
}

artifacts=()
add_with_sidecars() {
  local file
  for file in "$1" "$1.sha256" "$1.manifest.json" "$1.manifest.json.hmac"; do
    [ ! -f "$file" ] || artifacts+=("$file")
  done
}

backup="$(newest_of "${label}_*.dump" "${label}_*.dump.age")"
[ -n "$backup" ] ||
  die "no eligible backup found under ${backup_dir} matching ${label}_*.dump or ${label}_*.dump.age"
add_with_sidecars "$backup"

# What to erase again after a restore of that backup. A deployment that does not
# export the list yet still gets its backup copied.
erasures="$(newest_of "${label}_*.erasures.jsonl" "${label}_*.erasures.jsonl.age")"
if [ -n "$erasures" ]; then
  add_with_sidecars "$erasures"
else
  printf 'select-and-offsite-copy: no erasure list under %s; only the backup is copied\n' "$backup_dir" >&2
fi

exec "${OFFSITE_COPY_SCRIPT:-/scripts/offsite-copy.sh}" "${artifacts[@]}"
