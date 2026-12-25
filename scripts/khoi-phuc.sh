#!/bin/bash
# Khôi phục từ một bản sao lưu của scripts/sao-luu.sh. THAY TOÀN BỘ dữ liệu đang có; tự sao lưu dữ liệu đang có trước.
#   scripts/khoi-phuc.sh sao-luu/20261225-020000          hỏi lại trước khi làm
#   scripts/khoi-phuc.sh sao-luu/20261225-020000 --co     không hỏi (dùng trong script)
set -euo pipefail
from="$(realpath "${1:?Ghi thư mục bản sao lưu, ví dụ sao-luu/20261225-020000}")"
cd "$(dirname "$0")/.."
[ -s "$from/database.dump" ] && [ -s "$from/anh.tgz" ] || { echo "Thư mục $from thiếu database.dump hoặc anh.tgz"; exit 1; }

if [ "${2:-}" != "--co" ]; then
  read -r -p "Thay toàn bộ dữ liệu đang có bằng bản $(basename "$from")? Gõ 'khoi phuc' để làm: " answer
  [ "$answer" = "khoi phuc" ] || { echo "Chưa làm gì."; exit 1; }
fi

echo "Sao lưu dữ liệu đang có trước."
BACKUP_KEEP=100000 scripts/sao-luu.sh # chưa dọn bản cũ: bản sắp khôi phục có thể chính là bản cũ nhất
docker compose stop web admin
trap 'docker compose up -d web admin' EXIT # dù khôi phục lỗi thì cũng bật trang trở lại
docker compose exec -T db psql -q -U thienhien -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS thienhien WITH (FORCE)" -c "CREATE DATABASE thienhien OWNER thienhien"
docker compose exec -T db pg_restore -U thienhien -d thienhien --exit-on-error < "$from/database.dump"
docker compose run --rm -T --no-deps --entrypoint sh admin -c "find /data/uploads -mindepth 1 -delete && tar xzf - -C /data/uploads" < "$from/anh.tgz"
echo "Đã khôi phục từ $from."
