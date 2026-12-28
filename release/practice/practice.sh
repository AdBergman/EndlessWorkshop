#!/usr/bin/env bash
# The practice server on this computer: release/practice/practice.sh up | down
#
# Four containers, all called ewshop-practice-…: the server with 909 MB, a Postgres with TLS in the place of Neon, a registry in the place of
# Docker Hub. "down" removes them with everything in them. The images ewshop-practice/old (branch live) and ewshop-practice/new (this checkout)
# are built when they are missing. The key and the settings for ssh are in the folder $WORK.
set -euo pipefail
cd "$(dirname "$0")"
name=ewshop-practice
net=10.77.0
registry=$net.3:5000
work=${WORK:?a folder for the key, the certificate and the logs}

up() {
  mkdir -p "$work/bin"
  docker network create --subnet "$net.0/24" "$name" > /dev/null

  [ -f "$work/server.key" ] || openssl req -x509 -newkey rsa:2048 -nodes -days 30 -subj "/CN=neon" \
    -keyout "$work/server.key" -out "$work/server.crt" 2> /dev/null
  docker create --name "$name-neon" --network "$name" --ip "$net.2" -e POSTGRES_PASSWORD=invented postgres:17-alpine \
    sh -c 'chown postgres /server.*; chmod 600 /server.key
      exec docker-entrypoint.sh postgres -c ssl=on -c ssl_cert_file=/server.crt -c ssl_key_file=/server.key' > /dev/null
  docker cp -q "$work/server.crt" "$name-neon:/server.crt"
  docker cp -q "$work/server.key" "$name-neon:/server.key"
  docker start "$name-neon" > /dev/null
  docker run -d --name "$name-registry" --network "$name" --ip "$net.3" -p 127.0.0.1:15000:5000 registry:2 > /dev/null

  docker image inspect "$name/old" > /dev/null 2>&1 || git -C ../.. archive origin/live | docker build -q -t "$name/old" -
  docker image inspect "$name/new" > /dev/null 2>&1 || docker build -q -t "$name/new" ../..
  push old new

  docker build -q -t "$name/server" . > /dev/null
  docker run -d --name "$name-server" --network "$name" --ip "$net.4" --privileged --cgroupns private --hostname server \
    --memory=909m --memory-swap=2957m --cpus=2 --tmpfs /run -e REGISTRY="$registry" -v "$name-docker:/var/lib/docker" \
    -p 127.0.0.1:12222:22 -p 127.0.0.1:18080:80 "$name/server" > /dev/null
  reach
  echo "Ready. The site is at http://127.0.0.1:18080. For ssh: PATH=$work/bin:\$PATH SERVER=practice"
}

push() {
  local image
  for image in "$@"; do
    docker tag "$name/$image" "127.0.0.1:15000/site:$image"
    docker push -q "127.0.0.1:15000/site:$image" > /dev/null
  done
}

# ssh and scp that know the practice server, for the scripts of the release. Nothing of the owner's own settings is read or changed.
reach() {
  [ -f "$work/key" ] || ssh-keygen -q -t ed25519 -N '' -f "$work/key"
  docker exec -i "$name-server" sh -c 'd=/home/visitor-of-the-server/.ssh; mkdir -p $d; cat > $d/authorized_keys
    chown -R visitor-of-the-server $d' < "$work/key.pub"
  cat > "$work/config" << END
Host practice
  HostName 127.0.0.1
  Port 12222
  User visitor-of-the-server
  IdentityFile $work/key
  IdentitiesOnly yes
  UserKnownHostsFile $work/known_hosts
  StrictHostKeyChecking accept-new
  LogLevel ERROR
END
  local program
  for program in ssh scp; do
    printf '#!/bin/sh\nexec /usr/bin/%s -F "%s" "$@"\n' "$program" "$work/config" > "$work/bin/$program"
    chmod +x "$work/bin/$program"
  done
  until docker exec "$name-server" docker info > /dev/null 2>&1; do sleep 1; done
}

down() {
  docker rm -f -v "$name-server" "$name-neon" "$name-registry" > /dev/null 2>&1 || true
  docker volume rm -f "$name-docker" > /dev/null
  docker network rm "$name" > /dev/null 2>&1 || true
  docker images -q --filter "reference=$name/*" --filter 'reference=127.0.0.1:15000/site' | sort -u | xargs docker rmi -f > /dev/null 2>&1 || true
}

"${@:?up or down}"
