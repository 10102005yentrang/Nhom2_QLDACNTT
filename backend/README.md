# Backend English 6 — Express + MySQL

Cấu hình Docker phát triển dùng chung nằm ở thư mục gốc: xem [README.md](../README.md).
API trong container lắng nghe cổng 4000; host mặc định map 3000. MySQL chỉ có mạng Docker nội bộ.

| Endpoint | Chức năng hiện có |
|---|---|
| GET /api/health | Kiểm tra backend và kết nối DB |
| POST /api/auth/register | Đăng ký, đăng nhập luôn |
| POST /api/auth/login | Đăng nhập |
| POST /api/auth/logout | Đăng xuất |
| GET /api/auth/me | Học sinh đang đăng nhập |
| GET /api/units | Danh sách Unit |
| GET /api/units/:id/lessons | Danh sách Lesson theo numeric ID |

Định dạng request, response và mã lỗi: [API Contract](../docs/system-design/API_Contract.md). Phiên đăng nhập nằm trong cookie `e6_session` ký bằng `SESSION_SECRET`; production từ chối giá trị mẫu và giá trị dưới 32 ký tự.

`db/schema.sql` tạo DB mới, `db/seed_dev.sql` tạo Unit/Lesson mẫu, `db/migrations/001_content_codes.sql` dành riêng cho schema cũ. Xem [Content Contract](db/CONTENT_CONTRACT.md) và [Data Dictionary](../docs/system-design/DataDictionary.xlsx). Không mount migration vào init và không xóa volume có dữ liệu.

Standalone ngoài Docker: cài dependencies bằng npm ci, copy backend/.env.example thành backend/.env và cấu hình DB_HOST, DB_* theo MySQL riêng, SESSION_SECRET; chạy npm run dev. Không commit file .env.

Test: `docker compose exec backend npm test` (chạy các file `test/**/*.test.js`). Test dùng database `english6_test` do `db/init/00_test_database.sh` tạo; volume có từ trước phải chạy script này một lần, xem [README.md](../README.md).

Chưa có API nộp bài, chấm điểm hoặc import SGK thực. Không coi chế độ demo frontend là backend đã triển khai.
