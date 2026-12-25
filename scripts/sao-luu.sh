#!/bin/bash
# Sao lưu database và ảnh, PDF hoá đơn vào một thư mục theo giờ, giữ 14 bản gần nhất. Hướng dẫn: docs/DEPLOY.md.
#   scripts/sao-luu.sh                                  chạy tay
#   0 2 * * * /srv/thienhien/scripts/sao-luu.sh         crontab: 2 giờ sáng mỗi ngày
# BACKUP_DIR: nơi để bản sao lưu (mặc định ./sao-luu). BACKUP_KEEP: số bản giữ lại.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077 # dữ liệu khách và công nợ: chỉ chủ file đọc được

dir="${BACKUP_DIR:-sao-luu}"
keep="${BACKUP_KEEP:-14}"
name="$(date +%Y%m%d-%H%M%S)"
# Hai lần sao lưu trong cùng một giây: chờ sang giây sau, không dùng chung thư mục
while [ -e "$dir/$name" ]; do sleep 1; name="$(date +%Y%m%d-%H%M%S)"; done
tmp="$dir/.dang-ghi-$name"
mkdir -p "$tmp"
trap 'rm -rf "$tmp"' EXIT # hỏng giữa chừng thì không để lại bản dở

docker compose exec -T db pg_dump -U thienhien -Fc thienhien > "$tmp/database.dump"
docker compose exec -T admin tar czf - -C /data/uploads . > "$tmp/anh.tgz"
# Đọc lại được mới tính là đã sao lưu
docker compose exec -T db pg_restore --list < "$tmp/database.dump" > /dev/null
tar tzf "$tmp/anh.tgz" > /dev/null
mv -T "$tmp" "$dir/$name" # -T: thư mục đã có thì báo lỗi, không lồng vào trong

find "$dir" -mindepth 1 -maxdepth 1 -type d -name '20[0-9][0-9][0-9][0-9][0-9][0-9]-[0-9]*' | sort -r | tail -n "+$((keep + 1))" | xargs -r rm -rf
echo "Đã sao lưu vào $dir/$name ($(du -sh "$dir/$name" | cut -f1))"
