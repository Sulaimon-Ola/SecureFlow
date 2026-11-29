#!/usr/bin/env bash
set -euo pipefail

mode=${1:?Usage: security-scan.sh fs|image TARGET REPORT_DIRECTORY}
target=${2:?A scan target is required}
report=${3:?A report directory is required}
scanner=${TRIVY_BIN:-trivy}
cache=${TRIVY_CACHE_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}/trivy}
case "$mode" in
  fs) flags=(--include-dev-deps --skip-dirs node_modules --skip-dirs apps/web/dist
              --skip-dirs coverage --skip-dirs test-results --skip-dirs playwright-report) ;;
  image)
    [[ "$target" =~ ^[^[:space:]@]+@sha256:[a-f0-9]{64}$ ]] || {
      echo 'Image scans require a repository-qualified SHA-256 digest' >&2
      exit 1
    }
    flags=(--image-src remote)
    ;;
  *) echo 'Supported scan modes are fs and image' >&2; exit 1 ;;
esac

mkdir -p "$report"
rm -f "$report"/{findings.json,findings.txt,scanner.txt,metadata.json,scanner-version.json}
started=$(date -u +'%Y-%m-%dT%H:%M:%SZ')
status=0
"$scanner" --cache-dir "$cache" "$mode" \
  --db-repository ghcr.io/aquasecurity/trivy-db:2 \
  --scanners vuln --severity HIGH,CRITICAL --ignore-unfixed=false --ignorefile /dev/null \
  --exit-code 0 --no-progress --format json --output "$report/findings.json" \
  "${flags[@]}" "$target" 2>&1 | tee "$report/scanner.txt" || status=$?

"$scanner" --cache-dir "$cache" version --format json > "$report/scanner-version.json"
jq -n --arg target "$target" --arg time "$started" --arg mode "$mode" --argjson scanner_exit "$status" \
  --slurpfile scanner "$report/scanner-version.json" \
  '{target:$target, started_utc:$time, mode:$mode, scanner_exit:$scanner_exit, scanner:$scanner[0]}' \
  > "$report/metadata.json"
if (( status != 0 )); then
  printf 'Trivy could not complete the scan (exit %s)\n' "$status" | tee "$report/findings.txt" >&2
  exit 2
fi

jq -e '(.SchemaVersion | type == "number") and (.ArtifactName | type == "string")' "$report/findings.json" >/dev/null
"$scanner" convert --scanners vuln --format table --output "$report/findings.txt" "$report/findings.json"
count=$(jq '[.Results[]? | .Vulnerabilities[]? | select(.Severity == "HIGH" or .Severity == "CRITICAL")] | length' "$report/findings.json")
printf 'Trivy %s scan of %s: %s HIGH/CRITICAL finding(s)\n' "$mode" "$target" "$count" | tee -a "$report/findings.txt"
if (( count > 0 )); then
  exit 1
fi
