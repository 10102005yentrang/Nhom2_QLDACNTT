# Backend English 6 — Express + MySQL

Cấu hình Docker phát triển dùng chung nằm ở thư mục gốc: xem [README.md](../README.md).
API trong container lắng nghe cổng 4000; host mặc định map 3000. MySQL chỉ có mạng Docker nội bộ.

| Endpoint | Chức năng hiện có |
|---|---|
| GET /api/health | Kiểm tra backend và kết nối DB |
| GET /api/units | Danh sách Unit |
| GET /api/units/:id/lessons | Danh sách Lesson theo numeric ID |

`db/schema.sql` tạo DB mới, `db/seed_dev.sql` tạo Unit/Lesson mẫu, `db/migrations/001_content_codes.sql` dành riêng cho schema cũ. Xem [Content Contract](db/CONTENT_CONTRACT.md) và [Data Dictionary](../docs/system-design/DataDictionary.xlsx). Không mount migration vào init và không xóa volume có dữ liệu.

Standalone ngoài Docker: cài dependencies bằng npm ci, copy backend/.env.example thành backend/.env và cấu hình DB_HOST, DB_* theo MySQL riêng; chạy npm run dev. Không commit file .env.

Chưa có API đăng nhập, nộp bài, chấm điểm hoặc import SGK thực. Không coi chế độ demo frontend là backend đã triển khai.
