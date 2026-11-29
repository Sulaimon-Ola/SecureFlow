#!/usr/bin/env bash
set -euo pipefail

compose=(docker compose -f compose.yaml -f compose.staging.yaml)
for ref in "${API_IMAGE:?}" "${WEB_IMAGE:?}"; do
  if [[ ! "$ref" =~ ^[^[:space:]@]+@sha256:[a-f0-9]{64}$ ]]; then
    echo 'Staging requires repository-qualified immutable digests' >&2
    exit 1
  fi
done
started=$(date +%s%3N)
"${compose[@]}" pull
"${compose[@]}" up -d --no-build --wait --wait-timeout 120
"${compose[@]}" logs --no-color migrate
"${compose[@]}" ps -a
"${compose[@]}" exec -T db psql -v ON_ERROR_STOP=1 -U postgres -d secureflow < deploy/staging-fixture.sql
node scripts/staging-smoke.mjs
printf 'Deployment and smoke wall time: %s ms\n' "$(( $(date +%s%3N) - started ))"
