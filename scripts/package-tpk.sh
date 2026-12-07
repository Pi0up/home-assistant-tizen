#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DOTNET_IMAGE="${TIZEN_DOTNET_IMAGE:-ha-tizen-dotnet}"
CLI_IMAGE="${TIZEN_DOCKER_IMAGE:-ha-tizen-cli}"

cd "${ROOT_DIR}"

echo "[build] Compiling web setup UI and companion bridge..."
npm run build

echo "[stage] Embedding web assets into tizen-dotnet/res/web/..."
rm -rf "${ROOT_DIR}/tizen-dotnet/res/web"
mkdir -p "${ROOT_DIR}/tizen-dotnet/res/web" "${ROOT_DIR}/tizen-dotnet/shared/res"
cp -R "${ROOT_DIR}/dist/tizen-app/." "${ROOT_DIR}/tizen-dotnet/res/web/"
cp "${ROOT_DIR}/dist/ha-tizen-bridge.js" "${ROOT_DIR}/tizen-dotnet/res/web/ha-tizen-bridge.js"
cp "${ROOT_DIR}/tizen-app/public/icon.png" "${ROOT_DIR}/tizen-dotnet/shared/res/icon.png"

if ! docker image inspect "${DOTNET_IMAGE}" >/dev/null 2>&1; then
  echo "[docker] Building ${DOTNET_IMAGE} (.NET 8 SDK)..."
  docker build -t "${DOTNET_IMAGE}" -f ./docker/Dockerfile.dotnet ./docker
fi

echo "[dotnet] Building Tizen .NET NUI package (.tpk)..."
docker run --rm \
  -v "${ROOT_DIR}:/workspace" \
  "${DOTNET_IMAGE}" \
  dotnet build /workspace/tizen-dotnet/HomeAssistantTizen.csproj -c Release

TPK_RAW="$(find "${ROOT_DIR}/tizen-dotnet/bin/Release" -name '*.tpk' | head -n 1)"
if [[ -z "${TPK_RAW}" ]]; then
  echo "Error: No .tpk produced by dotnet build." >&2
  exit 1
fi
cp "${TPK_RAW}" "${ROOT_DIR}/dist/HomeAssistantTizen-unsigned.tpk"

if ! docker image inspect "${CLI_IMAGE}" >/dev/null 2>&1; then
  echo "[docker] Building ${CLI_IMAGE} image (linux/amd64)..."
  docker build --platform linux/amd64 -t "${CLI_IMAGE}" ./docker
fi

mkdir -p "${ROOT_DIR}/certs"

echo "[docker] Signing .tpk with Samsung certificates..."
docker run --rm --platform linux/amd64 \
  -e TIZEN_CERT_PASSWORD \
  -e TIZEN_DISTRIBUTOR_PASSWORD \
  -e TIZEN_PROFILE \
  -v "${ROOT_DIR}:/workspace" \
  -v "${ROOT_DIR}/certs:/certs" \
  "${CLI_IMAGE}" sign-tpk
