#!/usr/bin/env bash
# Gives the site a new file of game data: release/send-game-file.sh <game-data.sqlite>
# It is opened here first, with the code of this checkout. So check out the commit that will read it: the one that is live, or before the first
# release the one to be released. Then it is sent, compared and used.
set -euo pipefail
file=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
cd "$(dirname "$0")/.."
server=${SERVER:-ew-shop}
port=${PORT_HERE:-8098}

[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "This checkout has changes. Check out the commit that will read the file."; exit 1; }
echo "Building the site at $(git log -1 --format='%h %s')"
# clean: what another version has left in the target folders would get into this one
./mvnw -B -q -pl app -am clean package -Dmaven.test.skip=true

folder=$(mktemp -d)
java -Xmx400m -jar app/target/app-*.jar --server.port="$port" --spring.profiles.active=dev \
  --ewshop.game-data-file="$file" > "$folder/log" 2>&1 &
site=$!
trap 'kill $site 2> /dev/null; rm -rf "$folder"' EXIT
until info=$(curl -sf "http://127.0.0.1:$port/api/game/info"); do
  kill -0 $site 2> /dev/null || { echo "The site does not start with this file:"; grep -a "Caused by\|ERROR" "$folder/log" | tail -n 5; exit 1; }
  sleep 1
done
version=$(sed -n 's/.*"gameVersion":"\([^"]*\)".*/\1/p' <<< "$info")
left_out=$(sed -n 's/.*"leftOut":\([0-9]*\).*/\1/p' <<< "$info")
echo "Game version $version. Records and fields that could not be read: $left_out."
if [ "$left_out" != 0 ]; then
  grep -a "Left out" "$folder/log" | cut -c1-300 | head -n 40
  read -r -p "Send it all the same? (yes) " answer
  [ "$answer" = yes ] || exit 1
fi

hash=$(shasum -a 256 "$file" | cut -d' ' -f1)
name="$version-${hash:0:8}.sqlite"
echo "Sending it as $name"
ssh "$server" mkdir -p ewshop-release
scp -C "$file" "$server:ewshop-release/$name.partial"
release/on-server.sh game "$name" "$hash"
