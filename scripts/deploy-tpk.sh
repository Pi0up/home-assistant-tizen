#!/usr/bin/env bash
set -euo pipefail

TV_IP="${1:-}"
if [[ -z "${TV_IP}" ]]; then
  echo "Usage: ./scripts/deploy-tpk.sh <SAMSUNG_TV_IP>" >&2
  exit 1
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CLI_IMAGE="${TIZEN_DOCKER_IMAGE:-ha-tizen-cli}"

if [[ ! -f "${ROOT_DIR}/dist/HomeAssistantTizen.tpk" ]]; then
  "${ROOT_DIR}/scripts/package-tpk.sh"
fi

echo "[docker] Deploying HomeAssistantTizen.tpk to Samsung TV at ${TV_IP}..."
docker run --rm --platform linux/amd64 \
  -v "${ROOT_DIR}:/workspace" \
  -v "${ROOT_DIR}/certs:/certs" \
  "${CLI_IMAGE}" deploy-tpk "${TV_IP}"
