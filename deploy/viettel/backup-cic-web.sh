#!/usr/bin/env bash
# Sao lưu định kỳ riêng cho CIC Web (schema cic_web + auth DB cic_web_auth + config + uploads).
# Cron khuyến nghị: 03:00 hàng ngày (lệch ERP2 02:00, Robot 02:30, ALTUS 02:45).
set -euo pipefail
umask 077

BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/cic-web}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DEST_DIR="${BACKUP_ROOT}/${STAMP}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

mkdir -p "${DEST_DIR}"

docker exec supabase-db pg_dump -U supabase_admin -d postgres -Fc \
  -n cic_web > "${DEST_DIR}/cic_web_db.dump"

docker exec supabase-db pg_dump -U supabase_admin -d cic_web_auth -Fc \
  > "${DEST_DIR}/cic_web_auth_db.dump"

tar -czf "${DEST_DIR}/config_and_uploads.tar.gz" \
  -C / \
  opt/cic-web-config \
  opt/cic-web-auth \
  var/lib/cic-web/media/uploads 2>/dev/null || true

sha256sum "${DEST_DIR}/cic_web_db.dump" "${DEST_DIR}/cic_web_auth_db.dump" "${DEST_DIR}/config_and_uploads.tar.gz" > "${DEST_DIR}/SHA256SUMS"

find "${BACKUP_ROOT}" -mindepth 1 -maxdepth 1 -type d -mtime +"${RETENTION_DAYS}" -exec rm -rf {} +
echo "[backup-cic-web] Hoàn tất backup tại ${DEST_DIR}"
