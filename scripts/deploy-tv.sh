#!/usr/bin/env bash
set -euo pipefail

TV_IP="${1:-}"
if [[ -z "${TV_IP}" ]]; then
  echo "Usage: ./scripts/deploy-tv.sh <SAMSUNG_TV_IP>" >&2
  exit 1
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
IMAGE_NAME="${TIZEN_DOCKER_IMAGE:-ha-tizen-cli}"

if [[ ! -f "${ROOT_DIR}/dist/HomeAssistantTizen.wgt" ]]; then
  "${ROOT_DIR}/scripts/package-wgt.sh"
fi

echo "[docker] Deploying to Samsung TV at ${TV_IP}..."
docker run --rm --platform linux/amd64 \
  -v "${ROOT_DIR}:/workspace" \
  -v "${ROOT_DIR}/certs:/certs" \
  "${IMAGE_NAME}" deploy "${TV_IP}"
