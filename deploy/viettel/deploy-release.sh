#!/usr/bin/env bash
# Triển khai release mới cho CIC Web theo mô hình symlink (/opt/cic-web-current).
# Chỉ thao tác với dịch vụ cic-web.service; không chạm Apache, Docker, ERP2 hay các site khác.
#
# Dùng:
#   sudo bash deploy-release.sh --source /path/to/cic-web
#   sudo bash deploy-release.sh --rollback /opt/cic-web-releases/<timestamp>
set -euo pipefail

RELEASES_DIR="/opt/cic-web-releases"
CURRENT_LINK="/opt/cic-web-current"
CONFIG_ENV="/opt/cic-web-config/.env.production"
MEDIA_ROOT="/var/lib/cic-web/media"
SERVICE_NAME="cic-web.service"
SERVICE_USER="cicweb"
LIVE_PORT="3025"
CANDIDATE_PORT="${CICWEB_CANDIDATE_PORT:-3026}"
KEEP_RELEASES="${KEEP_RELEASES:-4}"
MIN_AVAILABLE_MB="${MIN_AVAILABLE_MB:-1200}"

usage() {
  cat <<'EOF'
Dùng:
  sudo bash deploy-release.sh --source /path/to/cic-web
  sudo bash deploy-release.sh --rollback /opt/cic-web-releases/<timestamp>
EOF
}

wait_health() {
  local port="$1" tries="${2:-20}"
  for _ in $(seq 1 "${tries}"); do
    if curl --fail --silent --max-time 4 "http://127.0.0.1:${port}/api/health" >/dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done
  return 1
}

if [[ "${EUID}" -ne 0 ]]; then
  echo "Cần chạy bằng quyền root (sudo)." >&2
  exit 1
fi

if [[ "${1:-}" == "--rollback" ]]; then
  TARGET_DIR="${2:-}"
  [[ -d "${TARGET_DIR}" && -d "${TARGET_DIR}/.next" ]] || {
    echo "Release rollback không hợp lệ: ${TARGET_DIR}" >&2
    exit 1
  }
  ln -sfn "${TARGET_DIR}" "${CURRENT_LINK}"
  systemctl restart "${SERVICE_NAME}"
  wait_health "${LIVE_PORT}" || { echo "Rollback xong nhưng healthcheck thất bại!" >&2; exit 1; }
  echo "Rollback thành công về ${TARGET_DIR}"
  exit 0
fi

if [[ "${1:-}" != "--source" || -z "${2:-}" ]]; then
  usage
  exit 1
fi

SOURCE_DIR="$(cd -- "${2}" && pwd -P)"
[[ -f "${SOURCE_DIR}/package.json" && -f "${SOURCE_DIR}/package-lock.json" ]] || {
  echo "Thư mục source không hợp lệ: ${SOURCE_DIR}" >&2
  exit 1
}
[[ -s "${CONFIG_ENV}" ]] || {
  echo "Thiếu file môi trường production: ${CONFIG_ENV}" >&2
  exit 1
}

AVAILABLE_MB="$(awk '/MemAvailable/ {print int($2/1024)}' /proc/meminfo)"
if [[ "${AVAILABLE_MB}" -lt "${MIN_AVAILABLE_MB}" ]]; then
  echo "RAM khả dụng ${AVAILABLE_MB} MB < ${MIN_AVAILABLE_MB} MB. Hủy build để bảo vệ các dịch vụ dùng chung." >&2
  exit 1
fi

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
TARGET_DIR="${RELEASES_DIR}/${STAMP}"
PREVIOUS_TARGET="$(readlink -f "${CURRENT_LINK}" 2>/dev/null || true)"

mkdir -p "${RELEASES_DIR}" "${TARGET_DIR}" "${MEDIA_ROOT}/images" "${MEDIA_ROOT}/upload_images" "${MEDIA_ROOT}/uploads/cms-media"
chown -R "${SERVICE_USER}:${SERVICE_USER}" "${MEDIA_ROOT}"

rsync -a --delete \
  --exclude '.git' \
  --exclude 'node_modules' \
  --exclude '.next' \
  --exclude '.env' \
  --exclude '.env.*' \
  --exclude 'images' \
  --exclude 'upload_images' \
  --exclude 'uploads' \
  --exclude 'backups' \
  "${SOURCE_DIR}/" "${TARGET_DIR}/"

ln -sfn "${MEDIA_ROOT}/images" "${TARGET_DIR}/images"
ln -sfn "${MEDIA_ROOT}/upload_images" "${TARGET_DIR}/upload_images"
ln -sfn "${MEDIA_ROOT}/uploads" "${TARGET_DIR}/uploads"

cd "${TARGET_DIR}"
BUILD_HEAP_MB="${BUILD_HEAP_MB:-2560}"
export NODE_OPTIONS="--max-old-space-size=${BUILD_HEAP_MB}"
npm ci --no-audit --no-fund

set -a
# shellcheck source=/dev/null
source "${CONFIG_ENV}"
set +a

node --experimental-strip-types -e "import { parseServerEnv } from './src/server/config/env-schema.ts'; parseServerEnv(process.env); console.log('[deploy] Production env OK');"
npm run build

mkdir -p "${TARGET_DIR}/.next/cache"
chown -R root:"${SERVICE_USER}" "${TARGET_DIR}"
chmod -R u+rwX,g+rX,o-rwx "${TARGET_DIR}"
chown -R "${SERVICE_USER}:${SERVICE_USER}" "${TARGET_DIR}/.next/cache"

CANDIDATE_PID=""
cleanup_candidate() {
  if [[ -n "${CANDIDATE_PID}" ]] && kill -0 "${CANDIDATE_PID}" 2>/dev/null; then
    kill "${CANDIDATE_PID}" 2>/dev/null || true
    wait "${CANDIDATE_PID}" 2>/dev/null || true
  fi
}
trap cleanup_candidate EXIT

runuser -u "${SERVICE_USER}" -- bash -c "
  set -a; source '${CONFIG_ENV}'; set +a
  cd '${TARGET_DIR}'
  export NODE_ENV=production HOME=/tmp NODE_OPTIONS=--max-old-space-size=512
  exec node_modules/.bin/next start --hostname 127.0.0.1 --port ${CANDIDATE_PORT}
" >"/tmp/cic-web-candidate-${STAMP}.log" 2>&1 &
CANDIDATE_PID=$!

if ! wait_health "${CANDIDATE_PORT}" 20; then
  echo "Release ứng viên không qua healthcheck (cổng ${CANDIDATE_PORT}). Giữ nguyên bản đang chạy." >&2
  echo "Xem log: /tmp/cic-web-candidate-${STAMP}.log" >&2
  exit 1
fi
cleanup_candidate
CANDIDATE_PID=""
trap - EXIT

ln -sfn "${TARGET_DIR}" "${CURRENT_LINK}"
systemctl restart "${SERVICE_NAME}"

if wait_health "${LIVE_PORT}" 20; then
  echo "Triển khai thành công: ${TARGET_DIR} (trước đó: ${PREVIOUS_TARGET:-none})"
  mapfile -t OLD < <(ls -1dt "${RELEASES_DIR}"/*/ 2>/dev/null | tail -n +"$((KEEP_RELEASES + 1))")
  for dir in "${OLD[@]}"; do
    dir="${dir%/}"
    [[ "${dir}" == "${TARGET_DIR}" || "${dir}" == "${PREVIOUS_TARGET}" ]] && continue
    rm -rf "${dir}"
  done
  exit 0
fi

echo "Healthcheck cổng ${LIVE_PORT} thất bại! Đang rollback..." >&2
if [[ -n "${PREVIOUS_TARGET}" && -d "${PREVIOUS_TARGET}" ]]; then
  ln -sfn "${PREVIOUS_TARGET}" "${CURRENT_LINK}"
  systemctl restart "${SERVICE_NAME}" || true
fi
exit 1
