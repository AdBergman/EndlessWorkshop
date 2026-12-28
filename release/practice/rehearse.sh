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
  on_server rm -f "$home/ewshop-release/last.log"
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
    on_server python3 - "$DATA/site/site.sqlite" 2> /dev/null << 'END' || true
import sqlite3, sys
for link, in sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True).execute("SELECT uuid FROM tech_build"): print(link)
END
  } | sort -u
}

after() {
  echo "Containers: $(on_server docker ps -a --format '{{.Names}} ({{.Status}})' | sed 's/ ago//;s/About //' | paste -sd ';' -)"
  echo "All builds: $(links | python3 shown.py "$address")"
  echo "The first:  $(python3 shown.py "$address" < "$work/links")"
}

# ---------- Before everything ----------

# The old site as the workflow of the branch live starts it, with 2,000 builds.
old_site() {
  neon -c 'CREATE DATABASE unused'
  run_old_site
  python3 builds.py save "$address" 1000
  # The new site takes 1,000 builds a day at most, and these must not count for today.
  neon -c "UPDATE shared_tech_builds SET created_at = created_at - interval '1 day'"
  python3 builds.py sql | neon > /dev/null
  settings
  links > "$work/links"
  after
}

run_old_site() {
  on_server mkdir -p "$DATA/generated-seo"
  on_server docker run -d --name ewshop-app -p 8080:8080 --restart=unless-stopped -v "$DATA/generated-seo:/app/generated-seo" \
    -e SPRING_PROFILES_ACTIVE=prod -e SEO_OUTPUT_DIR=/app/generated-seo -e JAVA_OPTS="-Xms256m -Xmx512m -XX:MaxMetaspaceSize=192m" \
    -e DB_HOST=10.77.0.2 -e DB_PORT=5432 -e DB_NAME=postgres -e DB_USER=postgres -e DB_PASSWORD=invented -e ADMIN_TOKEN=invented \
    -e DB_SSLMODE=require -e DB_CHANNEL_BINDING=require "$image:old" > /dev/null
  local from=$SECONDS
  until curl -sf "$address/actuator/health" > /dev/null; do sleep 0.5; done
  echo "The old site answers after $((SECONDS - from)) s."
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
# Another file, then the same command again, a damaged one, one that did not arrive whole, and the first one again.
game() {
  local right
  right=$(on_server readlink "$DATA/game/current.sqlite")
  on_server sh -c "cd $DATA/game && cp $right another.sqlite && echo half > $home/ewshop-release/half.sqlite.partial"
  tell game another.sqlite
  echo "--- the same again"
  tell game another.sqlite
  echo "--- a damaged file"
  on_server sh -c "cd $DATA/game && head -c 3000000 $right > damaged.sqlite"
  tell game damaged.sqlite
  echo "--- not arrived whole"
  tell game half.sqlite 0000
  echo "--- the first one again"
  tell game "$right"
}
restore() {
  python3 builds.py save "$address" 5
  tell restore "$(backup)"
}

# ---------- What is measured ----------

# Old and new in turn, three starts each, with nothing else on the computer. The new site has to be the one that runs.
starts() {
  local times container
  on_server docker stop ewshop-app > /dev/null
  for times in 1 2 3; do
    for container in ewshop-app-neon ewshop-app; do
      on_server sh -c "docker start $container > /dev/null; from=\$(date +%s%N)
        until curl -sf http://127.0.0.1:8080/actuator/health > /dev/null; do sleep 0.1; done
        echo \"start $times of $container: \$(((\$(date +%s%N) - from) / 1000000)) ms\""
      if [ "$container$times" != ewshop-app3 ]; then on_server docker stop "$container" > /dev/null; fi
    done
  done
}

# Linux counts the pages of files that it keeps for a container, here above all of the game file. It gives them back when memory is needed.
memory() {
  on_server python3 - "$1" "$(on_server docker inspect -f '{{.Id}} {{.RestartCount}}' ewshop-app)" << 'END'
import pathlib, sys
title, container = sys.argv[1:]
name, again = container.split()
folder = pathlib.Path("/sys/fs/cgroup/docker") / name
def number(file): return int((folder / file).read_text()) // 1_000_000
def table(file): return {key: int(value) for key, value in (line.split() for line in (folder / file).read_text().splitlines())}
now, events = table("memory.stat"), table("memory.events")
print(f"{title}: most {number('memory.peak')} MB, now {number('memory.current')} MB, of it files {now['file'] // 1_000_000} MB"
      f" and program {(now['anon'] + now['kernel']) // 1_000_000} MB; swap {number('memory.swap.current')} MB;"
      f" reached the limit {events['max']} times, killed {events['oom_kill']}, started again {again}")
END
}

load() {
  on_server docker restart ewshop-app > /dev/null
  until curl -sf "$address/actuator/health" > /dev/null; do sleep 0.5; done
  memory "after the start"
  python3 load.py "$address" 20 | sed 's/^/first 20 s: /'
  memory "after them"
  python3 load.py "$address" 60 | sed 's/^/next 60 s: /'
  memory "after them"
}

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
  sleep "${1:-20}"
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
# shellcheck disable=SC2016 # for the shell in the container
page_is_wrong() { broken pages 'exec java $JAVA_OPTS -jar app.jar --springdoc.api-docs.enabled=true'; }
# shellcheck disable=SC2016 # for the shell in the container
too_little_memory() { broken small 'exec java $JAVA_OPTS -Xmx48m -Xms48m -jar app.jar'; }

# The kernel may not end the program that takes the memory, so it has to end one of ours.
server_is_full() {
  on_server python3 -c "import time; open('/proc/self/oom_score_adj', 'w').write('-1000'); x = b'x' * ${1:-700}_000_000; time.sleep(600)" &
  sleep 5
  tell switch
  if on_server pkill -f 'x = b'; then echo "The memory was taken until the end."; else echo "THE MEMORY WAS NOT TAKEN until the end."; fi
}

damaged_file() {
  on_server sh -c "cd $DATA/game && readlink current.sqlite > /tmp/right \
    && head -c 3000000 \$(cat /tmp/right) > damaged.sqlite && ln -sfn damaged.sqlite current.sqlite"
  tell switch
  on_server sh -c "cd $DATA/game && ln -sfn \$(cat /tmp/right) current.sqlite && rm damaged.sqlite"
}

# The line is cut when the script says these words. cut_at <words> <command>
cut_at() {
  tell "${@:2}" > /dev/null 2>&1 &
  until_said "$1"
  if pkill -9 -f "ssh -F $work/config "; then echo "The line is cut after: $1"; else echo "THE LINE WAS NOT CUT."; fi
  sleep 1
  until_quiet
  last_log
}

# The command is ended by a person when the script says these words. kill_at <words> <command>
kill_at() {
  tell "${@:2}" &
  local work=$!
  until_said "$1"
  on_server sh -c "kill \$(cat $home/ewshop-release/pid)"
  wait "$work"
}

# Docker hangs in the middle, so the way back cannot work either. The next command comes while Docker still hangs, the one after that when it is well.
docker_hangs() {
  tell switch &
  local work=$!
  until_said "The old site has stopped"
  docker kill -s STOP ewshop-practice-server > /dev/null # it is the first process there
  wait "$work"
  echo "--- The next command, Docker still hangs"
  tell switch
  docker kill -s CONT ewshop-practice-server > /dev/null
  echo "--- The next command, Docker is well again"
  tell switch
}

# Somebody released from the branch live after the switch: its workflow puts the old site in the place of the new one and forgets the new one.
released_from_live() {
  on_server docker rm -f ewshop-app-backup > /dev/null
  on_server docker rm -f ewshop-app > /dev/null
  run_old_site
  python3 builds.py save "$address" 5
  tell switch
  echo "--- back without the name of the image"
  IMAGE='' ../on-server.sh back || echo "(ended with $?)"
  echo "--- back with it"
  tell back
  on_server docker rename ewshop-app-neon ewshop-app-neon-1
  tell switch
}

# The new site is broken and Neon is away, so neither "back" nor its way back can work. When Neon is there again, "back" has to work.
broken_site_and_no_neon() {
  on_server sh -c "cd $DATA/game && readlink current.sqlite > /tmp/right && head -c 3000000 \$(cat /tmp/right) > damaged.sqlite \
    && ln -sfn damaged.sqlite current.sqlite && docker restart ewshop-app" > /dev/null
  docker stop -t 1 ewshop-practice-neon > /dev/null
  tell back
  docker start ewshop-practice-neon > /dev/null
  sleep 5
  echo "--- Neon is there again"
  tell back
  on_server sh -c "cd $DATA/game && ln -sfn \$(cat /tmp/right) current.sqlite && rm damaged.sqlite"
}

# After a crash: finish the way back, and nothing else.
only_the_way_back() { IMAGE='' ../on-server.sh switch || echo "(ended with $?)"; }

# Nothing says that the builds of the old site were copied after its end. The new site has to be the one that runs.
no_proof() {
  on_server rm "$home/ewshop-release/copied"
  tell switch
  echo "--- and the old site is not there at all"
  on_server rm "$home/ewshop-release/copied"
  on_server docker rename ewshop-app-neon elsewhere
  tell switch
  on_server docker rename elsewhere ewshop-app-neon
}

backup() { on_server sh -c "cd $DATA/site/backups && ls -d before-*/site.sqlite | sort | ${1:-tail} -n 1"; }

# Builds are saved on the restored site, and then it has to go back all the same.
restore_and_kill() {
  tell restore "$(backup)" &
  local work=$!
  until_said "The site answers"
  python3 builds.py save "$address" 5
  on_server sh -c "kill \$(cat $home/ewshop-release/pid)"
  wait "$work"
}

restore_and_crash() {
  tell restore "$(backup)" > /dev/null 2>&1 &
  until_said "The site answers"
  python3 builds.py save "$address" 5
  docker kill ewshop-practice-server > /dev/null
  docker start ewshop-practice-server > /dev/null
  until on_server docker info > /dev/null 2>&1; do sleep 1; done
  sleep 5
  echo "After the crash /tech answers $(curl -s -o /dev/null -w '%{http_code}' "$address/tech")."
  tell restore "$(backup)"
}

# The disk is full when the way back begins.
restore_and_full_disk() {
  on_server sh -c "docker stop ewshop-app && cd $DATA && mv site aside && mkdir site \
    && mount -t tmpfs -o size=\$((\$(du -sm aside | cut -f1) + 60))m none site \
    && cp -a aside/. site/ && docker start ewshop-app" > /dev/null
  until curl -sf "$address/actuator/health" > /dev/null; do sleep 0.5; done
  tell restore "$(backup)" &
  local work=$!
  until_said "The site answers"
  python3 builds.py save "$address" 5
  on_server sh -c "head -c 1G /dev/zero > $DATA/site/filler" 2> /dev/null || true
  on_server sh -c "kill \$(cat $home/ewshop-release/pid)"
  wait "$work"
  on_server rm "$DATA/site/filler"
  echo "--- The next command, with room on the disk"
  tell restore "$(backup)"
}

damage() { on_server python3 -c "
import sys
with open(sys.argv[1], 'r+b') as file:
    file.seek(0, 2); size = file.tell()
    for place in range(200_000, size, 400_000): file.seek(place); file.write(b'damaged' * 600)" "$1"; }

# Some pages of site.sqlite are gone. The newest backup has nearly all builds.
restore_for_a_damaged_file() {
  on_server docker stop ewshop-app > /dev/null
  damage "$DATA/site/site.sqlite"
  on_server docker start ewshop-app > /dev/null
  tell restore "$(backup)"
}

restore_a_damaged_backup() {
  on_server sh -c "cd $DATA/site/backups && mkdir -p damaged && cp $(backup) damaged/site.sqlite"
  damage "$DATA/site/backups/damaged/site.sqlite"
  tell restore damaged/site.sqlite
}

# The power of the server is gone when the script says these words, and it comes back. crash_at <words> <seconds later> <command>
crash_at() {
  tell "${@:3}" > /dev/null 2>&1 &
  until_said "$1"
  sleep "$2"
  docker kill ewshop-practice-server > /dev/null
  echo "The server went down $2 s after: $1"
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
