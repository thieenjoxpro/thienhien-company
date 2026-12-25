#!/bin/bash
# Thử sao lưu và khôi phục trên một stack thử đang chạy: ghi dấu, sao lưu, phá, khôi phục, kiểm dấu còn đúng.
# Xoá và ghi đè dữ liệu của stack đó, nên chỉ chạy trong CI hoặc stack thử.
set -euo pipefail
cd "$(dirname "$0")/.."
export BACKUP_DIR="$(mktemp -d)"
export BACKUP_KEEP=1 # bản đem khôi phục luôn là bản cũ nhất sắp bị dọn
sql() { docker compose exec -T db psql -qtA -U thienhien -d thienhien -v ON_ERROR_STOP=1 -c "$1"; }
upload() { docker compose exec -T admin sh -c "$1"; }

sql "INSERT INTO customers (name, kind, opening_debt, opening_at) VALUES ('Khách thử sao lưu', 'si', 123456, now())"
upload "echo dau-thu > /data/uploads/dau-thu.txt"
# Chiếm sẵn tên của giây này và hai giây sau: bản sao lưu phải ra thư mục riêng, không lồng vào thư mục đã có
taken=()
for i in 0 1 2; do taken+=("$BACKUP_DIR/$(date -d "+$i sec" +%Y%m%d-%H%M%S)"); done
mkdir -p "${taken[@]}"
BACKUP_KEEP=10 scripts/sao-luu.sh
rmdir "${taken[@]}" || { echo "RỚT: bản sao lưu nằm lồng trong thư mục đã có"; exit 1; }
saved="$(ls -d "$BACKUP_DIR"/20*)"
sql "UPDATE customers SET opening_debt = 1 WHERE name = 'Khách thử sao lưu'"
upload "rm /data/uploads/dau-thu.txt && echo thua > /data/uploads/thua.txt"

scripts/khoi-phuc.sh "$saved" --co
docker compose up -d --wait --wait-timeout 120 web admin
[ "$(sql "SELECT opening_debt FROM customers WHERE name = 'Khách thử sao lưu'")" = 123456 ] || { echo "RỚT: nợ của khách không về số cũ"; exit 1; }
[ "$(upload "cat /data/uploads/dau-thu.txt; ls /data/uploads | grep -c thua || true")" = "$(printf 'dau-thu\n0')" ] || { echo "RỚT: ảnh không về đúng như lúc sao lưu"; exit 1; }
[ "$(ls -d "$BACKUP_DIR"/20* | wc -l)" = 2 ] || { echo "RỚT: khôi phục phải tự sao lưu trước một bản"; exit 1; }
echo "đạt  sao lưu rồi khôi phục"
rm -rf "$BACKUP_DIR"
