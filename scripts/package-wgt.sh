#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
IMAGE_NAME="${TIZEN_DOCKER_IMAGE:-ha-tizen-cli}"

cd "${ROOT_DIR}"

if ! docker image inspect "${IMAGE_NAME}" >/dev/null 2>&1; then
  echo "[docker] Building ${IMAGE_NAME} image (linux/amd64)..."
  docker build --platform linux/amd64 -t "${IMAGE_NAME}" ./docker
fi

echo "[build] Compiling Tizen web assets..."
npm run build:tizen

mkdir -p "${ROOT_DIR}/certs"

echo "[docker] Packaging .wgt..."
docker run --rm --platform linux/amd64 \
  -e TIZEN_CERT_PASSWORD \
  -e TIZEN_DISTRIBUTOR_PASSWORD \
  -e TIZEN_PROFILE \
  -v "${ROOT_DIR}:/workspace" \
  -v "${ROOT_DIR}/certs:/certs" \
  "${IMAGE_NAME}" package
