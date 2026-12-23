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
| GET /api/units | Danh sách Unit, trạng thái khóa, tiến độ |
| GET /api/units/:id/lessons | Lesson của một Unit |
| GET /api/lessons/:id | Lesson và danh sách hoạt động |
| GET /api/activities/:id | Nội dung, câu hỏi, bản nháp của một hoạt động |
| POST /api/activities/:id/attempts | Mở lượt làm bài, hoặc trả lại lượt đang nháp |
| PUT /api/attempts/:id/answers | Lưu nháp |
| POST /api/attempts/:id/submit | Nộp và chấm |
| GET /api/progress | Tiến độ chung và vị trí tiếp tục học |

Trừ health, register, login và logout, mọi API đều cần đăng nhập.

Các quy tắc PM chưa duyệt nằm riêng trong `src/rules/`: `access.js` (mở Unit, Review), `progress.js` (tiến độ) và `scoring.js` (điểm, so khớp đáp án). Mọi thao tác làm bài (`src/services/attempt.js`) chạy trong một transaction và khóa dòng `student` trước tiên. Nội dung gửi cho học sinh được lọc ở `src/utils/activity-content.js`, chỉ gồm các khóa được phép.

Định dạng request, response và mã lỗi: [API Contract](../docs/system-design/API_Contract.md). Phiên đăng nhập nằm trong cookie `e6_session` ký bằng `SESSION_SECRET`; production từ chối giá trị mẫu và giá trị dưới 32 ký tự.

`db/schema.sql` tạo DB mới, `db/seed_dev.sql` tạo Unit/Lesson mẫu, `db/seed_dev_activities.sql` tạo hoạt động mẫu, `db/migrations/001_content_codes.sql` dành riêng cho schema cũ. Xem [Content Contract](db/CONTENT_CONTRACT.md) và [Data Dictionary](../docs/system-design/DataDictionary.xlsx). Không mount migration vào init và không xóa volume có dữ liệu.

Standalone ngoài Docker: cài dependencies bằng npm ci, copy backend/.env.example thành backend/.env và cấu hình DB_HOST, DB_* theo MySQL riêng, SESSION_SECRET; chạy npm run dev. Không commit file .env.

Test: `docker compose exec backend npm test` (chạy các file `test/**/*.test.js`). Mỗi file test tự tạo rồi xóa một database `english6_test_*`; quyền tạo do `db/init/00_test_grants.sh` cấp, volume có từ trước phải chạy script này một lần, xem [README.md](../README.md).

Đây là đủ 12 API Đợt 1 của contract. Chưa có: các API Đợt 2 (lịch sử làm bài, bài SELF/NONE, Now I can, tra từ, đổi mật khẩu) và import SGK thực. Câu `MULTI_CHOICE`, `MULTI_FIELD` hiện ra được nhưng chưa nhận đáp án và chưa chấm. Frontend chưa nối vào các API này. Không coi chế độ demo frontend là backend đã triển khai.
