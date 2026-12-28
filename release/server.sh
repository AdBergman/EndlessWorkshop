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
# way back is written into the file "undo". Whatever ends the command early, the way back is gone at once, or by the next command when the
# server itself went down. A cut line ends nothing: the work goes on in the background, and the line only shows what it says.
#
# The log of a release is public. So only numbers and words of our own are printed. All other output, such as the log of a site that did not
# start, goes into a file on the server that ends with .private.log.
#
# In ~/ewshop-release on the server are the logs and the file "settings", which a person writes once:
#   DATA=<the folder with game/ and site/>
#   PORT=<where the proxy expects the site>
#   OPTIONS=(<more options for the container, if it needs any>)

# shellcheck disable=SC2329 # commands and ways back are functions that are started by their name
set -euo pipefail

site=ewshop-app
before=ewshop-app-before
last=ewshop-app-backup
old=ewshop-app-neon # never deleted here
user=10001

say() { printf '%4d s  %s\n' "$SECONDS" "$*"; }
stop() { say "STOP. $*"; exit 1; }

# ---------- The way back ----------

# From here on something changes: "change <function> <arguments>" says how to undo it. Each of these functions can run again after a cut.
change() {
  printf '%q ' "$@" > undo.new
  mv undo.new undo
  trap undo EXIT
}

finished() {
  trap - EXIT
  rm undo
}

undo() {
  trap - EXIT
  trap '' INT TERM
  set +e
  if [ -e undo ]; then
    say "Not finished. The way back begins."
    docker logs --tail 2000 "$site" >&2
    # shellcheck source=/dev/null
    if . ./undo; then
      rm undo
      say "Everything is as it was before."
    else
      say "THE SITE IS NOT THERE. Look into the newest private log on the server."
    fi
  fi
  set -e
}

# ---------- Containers ----------

exists() { docker container inspect "$1" > /dev/null 2>&1; }
environment() { docker container inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$1"; }

kind() {
  case "$(environment "$1")" in
    *SITE_DATA_FILE=*) echo new ;;
    *DB_HOST=*) echo old ;;
    *) echo unknown ;;
  esac
}

is() { exists "$1" && [ "$(kind "$1")" = "$2" ]; }

run_new_site() {
  docker run -d --name "$site" -p "$PORT:8080" --restart=unless-stopped --user "$user:$user" \
    --memory=700m --memory-swap=1400m --log-opt max-size=10m --log-opt max-file=3 \
    -v "$DATA/site:/data/site" -v "$DATA/game:/data/game:ro" \
    -e SPRING_PROFILES_ACTIVE=prod -e SITE_DATA_FILE=/data/site/site.sqlite -e GAME_DATA_FILE=/data/game/current.sqlite \
    -e JAVA_OPTS="-Xms256m -Xmx256m -XX:MaxMetaspaceSize=192m -XX:+ExitOnOutOfMemoryError" \
    -e SERVICE_INSTANCE_ID -e OTLP_METRICS_ENABLED="$([ -n "${OTLP_METRICS_URL:-}" ] && echo true || echo false)" \
    -e OTLP_METRICS_URL -e OTLP_AUTH_HEADER "${OPTIONS[@]}" "$IMAGE" >&2
}

# The site from before stands beside, stopped, until the command has finished.
put_beside() {
  docker rename "$site" "$before"
  away_since=$SECONDS
  docker stop "$before" >&2
}

keep() {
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
  if exists "$before"; then
    if is "$site" old; then
      docker stop "$site" >&2
      docker rename "$site" "$old"
    elif exists "$site"; then
      docker rm -f "$site" >&2
    fi
    docker start "$before" >&2
    docker rename "$before" "$site"
  else
    docker start "$site" >&2
  fi
  wait_for_site || return 1
  if is "$site" old && sudo test -s "$DATA/site/site.sqlite"; then
    copy_to_old_site || say "Some builds of the last minutes are only in site.sqlite. The next switch finds them there."
  fi
  return 0
}

# ---------- The builds of the visitors ----------

# CopyBuilds adds what is missing, changes nothing and compares every build. It prints numbers only.
copy() {
  docker run --rm --user "$user:$user" --memory=400m --memory-swap=800m -v "$DATA/site:/data/site" --env-file /dev/stdin \
    --entrypoint java "${IMAGE:-$(image_of_new_site)}" --enable-native-access=ALL-UNNAMED -Xmx256m \
    -Dloader.main=ewshop.build.CopyBuilds -cp app.jar org.springframework.boot.loader.launch.PropertiesLauncher "$1" "$2"
}

# The connection goes from container to container. Nobody sees it.
copy_from_old_site() { environment "$1" | grep '^DB_' | copy neon /data/site/site.sqlite; }
copy_to_old_site() { environment "$site" | grep '^DB_' | copy /data/site/site.sqlite neon; }

image_of_new_site() {
  local container
  for container in "$site" "$before" "$last"; do
    if is "$container" new; then
      docker container inspect -f '{{.Image}}' "$container"
      return
    fi
  done
  return 1
}

# The files of a site.sqlite in one folder: the newest builds can stand in the one that ends with -wal.
files_in() { sudo find "$1" -maxdepth 1 -type f \( -name site.sqlite -o -name 'site.sqlite-*' \) "${@:2}"; }

make_folder() { sudo install -d -o "$user" -g "$user" -m 750 "$@"; }

# ---------- Is the site as it should be? ----------

status() { curl -s -o /dev/null -m 30 -w '%{http_code}' "http://127.0.0.1:$PORT$1" || true; }

wait_for_site() {
  local from=$SECONDS restarts
  restarts=$(docker container inspect -f '{{.RestartCount}}' "$site")
  until [ "$(status /actuator/health)" = 200 ]; do
    if [ "$(docker container inspect -f '{{.RestartCount}}' "$site")" != "$restarts" ]; then
      say "The site ends right after its start."
      return 1
    fi
    if [ $((SECONDS - from)) -ge 180 ]; then
      say "The site does not answer after 180 s."
      return 1
    fi
    sleep 0.5
  done
  say "The site answers $((SECONDS - from)) s after its start. It was away for $((SECONDS - ${away_since:-$from})) s."
}

check_pages() {
  local expected path got failed=0
  while read -r expected path; do
    got=$(status "$path")
    if [ "$got" != "$expected" ]; then
      say "$path answers $got instead of $expected."
      failed=1
    fi
  done << 'END'
200 /api/game/info
200 /api/game/units
200 /api/game/technologies
200 /api/game/heroes
200 /api/game/equipment
200 /api/game/factions
200 /api/game/cities
200 /api/game/quests
200 /api/game/events
200 /api/game/codex
200 /
200 /factions
200 /tech
200 /units
200 /heroes
200 /cities
200 /summary
200 /codex
200 /quests
200 /mods
200 /info
200 /sitemap.xml
200 /encyclopedia/units/archer
301 /encyclopedia/factions/last-lords
404 /encyclopedia/tech/not-a-real-page
404 /codex/Ability_Blossom
404 /v3/api-docs
404 /swagger-ui.html
END
  # A browser that keeps a page asks for files that the next release no longer has.
  if ! curl -s -m 30 -o /dev/null -D - "http://127.0.0.1:$PORT/tech" | grep -i '^cache-control:.*no-cache' > /dev/null; then
    say "Browsers may keep /tech."
    failed=1
  fi
  [ "$failed" = 0 ] && say "Every page and answer is as it should be."
}

save_a_build() {
  local answer link
  answer=$(curl -s -m 30 -H 'Content-Type: application/json' "http://127.0.0.1:$PORT/api/builds" \
    -d '{"name":"Deploy smoke","selectedFaction":"Tahuk","techIds":["stoneworking"]}') || true
  link=$(sed -n 's/.*"uuid":"\([0-9a-f-]*\)".*/\1/p' <<< "$answer")
  if [ -z "$link" ] || [ "$(status "/api/builds/$link")" != 200 ]; then
    say "A new build cannot be saved and opened."
    return 1
  fi
  say "A new build can be saved and opened."
}

open_every_build() {
  sudo setpriv --reuid="$user" --regid="$user" --clear-groups \
    python3 -c "$OPEN_EVERY_BUILD" "$DATA/site/site.sqlite" "http://127.0.0.1:$PORT"
}

is_right() { wait_for_site && check_pages && save_a_build && open_every_build; }

report() {
  local info version left_out
  info=$(curl -s -m 30 "http://127.0.0.1:$PORT/api/game/info")
  version=$(sed -n 's/.*"gameVersion":"\([^"]*\)".*/\1/p' <<< "$info")
  left_out=$(sed -n 's/.*"leftOut":\([0-9]*\).*/\1/p' <<< "$info")
  say "Game version $version. Records and fields that could not be read: $left_out."
  if [ "$left_out" != 0 ]; then echo "::warning::$left_out records or fields of the game data could not be read. The log of the site says which."; fi
  say "Newest nightly backup: $(sudo ls "$DATA/site/backups" | grep '^site-' | sort | tail -n 1 || true)"
  say "Free on the disk: $(df -h --output=avail "$DATA" | tail -n 1 | tr -d ' ')"
}

# ---------- The four commands ----------

switch() {
  if [ -z "${IMAGE:-}" ]; then stop "IMAGE is not given. Nothing has changed."; fi
  sudo test -s "$DATA/game/current.sqlite" || stop "There is no game file. Nothing has changed."
  docker pull -q "$IMAGE" >&2 || stop "The image cannot be fetched. Nothing has changed."
  make_folder "$DATA/site" "$DATA/site/backups"

  if is "$site" unknown; then stop "The container $site is not one of ours. Nothing has changed."; fi
  local from_old_site=no
  if is "$site" old; then
    if exists "$old"; then stop "There are two old sites, $site and $old. Nothing has changed."; fi
    from_old_site=yes
    say "The old site still runs. First copy of the builds:"
    copy_from_old_site "$site" || stop "The builds could not all be copied. Nothing has changed."
  fi
  sudo test -s "$DATA/site/site.sqlite" || stop "There is no site.sqlite, so the site would have no builds. Nothing has changed."

  change undo_switch
  if exists "$site"; then put_beside; fi
  local backup
  backup="$DATA/site/backups/before-$(date -u +%Y-%m-%dT%H-%M-%S)-$(cut -c1-8 <<< "${IMAGE##*:}")"
  make_folder "$backup"
  files_in "$DATA/site" -exec cp -p -t "$backup" {} +
  if [ "$from_old_site" = yes ]; then
    say "The old site has stopped. Copy of the last builds:"
    copy_from_old_site "$before" || stop "The last builds could not all be copied."
  fi
  run_new_site
  is_right || stop "The new site is not as it should be."
  if exists "$before"; then keep; fi
  finished
  say "The new site is there."

  report
  remove_old_images
}

# The five newest stay. Docker refuses to delete one that a container has, also when that container is stopped.
remove_old_images() {
  docker images -q --no-trunc "${IMAGE%:*}" | awk '!seen[$0]++' | tail -n +6 | xargs -r docker rmi >&2 || true
}

back() {
  if is "$site" old; then
    say "The old site runs already."
  else
    exists "$old" || stop "The old site is not here. Nothing has changed."
    change undo_switch
    if exists "$site"; then put_beside; fi
    docker rename "$old" "$site"
    docker start "$site" >&2
    wait_for_site || stop "The old site does not come up."
    if exists "$before"; then keep; fi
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
  change undo_game "$now"
  link_game_file "$file"
  away_since=$SECONDS
  docker restart "$site" >&2
  if ! { wait_for_site && check_pages; }; then stop "The site cannot work with this file."; fi
  finished
  sudo find "$DATA/game" -maxdepth 1 -type f -name '*.sqlite' ! -name "$file" ! -name "$now" -delete
  report
}

undo_restore() {
  local bad=$1 restored
  docker stop "$site" >&2
  if sudo test -d "$bad"; then
    restored="$bad/restored-$(date -u +%H-%M-%S)"
    make_folder "$restored"
    files_in "$DATA/site" -exec mv -t "$restored" {} +
    files_in "$bad" -exec cp -p -t "$DATA/site" {} +
  fi
  docker start "$site" >&2
  wait_for_site
}

restore() {
  local backup=${1:-} bad
  [[ "$backup" =~ ^[0-9A-Za-z][0-9A-Za-z._/-]*\.sqlite$ && "$backup" != *..* ]] || stop "Which backup? Nothing has changed."
  backup="$DATA/site/backups/$backup"
  sudo test -s "$backup" || stop "This backup is not there. Nothing has changed."
  is "$site" new || stop "The new site is not the one that visitors see. Nothing has changed."

  bad="$DATA/site/bad-$(date -u +%Y-%m-%dT%H-%M-%S)"
  change undo_restore "$bad"
  away_since=$SECONDS
  docker stop "$site" >&2
  make_folder "$bad.partial"
  files_in "$DATA/site" -exec cp -p -t "$bad.partial" {} +
  sudo mv "$bad.partial" "$bad"
  files_in "$DATA/site" -delete
  sudo install -o "$user" -g "$user" -m 640 "$backup" "$DATA/site/site.sqlite"
  if sudo test -s "$backup-wal"; then sudo install -o "$user" -g "$user" -m 640 "$backup-wal" "$DATA/site/site.sqlite-wal"; fi
  say "Copy of the builds that the backup does not have:"
  copy "/data/site/${bad##*/}/site.sqlite" /data/site/site.sqlite < /dev/null \
    || say "Not every build of the replaced file is there as it was. That file stays in ${bad##*/}; the checklist says what to do with it."
  docker start "$site" >&2
  is_right || stop "The site cannot work with this backup."
  finished
  report
  say "The replaced file stays in ${bad##*/}."
}

# ---------- Start ----------

main() {
  trap '' HUP
  undo # what a command left behind when the server went down
  rm -f undo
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
  tail -n +1 -f --pid=$! "$log.log"
  wait $!
  exit
}
