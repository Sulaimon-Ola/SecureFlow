#!/usr/bin/env bash
set -euo pipefail

version=0.76.2
checksum=bc0fc726e017b8927a62b2d3531d7a84ee01769daf5c99ed866dced54089fdbf
archive="trivy_${version}_Linux-64bit.tar.gz"
destination=${1:?Usage: install-trivy.sh BIN_DIRECTORY}
[[ "$(uname -s):$(uname -m)" == Linux:x86_64 ]] || {
  echo 'This installer is pinned to the official Linux x86-64 release' >&2
  exit 1
}

scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
curl --fail --silent --show-error --location --retry 3 \
  "https://github.com/aquasecurity/trivy/releases/download/v${version}/$archive" -o "$scratch/$archive"
printf '%s  %s\n' "$checksum" "$scratch/$archive" | sha256sum --check -
tar -xzf "$scratch/$archive" -C "$scratch" trivy
mkdir -p "$destination"
install -m 0755 "$scratch/trivy" "$destination/trivy"
"$destination/trivy" --version
