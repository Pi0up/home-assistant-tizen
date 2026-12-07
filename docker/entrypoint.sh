#!/usr/bin/env bash
set -euo pipefail

CERT_DIR="${CERT_DIR:-/certs}"
PROFILE_NAME="${TIZEN_PROFILE:-dev}"
CERT_PASSWORD="${TIZEN_CERT_PASSWORD-}"
DIST_PASSWORD="${TIZEN_DISTRIBUTOR_PASSWORD-${CERT_PASSWORD}}"
PROFILES_XML="/home/developer/tizen-studio-data/profile/profiles.xml"
SIGN_AUTHOR_PASS=""
SIGN_DIST_PASS=""

rewrap_empty_p12() {
  local src="$1"
  local dst="$2"
  local out_pass="$3"
  local tmp_pem
  tmp_pem="$(mktemp)"
  chmod 600 "${tmp_pem}"
  if openssl pkcs12 -legacy -in "${src}" -nodes -passin pass: -out "${tmp_pem}" >/dev/null 2>&1; then
    openssl pkcs12 -export -legacy -in "${tmp_pem}" -out "${dst}" -passout "pass:${out_pass}" -name usercertificate >/dev/null 2>&1
  else
    openssl pkcs12 -in "${src}" -nodes -passin pass: -out "${tmp_pem}" >/dev/null 2>&1
    openssl pkcs12 -export -in "${tmp_pem}" -out "${dst}" -passout "pass:${out_pass}" -name usercertificate >/dev/null 2>&1
  fi
  rm -f "${tmp_pem}"
  chmod 600 "${dst}"
}

ensure_security_profile() {
  if [[ -f "${CERT_DIR}/author.p12" && -f "${CERT_DIR}/distributor.p12" ]]; then
    PROFILE_NAME="custom-samsung"
    local author_file="${CERT_DIR}/author.p12"
    local dist_file="${CERT_DIR}/distributor.p12"
    SIGN_AUTHOR_PASS="${CERT_PASSWORD}"
    SIGN_DIST_PASS="${DIST_PASSWORD}"

    if [[ -z "${SIGN_AUTHOR_PASS}" || -z "${SIGN_DIST_PASS}" ]]; then
      mkdir -p /tmp/tizen-certs
      chmod 700 /tmp/tizen-certs
      if [[ -z "${SIGN_AUTHOR_PASS}" ]]; then
        SIGN_AUTHOR_PASS="tizensign"
        author_file="/tmp/tizen-certs/author.p12"
        rewrap_empty_p12 "${CERT_DIR}/author.p12" "${author_file}" "${SIGN_AUTHOR_PASS}"
      fi
      if [[ -z "${SIGN_DIST_PASS}" ]]; then
        SIGN_DIST_PASS="tizensign"
        dist_file="/tmp/tizen-certs/distributor.p12"
        rewrap_empty_p12 "${CERT_DIR}/distributor.p12" "${dist_file}" "${SIGN_DIST_PASS}"
      fi
    fi

    echo "[tizen] Using custom Samsung certificate from ${CERT_DIR}"
    mkdir -p "$(dirname "${PROFILES_XML}")"
    cat > "${PROFILES_XML}" <<EOF
<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<profiles active="${PROFILE_NAME}" version="3.1">
<profile name="${PROFILE_NAME}">
<profileitem ca="" distributor="0" key="${author_file}" password="${SIGN_AUTHOR_PASS}" rootca=""/>
<profileitem ca="" distributor="1" key="${dist_file}" password="${SIGN_DIST_PASS}" rootca=""/>
<profileitem ca="" distributor="2" key="" password="" rootca=""/>
</profile>
</profiles>
EOF
  else
    echo "[tizen] Using default developer security profile (${PROFILE_NAME})"
  fi
}

cmd="${1:-package}"
shift || true

case "${cmd}" in
  package)
    ensure_security_profile
    SRC_DIR="/workspace/dist/tizen-app"
    OUT_DIR="/workspace/dist"
    if [[ ! -f "${SRC_DIR}/config.xml" ]]; then
      echo "Error: ${SRC_DIR}/config.xml not found. Run 'npm run build:tizen' first." >&2
      exit 1
    fi
    rm -rf /tmp/tizen-build
    mkdir -p /tmp/tizen-build
    cp -R "${SRC_DIR}/." /tmp/tizen-build/
    cd /tmp/tizen-build
    tizen build-web -- /tmp/tizen-build
    if [[ -n "${SIGN_AUTHOR_PASS}" ]]; then
      printf '%s\n%s\n' "${SIGN_AUTHOR_PASS}" "${SIGN_DIST_PASS}" | \
        tizen package -t wgt -s "${PROFILE_NAME}" -- /tmp/tizen-build/.buildResult
    else
      tizen package -t wgt -s "${PROFILE_NAME}" -- /tmp/tizen-build/.buildResult
    fi
    WGT_FILE="$(find /tmp/tizen-build/.buildResult -maxdepth 1 -name '*.wgt' | head -n 1)"
    if [[ -z "${WGT_FILE}" ]]; then
      echo "Error: No .wgt file produced." >&2
      exit 1
    fi
    cp "${WGT_FILE}" "${OUT_DIR}/HomeAssistantTizen.wgt"
    rm -rf /tmp/tizen-certs
    echo "[tizen] Packaged ${OUT_DIR}/HomeAssistantTizen.wgt"
    ;;
  deploy)
    TV_IP="${1:-}"
    if [[ -z "${TV_IP}" ]]; then
      echo "Usage: deploy <TV_IP>" >&2
      exit 1
    fi
    WGT_PATH="/workspace/dist/HomeAssistantTizen.wgt"
    if [[ ! -f "${WGT_PATH}" ]]; then
      echo "Error: ${WGT_PATH} not found. Run package first." >&2
      exit 1
    fi
    echo "[sdb] Connecting to ${TV_IP}:26101..."
    sdb connect "${TV_IP}:26101"
    sdb devices
    DEVICE_ID="$(sdb devices | awk '$2 == "device" {print ($3 != "" ? $3 : $1); exit}')"
    if [[ -z "${DEVICE_ID}" ]]; then
      echo "Error: No connected Tizen TV found via sdb." >&2
      exit 1
    fi
    echo "[tizen] Installing HomeAssistantTizen.wgt on ${DEVICE_ID}..."
    tizen install -n "${WGT_PATH}" -t "${DEVICE_ID}"
    echo "[tizen] Installation complete!"
    ;;
  sign-tpk)
    ensure_security_profile
    RAW_TPK="/workspace/dist/HomeAssistantTizen-unsigned.tpk"
    OUT_TPK="/workspace/dist/HomeAssistantTizen.tpk"
    if [[ ! -f "${RAW_TPK}" ]]; then
      echo "Error: ${RAW_TPK} not found." >&2
      exit 1
    fi
    rm -rf /tmp/tpk-sign
    mkdir -p /tmp/tpk-sign
    cp "${RAW_TPK}" /tmp/tpk-sign/app.tpk
    cd /tmp/tpk-sign
    if [[ -n "${SIGN_AUTHOR_PASS}" ]]; then
      printf '%s\n%s\n' "${SIGN_AUTHOR_PASS}" "${SIGN_DIST_PASS}" | \
        tizen package -t tpk -s "${PROFILE_NAME}" -- /tmp/tpk-sign/app.tpk
    else
      tizen package -t tpk -s "${PROFILE_NAME}" -- /tmp/tpk-sign/app.tpk
    fi
    SIGNED_TPK="$(find /tmp/tpk-sign -maxdepth 1 -name '*.tpk' | head -n 1)"
    cp "${SIGNED_TPK}" "${OUT_TPK}"
    rm -rf /tmp/tizen-certs /tmp/tpk-sign
    echo "[tizen] Signed ${OUT_TPK}"
    ;;
  deploy-tpk)
    TV_IP="${1:-}"
    if [[ -z "${TV_IP}" ]]; then
      echo "Usage: deploy-tpk <TV_IP>" >&2
      exit 1
    fi
    TPK_PATH="/workspace/dist/HomeAssistantTizen.tpk"
    if [[ ! -f "${TPK_PATH}" ]]; then
      echo "Error: ${TPK_PATH} not found. Run package-tpk first." >&2
      exit 1
    fi
    echo "[sdb] Connecting to ${TV_IP}:26101..."
    sdb connect "${TV_IP}:26101"
    sdb devices
    DEVICE_ID="$(sdb devices | awk '$2 == "device" {print ($3 != "" ? $3 : $1); exit}')"
    if [[ -z "${DEVICE_ID}" ]]; then
      echo "Error: No connected Tizen TV found via sdb." >&2
      exit 1
    fi
    echo "[tizen] Installing HomeAssistantTizen.tpk on ${DEVICE_ID}..."
    tizen install -n "${TPK_PATH}" -t "${DEVICE_ID}"
    echo "[tizen] Installation complete!"
    ;;
  *)
    exec "${cmd}" "$@"
    ;;
esac
