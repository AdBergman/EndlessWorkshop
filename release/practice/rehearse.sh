#!/usr/bin/env bash
# The scenes of a release on the practice server, one at a time: release/practice/rehearse.sh <scene>. "practice.sh up" comes first.
# Each scene prints what the script said, what a visitor saw, and how many builds open afterwards. Nothing here knows the real server.
set -euo pipefail
cd "$(dirname "$0")"
work=${WORK:?the folder of practice.sh}
export PATH="$work/bin:$PATH" SERVER=practice
address=http://127.0.0.1:18080
image=10.77.0.3:5000/site
DATA=/srv/practice
home=/home/visitor-of-the-server

on_server() { docker exec -i ewshop-practice-server "$@"; }
neon() { docker exec -i ewshop-practice-neon psql -q -At -U postgres "$@"; }
tell() { IMAGE="$image:${IMAGE_TAG:-new}" ../on-server.sh "$@" || echo "(ended with $?)"; }
last_log() { on_server cat $home/ewshop-release/last.log; }
until_said() { until last_log 2> /dev/null | grep -q "$1"; do sleep 0.1; done; }
until_quiet() { until on_server flock -n $home/ewshop-release/lock true; do sleep 0.5; done; }

# Runs the scene while somebody looks at the site, and says what is there afterwards.
scene() {
  echo "=== $1"
  python3 visitor.py "$address/tech" > "$work/visitor.txt" &
  local visitor=$!
  "${@:2}"
  sleep 1
  kill "$visitor"
  wait "$visitor" || true
  cat "$work/visitor.txt"
  after
}

links() {
  { neon -c 'SELECT uuid FROM shared_tech_builds'
    on_server python3 -c "import sqlite3; [print(x[0]) for x in sqlite3.connect('file:$DATA/site/site.sqlite?mode=ro', uri=True).execute('SELECT uuid FROM tech_build')]" 2> /dev/null || true
  } | sort -u
}

after() {
  echo "Containers: $(on_server docker ps -a --format '{{.Names}} ({{.Status}})' | sed 's/ ago//;s/About //' | paste -sd ';' -)"
  echo "All builds: $(links | python3 shown.py "$address")"
}

# ---------- Before everything ----------

# The old site as the workflow of the branch live starts it, with 2,000 builds.
old_site() {
  neon -c 'CREATE DATABASE unused'
  on_server mkdir -p "$DATA/generated-seo"
  on_server docker run -d --name ewshop-app -p 8080:8080 --restart=unless-stopped -v "$DATA/generated-seo:/app/generated-seo" \
    -e SPRING_PROFILES_ACTIVE=prod -e SEO_OUTPUT_DIR=/app/generated-seo -e JAVA_OPTS="-Xms256m -Xmx512m -XX:MaxMetaspaceSize=192m" \
    -e DB_HOST=10.77.0.2 -e DB_PORT=5432 -e DB_NAME=postgres -e DB_USER=postgres -e DB_PASSWORD=invented -e ADMIN_TOKEN=invented \
    -e DB_SSLMODE=require -e DB_CHANNEL_BINDING=require "$image:old" > /dev/null
  local from=$SECONDS
  until curl -sf "$address/actuator/health" > /dev/null; do sleep 0.5; done
  echo "The old site answers after $((SECONDS - from)) s."
  python3 builds.py save "$address" 1000
  python3 builds.py sql | neon > /dev/null
  settings
  after
}

# Until EW-54 the new site needs an old database too. It gets an empty one of its own.
settings() {
  on_server sh -c "cd $home && mkdir -p ewshop-release && cat > ewshop-release/settings && chown -R --reference=. ewshop-release" << END
DATA=$DATA
PORT=8080
OPTIONS=(-e DB_HOST=10.77.0.2 -e DB_PORT=5432 -e DB_NAME=unused -e DB_USER=postgres -e DB_PASSWORD=invented -e SEO_OUTPUT_DIR=/tmp/seo)
END
}

# ---------- The usual ways ----------

switch() { tell switch; }
back() { tell back; }
back_with_50() { python3 builds.py save "$address" 50; tell back; }
forward_with_20() { python3 builds.py save "$address" 20; tell switch; }
game() { tell game "$@"; }
restore() { tell restore "$@"; }

# ---------- What goes wrong ----------

wrong_password() {
  neon -c "ALTER USER postgres PASSWORD 'another'"
  tell switch
  neon -c "ALTER USER postgres PASSWORD 'invented'"
}

neon_gone_before() {
  docker stop -t 1 ewshop-practice-neon > /dev/null
  tell switch
  docker start ewshop-practice-neon > /dev/null
}

neon_gone_in_the_middle() {
  tell switch &
  until_said "The old site has stopped"
  docker stop -t 1 ewshop-practice-neon > /dev/null
  sleep 20
  docker start ewshop-practice-neon > /dev/null
  wait $!
}

# A version of the new site with something wrong: broken <name> <what the container runs instead>
broken() {
  printf 'FROM ewshop-practice/new\nENTRYPOINT ["sh","-c","%s"]\n' "$2" | docker build -q -t "ewshop-practice/$1" - > /dev/null
  ./practice.sh push "$1"
  IMAGE_TAG=$1 tell switch
}
does_not_start() { broken stops "exit 1"; }
page_is_missing() { broken pages 'exec java $JAVA_OPTS -jar app.jar --spring.web.resources.static-locations=classpath:/none/'; }
too_little_memory() { broken small 'exec java $JAVA_OPTS -Xmx48m -Xms48m -jar app.jar'; }

server_is_full() {
  on_server python3 -c "import time; x = b'x' * 700_000_000; time.sleep(600)" &
  sleep 5
  tell switch
  on_server pkill -f 'x = b' || true
}

damaged_file() {
  on_server sh -c "cd $DATA/game && readlink current.sqlite > /tmp/right && head -c 3000000 \$(cat /tmp/right) > damaged.sqlite && ln -sfn damaged.sqlite current.sqlite"
  tell switch
  on_server sh -c "cd $DATA/game && ln -sfn \$(cat /tmp/right) current.sqlite && rm damaged.sqlite"
}

# The line is cut when the script says these words. cut_at <words> <command>
cut_at() {
  tell "${@:2}" > /dev/null 2>&1 &
  until_said "$1"
  pkill -9 -f "$work/config practice" || true
  echo "The line is cut after: $1"
  sleep 1
  until_quiet
  last_log
}

# The power of the server is gone when the script says these words, and it comes back. crash_at <words> <command>
crash_at() {
  tell "${@:2}" > /dev/null 2>&1 &
  until_said "$1"
  sleep "${LATER:-0}"
  docker kill ewshop-practice-server > /dev/null
  echo "The server went down after: $1"
  docker start ewshop-practice-server > /dev/null
  local from=$SECONDS
  last_log | tail -n 1
  until curl -sf "$address/actuator/health" > /dev/null; do
    sleep 0.5
    if [ $((SECONDS - from)) -gt 240 ]; then echo "The site does not come back by itself."; return; fi
  done
  echo "The site is there again by itself after $((SECONDS - from)) s."
}
"$@"
