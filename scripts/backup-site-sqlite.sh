#!/bin/sh
# Nightly backup of the site's database (site.sqlite) on the site server.
#
# Takes a consistent copy with sqlite3's online .backup (safe while the site is running),
# checks it, and keeps only the newest few copies. Needs the sqlite3 command-line tool.
# Install and schedule it as described in docs/backend/site-database-sqlite.md.
#
# Settings (environment variables, all optional):
#   EWSHOP_SITE_DB          database to back up   (default /var/lib/ewshop/data/site.sqlite)
#   EWSHOP_BACKUP_DIR       where copies go       (default /var/lib/ewshop/backups)
#   EWSHOP_BACKUP_KEEP      copies to keep        (default 7)
set -eu

db=${EWSHOP_SITE_DB:-/var/lib/ewshop/data/site.sqlite}
backup_dir=${EWSHOP_BACKUP_DIR:-/var/lib/ewshop/backups}
keep=${EWSHOP_BACKUP_KEEP:-7}

case $keep in
  ''|*[!0-9]*|0) echo "EWSHOP_BACKUP_KEEP must be a positive whole number, got '$keep'" >&2; exit 1 ;;
esac
if [ ! -s "$db" ]; then
  echo "No database to back up at $db" >&2
  exit 1
fi

mkdir -p "$backup_dir"
stamp=$(date -u +%Y%m%d-%H%M%S)
target="$backup_dir/site-$stamp.sqlite"
partial="$target.partial"
rm -f "$partial"

sqlite3 "$db" ".timeout 10000" ".backup '$partial'"
check=$(sqlite3 "$partial" "PRAGMA integrity_check;")
if [ "$check" != "ok" ]; then
  echo "Backup failed its integrity check: $check" >&2
  rm -f "$partial"
  exit 1
fi
mv "$partial" "$target"
echo "Backed up $db to $target"

# Keep the newest $keep copies. Names sort by time, so the oldest come first.
count=$(find "$backup_dir" -maxdepth 1 -type f -name 'site-*.sqlite' | wc -l)
if [ "$count" -gt "$keep" ]; then
  find "$backup_dir" -maxdepth 1 -type f -name 'site-*.sqlite' | sort | head -n "$((count - keep))" |
    while IFS= read -r old; do
      rm -f "$old"
      echo "Removed old backup $old"
    done
fi
