#!/usr/bin/env bash
# Inside the practice server. A Docker in a container may give its own containers a memory limit only when no process is left in the topmost group.
set -euo pipefail
mkdir -p /sys/fs/cgroup/start
xargs -rn1 < /sys/fs/cgroup/cgroup.procs > /sys/fs/cgroup/start/cgroup.procs 2> /dev/null || true
sed -e 's/ / +/g' -e 's/^/+/' < /sys/fs/cgroup/cgroup.controllers > /sys/fs/cgroup/cgroup.subtree_control
rm -f /var/run/docker.pid
/usr/sbin/sshd
nginx
exec dockerd --insecure-registry "$REGISTRY" --log-level warn
