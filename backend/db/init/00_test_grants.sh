#!/usr/bin/env bash
# Cho MYSQL_USER tự tạo và xóa các database test tên english6_test_<...>.
# Test xóa và nạp lại bảng, nên không được dùng chung database english6.
# - Volume mới: image mysql tự chạy file này một lần.
# - Volume cũ: chạy tay một lần (chạy lại không sao):
#     docker compose exec -T db bash /docker-entrypoint-initdb.d/00_test_grants.sh
#
# Entrypoint của image mysql `source` file .sh không có quyền thực thi. Toàn bộ lệnh
# nằm trong ( ) để set, biến và mật khẩu không lọt ra shell của entrypoint.
(
  set -euo pipefail
  export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"
  # Trong GRANT, _ và % của tên database là ký tự đại diện: \_ là dấu _ thật, % là phần
  # đuôi tùy ý (heredoc này đổi \\ thành \ và \` thành `).
  mysql --protocol=socket -uroot <<SQL
GRANT ALL ON \`english6\\_test\\_%\`.* TO '$MYSQL_USER'@'%';
SQL
  echo 'Đã cấp quyền trên các database english6_test_*.'
)
