#!/usr/bin/env bash
# Everything that a release does on the server. on-server.sh sends this file there and starts it, for the workflow "Build & Deploy EWShop",
# for a person and for the practice server alike.
#
#   switch                  put the image $IMAGE in the place of the site that runs now
#   back                    put the old site with its Neon database in the place of the new one
#   game <file> [<sha256>]  let the site read this file of the folder game/. With a hash, the file was just sent and is checked first
#   restore <backup>        put a backup of the folder site/backups/ in the place of site.sqlite, with every newer build
#
# Visitors see the container ewshop-app. While a command works, the one from before is called ewshop-app-before. Before the first change, the
# way back is written into the file "undo". Whatever ends the command early, the way back is gone at once. A cut line ends nothing: the work
# goes on in the background, and the line only shows what it says. "kill $(cat ewshop-release/pid)" on the server ends it, with the way back.
#
# When the server itself goes down, Docker starts the container with the rule "always" again. That is the one that visitors saw last with all
# checks passed. The next command first finishes the way back, and does nothing else as long as that does not work.
#
# The log of a release is public. So only numbers and words of our own are printed. All other output, such as the log of a site that did not
# start, goes into a file on the server that ends with .private.log.
#
# In ~/ewshop-release on the server are the logs and the file "settings", which a person writes once:
#   DATA=<the folder with game/ and site/>
#   PORT=<where the proxy expects the site>
#   OPTIONS=(<more options for the container, if it needs any>)
# "copied" in the same folder says which run of the old site had all its builds copied after its end.

# shellcheck disable=SC2329 # commands and ways back are functions that are started by their name
set -euo pipefail

site=ewshop-app
before=ewshop-app-before
last=ewshop-app-backup
old=ewshop-app-neon # never deleted here
copier=ewshop-copy
user=10001

say() { printf '%4d s  %s\n' "$SECONDS" "$*"; }
stop() { say "STOP. $*"; exit 1; }

# Nothing waits for Docker without end. A command that needs more than a minute says so: limit=600 docker …
docker() { timeout -k 10 "${limit:-60}" docker "$@"; }

# ---------- The way back ----------

# From here on something changes: "change <function> <arguments>" says how to undo it. Each of these functions can run again after a cut.
change() {
  printf '%q ' "$@" > undo.new
  sync undo.new
  mv undo.new undo
  sync .
  trap undo EXIT
}

finished() {
  trap - EXIT
  rm undo
}

# The way back ends at the first thing that does not work. Then it stays written down for the next command.
undo() {
  trap - EXIT
  trap '' INT TERM
  set +e
  if [ -e undo ]; then
    say "Not finished. The way back begins."
    docker logs --tail 2000 "$site" >&2
    # shellcheck source=/dev/null
    (set -e; patient=yes; . ./undo)
    local failed=$?
    if [ "$failed" = 0 ]; then
      rm undo
      say "The way back is done. Visitors see the $(kind "$site") site."
    elif [ "$(status /actuator/health)" = 200 ]; then
      say "THE WAY BACK DID NOT WORK TO ITS END. A site answers. Look into the newest private log on the server, then run the command again."
    else
      say "THE WAY BACK DID NOT WORK, THE SITE IS NOT THERE. Look into the newest private log on the server, then run the command again."
    fi
  fi
  set -e
  trap - INT TERM
}

# ---------- Containers ----------

# "Docker does not answer" is never taken for "it is not there".
exists() {
  local names
  names=$(docker ps -a --format '{{.Names}}') || stop "Docker does not answer."
  grep -qx "$1" <<< "$names"
}

environment() { docker container inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$1"; }

kind() {
  local settings
  settings=$(environment "$1") || return 1
  case "$settings" in
    *SITE_DATA_FILE=*) echo new ;;
    *DB_HOST=*) echo old ;;
    *) echo unknown ;;
  esac
}

is() {
  local kind
  exists "$1" || return 1
  kind=$(kind "$1") || stop "Docker does not answer."
  [ "$kind" = "$2" ]
}

# A new site without its file would begin an empty one, and nobody would notice that the builds are gone.
start() {
  if is "$1" new && ! sudo test -s "$DATA/site/site.sqlite"; then stop "There is no site.sqlite, so the new site is not started."; fi
  docker start "$1" >&2
}

run_new_site() {
  docker run -d --name "$site" -p "$PORT:8080" --restart=no --user "$user:$user" \
    --memory=700m --memory-swap=1400m --log-opt max-size=10m --log-opt max-file=3 \
    -v "$DATA/site:/data/site" -v "$DATA/game:/data/game:ro" \
    -e SPRING_PROFILES_ACTIVE=prod -e SITE_DATA_FILE=/data/site/site.sqlite -e GAME_DATA_FILE=/data/game/current.sqlite \
    -e JAVA_OPTS="-Xms256m -Xmx256m -XX:MaxMetaspaceSize=192m -XX:+ExitOnOutOfMemoryError" \
    -e SERVICE_INSTANCE_ID -e OTLP_METRICS_ENABLED="$([ -n "${OTLP_METRICS_URL:-}" ] && echo true || echo false)" \
    -e OTLP_METRICS_URL -e OTLP_AUTH_HEADER "${OPTIONS[@]}" "$IMAGE" >&2
}

# The site from before stands beside, stopped, until the command has finished.
put_beside() {
  docker update --restart=always "$site" >&2
  docker rename "$site" "$before"
  away_since=$SECONDS
  docker stop "$before" >&2
}

# Now the new one is right. For a moment both have the rule, and then only one of them gets the port: better than none.
settle() {
  docker update --restart=always "$site" >&2
  if ! exists "$before"; then return; fi
  docker update --restart=no "$before" >&2
  case "$(kind "$before")" in
    old) docker rename "$before" "$old" ;;
    new)
      if exists "$last"; then docker rm -f "$last" >&2; fi
      docker rename "$before" "$last"
      ;;
    *) return 1 ;;
  esac
}

undo_switch() {
  if [ -z "${IMAGE:-}" ]; then stop "IMAGE is not given. Nothing has changed."; fi
  sudo test -s "$DATA/game/current.sqlite" || stop "There is no game file. Nothing has changed."
  [ "$(df -m --output=avail "$DATA" | tail -n 1)" -ge 2000 ] || stop "Less than 2 GB are free on the disk. Nothing has changed."
  limit=600 docker pull -q "$IMAGE" >&2 || stop "The image cannot be fetched. Nothing has changed."
  make_folder "$DATA/site" "$DATA/site/backups"

  if is "$site" unknown; then stop "The container $site is not one of ours. Nothing has changed."; fi
  local from_old_site=no
  if is "$site" old; then
    if exists "$old"; then stop "There are two old sites, $site and $old. The checklist says what to do. Nothing has changed."; fi
    from_old_site=yes
    say "The old site still runs. First copy of the builds:"
    copy_from_old_site "$site" || stop "The builds could not all be copied. Nothing has changed."
  elif exists "$old"; then
    last_copy_from_old_site "$old"
  elif [ ! -s copied ]; then
    stop "There is no old site here, and nothing says that all its builds were copied. Nothing has changed."
  fi
  sudo test -s "$DATA/site/site.sqlite" || stop "There is no site.sqlite, so the site would have no builds. Nothing has changed."

  change undo_switch
  if exists "$site"; then put_beside; fi
  local backup
  backup="$DATA/site/backups/before-$(date -u +%Y-%m-%dT%H-%M-%S)-$(cut -c1-8 <<< "${IMAGE##*:}")"
  make_folder "$backup"
  files_in "$DATA/site" -exec cp -p -t "$backup" {} +
  if [ "$from_old_site" = yes ]; then last_copy_from_old_site "$before"; fi
  run_new_site
  is_right || stop "The new site is not as it should be."
  settle
  finished
  say "The new site is there."

  report
  remove_old_images
}

# The five newest stay. Docker refuses to delete one that a container has, also when that container is stopped.
remove_old_images() {
  docker images -q --no-trunc "${IMAGE%:*}" | awk '!seen[$0]++' | tail -n +6 | xargs -r timeout 60 docker rmi >&2 || true
}

back() {
  if is "$site" old; then
    say "The old site runs already."
  else
    exists "$old" || stop "The old site is not here. Nothing has changed."
    change undo_switch
    if exists "$site"; then put_beside; fi
    docker rename "$old" "$site"
    start "$site"
    wait_for_site || stop "The old site does not come up."
    settle
    finished
    say "The old site is there."
  fi
  say "Copy of the builds that were saved on the new site:"
  copy_to_old_site || stop "The old site is there, but not with every build. They are safe in site.sqlite. Try \"back\" again."
}

link_game_file() {
  sudo ln -sfn "$1" "$DATA/game/current.new"
  sudo mv -T "$DATA/game/current.new" "$DATA/game/current.sqlite"
}

undo_game() {
  link_game_file "$1"
  docker restart "$site" >&2
  wait_for_site
}

game() {
  local file=${1:-} hash=${2:-} now
  [[ "$file" =~ ^[0-9A-Za-z][0-9A-Za-z._-]*\.sqlite$ && "$file" != current.sqlite ]] || stop "Which file? Nothing has changed."
  sudo install -d "$DATA/game"
  if [ -n "$hash" ] && ! sudo test -e "$DATA/game/$file"; then
    [ "$(sha256sum "$file.partial" | cut -d' ' -f1)" = "$hash" ] || stop "The file did not arrive whole. Nothing has changed."
    sudo install -m 644 "$file.partial" "$DATA/game/$file.partial"
    sudo mv "$DATA/game/$file.partial" "$DATA/game/$file"
  fi
  rm -f "$file.partial"
  sudo test -s "$DATA/game/$file" || stop "This file is not in the folder game/. Nothing has changed."

  now=$(sudo readlink "$DATA/game/current.sqlite" || true)
  if [ "$now" = "$file" ]; then
    say "The site reads this file already. Nothing has changed."
    return
  fi
  if ! is "$site" new; then
    link_game_file "$file"
    say "The file is ready for the next switch. The site that runs now does not read it."
    return
  fi
  if [ -z "$now" ]; then stop "current.sqlite in the folder game/ is not a link, so there would be no way back. Nothing has changed."; fi
  change undo_game "$now"
  link_game_file "$file"
  away_since=$SECONDS
  docker restart "$site" >&2
  if ! { wait_for_site && check_pages; }; then stop "The site cannot work with this file."; fi
  finished
  sudo find "$DATA/game" -maxdepth 1 -type f -name '*.sqlite' ! -name "$file" ! -name "$now" -delete
  report
}

# The replaced file comes back, with every build that was saved on the restored one meanwhile.
undo_restore() {
  local bad=$1
  docker stop "$site" >&2
  if sudo test -d "$bad"; then
    if ! sudo test -d "$bad/restored"; then copy_files "$DATA/site" "$bad/restored"; fi
    files_in "$DATA/site" -delete
    files_in "$bad" -exec cp -p -t "$DATA/site" {} +
    copy "/data/site/${bad##*/}/restored/site.sqlite" /data/site/site.sqlite < /dev/null \
      || say "Not every build that was saved on the restored site could be copied back. They are in ${bad##*/}/restored."
    sync
    sudo mv "$bad" "$bad-undone"
  fi
  start "$site"
  docker update --restart=always "$site" >&2
  wait_for_site
}

# The folder is there with all files, or not at all.
copy_files() {
  sudo rm -rf "$2.partial"
  make_folder "$2.partial"
  files_in "$1" -exec cp -p -t "$2.partial" {} +
  sync
  sudo mv "$2.partial" "$2"
}

# The replaced file is always kept. Docker must not start the site between two files, so after a crash in here the next command brings it back.
restore() {
  local backup=${1:-} bad new=$DATA/site/restoring complete=yes
  [[ "$backup" =~ ^[0-9A-Za-z][0-9A-Za-z._/-]*\.sqlite$ && "$backup" != *..* ]] || stop "Which backup? Nothing has changed."
  backup="$DATA/site/backups/$backup"
  sudo test -s "$backup" || stop "This backup is not there. Nothing has changed."
  is "$site" new || stop "The new site is not the one that visitors see. Nothing has changed."
  sudo rm -rf "$new"
  make_folder "$new"
  sudo install -o "$user" -g "$user" -m 640 "$backup" "$new/site.sqlite"
  if sudo test -s "$backup-wal"; then sudo install -o "$user" -g "$user" -m 640 "$backup-wal" "$new/site.sqlite-wal"; fi

  bad="$DATA/site/bad-$(date -u +%Y-%m-%dT%H-%M-%S)"
  change undo_restore "$bad"
  away_since=$SECONDS
  docker update --restart=no "$site" >&2
  docker stop "$site" >&2
  say "The site has stopped. Copy of the builds that the backup does not have:"
  copy /data/site/site.sqlite /data/site/restoring/site.sqlite < /dev/null || complete=no
  [ "$(files_in "$new" | wc -l)" = 1 ] || stop "This backup cannot be used."

  copy_files "$DATA/site" "$bad"
  files_in "$DATA/site" -delete
  sudo mv "$new/site.sqlite" "$DATA/site/site.sqlite"
  sync
  start "$site"
  is_right || stop "The site cannot work with this backup."
  docker update --restart=always "$site" >&2
  finished
  report
  say "The replaced file stays in ${bad##*/}."
  [ "$complete" = yes ] || stop "The site runs with the backup, but builds of the replaced file are missing. The checklist says what to do."
}

# ---------- Start ----------

main() {
  trap '' HUP
  undo # what a command left behind when the server went down
  if [ -e undo ]; then stop "Nothing new begins before the way back has worked."; fi
  if exists "$before"; then stop "The container $before is left over, and no way back is written down. A person has to look."; fi
  "$@"
}

# In braces, because bash reads this file from the line: a line that is cut before the end starts nothing.
{
  case "${1:-}" in switch | back | game | restore) ;; *) echo "switch, back, game <file> or restore <backup>?"; exit 2 ;; esac
  mkdir -p ~/ewshop-release
  cd ~/ewshop-release
  if [ ! -f settings ]; then echo "The file ewshop-release/settings is not there. Nothing has changed."; exit 1; fi
  OPTIONS=()
  # shellcheck source=/dev/null
  . ./settings
  exec 9> lock
  if ! flock -n 9; then echo "Another command still works on the server. It writes ewshop-release/last.log."; exit 1; fi
  log="$(date -u +%Y-%m-%dT%H-%M-%S)-$1"
  : > "$log.log"
  ln -sfn "$log.log" last.log
  (umask 077; : > "$log.private.log")
  main "$@" > "$log.log" 2>> "$log.private.log" < /dev/null &
  echo $! > pid
  tail -n +1 -f --pid=$! "$log.log"
  wait $!
  exit
}
