#!/usr/bin/env bash
# Runs one command of server.sh on the server: release/on-server.sh switch | back | game <file> [<sha256>]
# SERVER is the name of the server for ssh. The settings below reach it through the line, never as words of a command that others could see.
set -euo pipefail
cd "$(dirname "$0")"
{
  for name in IMAGE SERVICE_INSTANCE_ID OTLP_METRICS_URL OTLP_AUTH_HEADER; do
    if [ -n "${!name:-}" ]; then printf 'export %s=%q\n' "$name" "${!name}"; fi
  done
  cat server.sh
} | ssh -o ServerAliveInterval=15 "${SERVER:-ew-shop}" "bash -s -- $(printf '%q ' "$@")"
