#!/usr/bin/env bash
# Tạo database riêng cho test tự động (english6_test) và cấp quyền cho MYSQL_USER.
# Test xóa và nạp lại bảng, nên không được dùng chung database english6.
# - Volume mới: image mysql tự chạy file này một lần.
# - Volume cũ: chạy tay một lần (chạy lại không sao):
#     docker compose exec -T db bash /docker-entrypoint-initdb.d/00_test_database.sh
#
# Entrypoint của image mysql `source` file .sh không có quyền thực thi. Toàn bộ lệnh
# nằm trong ( ) để set, biến và mật khẩu không lọt ra shell của entrypoint.
(
  set -euo pipefail
  export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"
  # Trong GRANT, dấu _ của tên database là ký tự đại diện nên phải viết \_
  # (heredoc này đổi \\ thành \ và \` thành `).
  mysql --protocol=socket -uroot <<SQL
CREATE DATABASE IF NOT EXISTS english6_test
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
GRANT ALL ON \`english6\\_test\`.* TO '$MYSQL_USER'@'%';
SQL
  echo 'Database english6_test sẵn sàng.'
)
