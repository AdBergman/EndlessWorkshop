#!/usr/bin/env bash
# Everything that a release does on the server. on-server.sh sends this file there and starts it, for the workflow "Build & Deploy EWShop",
# for a person and for the practice server alike.
#
#   switch                  put the image $IMAGE in the place of the site that runs now. After a crash, without IMAGE: only finish the way back
#   back                    put the old site with its Neon database in the place of the new one
#   game <file> [<sha256>]  let the site read this file of the folder game/. With a hash, the file was just sent and is checked first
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
#   DATA=<the folder with game/>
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
    patient=yes
    # shellcheck source=/dev/null
    (set -e; . ./undo)
    local failed=$?
    patient=
    if [ "$failed" = 0 ]; then
      rm undo
      if [ "$(status /actuator/health)" = 200 ]; then
        say "The way back is done. Visitors see the $(kind "$site") site."
      else
        say "The way back is done, BUT THE SITE FROM BEFORE DOES NOT ANSWER EITHER. The checklist says what to do."
      fi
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
    *GAME_DATA_FILE=*) echo new ;;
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

# MALLOC_ARENA_MAX: without it Linux keeps memory aside for many threads, 90 MB more under load (measured 2026-12-28).
run_new_site() {
  docker run -d --name "$site" -p "$PORT:8080" --restart=no --user "$user:$user" \
    --memory=700m --memory-swap=1400m --log-opt max-size=10m --log-opt max-file=3 \
    -v "$DATA/game:/data/game:ro" -e SPRING_PROFILES_ACTIVE=prod -e GAME_DATA_FILE=/data/game/current.sqlite \
    -e JAVA_OPTS="-Xms256m -Xmx256m -XX:MaxMetaspaceSize=192m -XX:+ExitOnOutOfMemoryError" -e MALLOC_ARENA_MAX=2 \
    -e SERVICE_INSTANCE_ID -e OTLP_METRICS_ENABLED="$([ -n "${OTLP_METRICS_URL:-}" ] && echo true || echo false)" \
    -e OTLP_METRICS_URL -e OTLP_AUTH_HEADER "${OPTIONS[@]}" "$IMAGE" >&2
}

# The site from before stands beside, stopped, until the command has finished.
put_beside() {
  docker update --restart=always "$site" >&2
  docker rename "$site" "$before"
  away_since=$SECONDS
  docker stop "$before" >&2
  say "The site from before has stopped."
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
  if exists "$before"; then
    if is "$site" old; then
      docker update --restart=no "$site" >&2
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
  docker update --restart=always "$site" >&2
  wait_for_site_from_before
}

# ---------- Is the site as it should be? ----------

status() { curl -s -o /dev/null -m 30 -w '%{http_code}' "http://127.0.0.1:$PORT$1" || true; }

# How often Docker has started the site again by itself, or nothing when it does not run.
life() { docker container inspect -f '{{if .State.Running}}{{.RestartCount}}{{end}}' "$site"; }

wait_for_site() {
  local from=$SECONDS first now
  first=$(life)
  until [ "$(status /actuator/health)" = 200 ]; do
    now=$(life)
    # On the way back there is nothing better than to wait for the next start.
    if [ -z "${patient:-}" ] && [[ -z "$now" || "$now" != "$first" ]]; then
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

# It may have been broken before. That is no fault of the way back, and must not hold up the command that repairs it.
wait_for_site_from_before() { wait_for_site || say "The site from before does not answer."; }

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

is_right() { wait_for_site && check_pages; }

report() {
  local info version left_out
  info=$(curl -s -m 30 "http://127.0.0.1:$PORT/api/game/info") || true
  version=$(sed -n 's/.*"gameVersion":"\([^"]*\)".*/\1/p' <<< "$info")
  left_out=$(sed -n 's/.*"leftOut":\([0-9]*\).*/\1/p' <<< "$info")
  say "Game version $version. Records and fields that could not be read: $left_out."
  if [ "$left_out" != 0 ]; then echo "::warning::$left_out records or fields of the game data could not be read. The log of the site says which."; fi
  say "Free on the disk: $(df -h --output=avail "$DATA" | tail -n 1 | tr -d ' ')"
}

# ---------- The three commands ----------

switch() {
  if [ -z "${IMAGE:-}" ]; then stop "IMAGE is not given. Nothing has changed."; fi
  sudo test -s "$DATA/game/current.sqlite" || stop "There is no game file. Nothing has changed."
  [ "$(df -m --output=avail "$DATA" | tail -n 1)" -ge 2000 ] || stop "Less than 2 GB are free on the disk. Nothing has changed."
  limit=600 docker pull -q "$IMAGE" >&2 || stop "The image cannot be fetched. Nothing has changed."

  if is "$site" unknown; then stop "The container $site is not one of ours. Nothing has changed."; fi
  if is "$site" old && exists "$old"; then stop "There are two old sites, $site and $old. The checklist says what to do. Nothing has changed."; fi

  change undo_switch
  if exists "$site"; then put_beside; fi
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
    return
  fi
  exists "$old" || stop "The old site is not here. Nothing has changed."
  change undo_switch
  if exists "$site"; then put_beside; fi
  docker rename "$old" "$site"
  docker start "$site" >&2
  wait_for_site || stop "The old site does not come up."
  settle
  finished
  say "The old site is there."
}

link_game_file() {
  sudo ln -sfn "$1" "$DATA/game/current.new"
  sudo mv -T "$DATA/game/current.new" "$DATA/game/current.sqlite"
}

undo_game() {
  link_game_file "$1"
  docker restart "$site" >&2
  wait_for_site_from_before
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
  if ! is_right; then stop "The site cannot work with this file."; fi
  finished
  sudo find "$DATA/game" -maxdepth 1 -type f -name '*.sqlite' ! -name "$file" ! -name "$now" -delete
  report
}

# ---------- Start ----------

main() {
  trap '' HUP
  local left_over=no
  if [ -e undo ]; then left_over=yes; fi
  undo # what a command left behind when the server went down
  if [ -e undo ]; then stop "Nothing new begins before the way back has worked."; fi
  if exists "$before"; then stop "The container $before is left over, and no way back is written down. A person has to look."; fi
  if [ "$left_over" = yes ] && [ "$1" = switch ] && [ -z "${IMAGE:-}" ]; then
    say "That was all: a new release would need IMAGE."
    return
  fi
  "$@"
}

# In braces, because bash reads this file from the line: a line that is cut before the end starts nothing.
{
  case "${1:-}" in switch | back | game) ;; *) echo "switch, back or game <file>?"; exit 2 ;; esac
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
