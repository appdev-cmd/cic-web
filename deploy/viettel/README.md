# Triển khai CIC Technology Website (`web.cic.com.vn`) trên Máy chủ Viettel 84 (`171.244.61.130`)

| Thành phần | Giá trị |
| --- | --- |
| User dịch vụ | `cicweb` (system, nologin) |
| Cổng Next.js | `127.0.0.1:3025` (ứng viên deploy: `3026`) |
| GoTrue Auth riêng | `supabase-auth-cicweb` (`127.0.0.1:9996`, DB `cic_web_auth`) |
| Database ứng dụng | `supabase-db` → `postgres`, schema cô lập `cic_web` (68 bảng) |
| Symlink đang chạy | `/opt/cic-web-current` → `/opt/cic-web-releases/<UTC>` |
| Media bền vững | `/var/lib/cic-web/media/{images,upload_images,uploads}` |
| Cấu hình bí mật | `/opt/cic-web-config/.env.production` (`root:cicweb`, `640`) |
| Service | `cic-web.service` |
| Apache vhost | `/etc/apache2/sites-available/web.cic.com.vn.conf` |
| Backup | `/var/backups/cic-web` (cron `03:00` hằng ngày) |

## Cập nhật release mới
```bash
sudo bash /path/to/cic-web/deploy/viettel/deploy-release.sh --source /path/to/cic-web
curl -fsS http://127.0.0.1:3025/api/health
```

## Rollback nhanh
```bash
ls -1dt /opt/cic-web-releases/*/
sudo bash /opt/cic-web-current/deploy/viettel/deploy-release.sh --rollback /opt/cic-web-releases/<timestamp-truoc>
```

## Nạp dữ liệu `production_seed_full.sql` (khi có gói seed từ máy nguồn)
```bash
sudo bash /opt/cic-web-current/deploy/viettel/backup-cic-web.sh
sudo docker exec -i supabase-db psql --single-transaction -v ON_ERROR_STOP=1 -U supabase_admin -d postgres < /path/to/production_seed_full.sql
```
