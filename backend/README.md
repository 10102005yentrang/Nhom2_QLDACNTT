# Backend English 6 — Express + MySQL

Cấu hình Docker phát triển dùng chung nằm ở thư mục gốc: xem [README.md](../README.md).
API trong container lắng nghe cổng 4000; host mặc định map 3000. MySQL chỉ có mạng Docker nội bộ.

| Endpoint | Chức năng hiện có |
|---|---|
| GET /api/health | Kiểm tra backend và kết nối DB |
| POST /api/auth/register | Đăng ký, đăng nhập luôn |
| POST /api/auth/login | Đăng nhập |
| POST /api/auth/logout | Đăng xuất |
| PUT /api/auth/password | Đổi mật khẩu |
| GET /api/auth/me | Học sinh đang đăng nhập |
| GET /api/units | Danh sách Unit, trạng thái khóa, tiến độ |
| GET /api/units/:id/lessons | Lesson của một Unit |
| GET /api/lessons/:id | Lesson và danh sách hoạt động |
| GET /api/activities/:id | Nội dung, câu hỏi, bản nháp của một hoạt động |
| POST /api/activities/:id/attempts | Mở lượt làm bài, hoặc trả lại lượt đang nháp |
| PUT /api/attempts/:id/answers | Lưu nháp |
| POST /api/attempts/:id/submit | Nộp và chấm |
| GET /api/attempts | Lịch sử làm bài, chia trang |
| GET /api/attempts/:id | Xem lại một lượt |
| PUT /api/activities/:id/self-assessment | Lưu bài tự đánh giá (nói, viết, Project) |
| POST /api/activities/:id/confirm | Xác nhận đã học |
| GET /api/units/:id/can-do | Danh sách "Now I can" |
| PUT /api/can-do/:id | Đánh dấu "Now I can" |
| GET /api/vocabulary | Tra từ |
| GET /api/progress | Tiến độ chung và vị trí tiếp tục học |

Trừ health, register, login và logout, mọi API đều cần đăng nhập.

Các quy tắc PM chưa duyệt nằm riêng trong `src/rules/`: `access.js` (mở Unit, Review), `progress.js` (tiến độ) và `scoring.js` (điểm, so khớp đáp án). Mọi thao tác ghi bài làm đi qua `withStudentLock` (`src/services/student-work.js`): một transaction, khóa dòng `student` trước tiên. Nội dung gửi cho học sinh được lọc ở `src/utils/activity-content.js`, chỉ gồm các khóa được phép.

Đáp án trong database do bộ nhập Python chuẩn hóa, nên `src/utils/text.js` phải cho kết quả trùng từng ký tự với `db/content_import/import_content.py`. Sửa một bên thì sửa cả bên kia; các ca chung nằm ở `db/content_import/golden_vectors.json`.

## Chống dò mật khẩu và TRUST_PROXY

Đăng nhập và đổi mật khẩu sai 10 lần cho một tên ở một IP thì chờ 5 phút, 100 lần ở một IP thì chờ 15 phút (`src/services/password-guard.js`). Bộ đếm nằm trong bộ nhớ, tối đa 10.000 khóa mỗi loại: khởi động lại là mất, và chạy nhiều tiến trình backend thì mỗi tiến trình đếm riêng. Đăng ký cũng bị giới hạn: 100 tài khoản một IP trong 15 phút rồi chờ 5 phút (`src/services/registration-guard.js`).

`TRUST_PROXY` là số proxy của nhóm đứng trước backend, từ 0 đến 10, để backend lấy đúng IP học sinh từ header `X-Forwarded-For`:

| Cách chạy | `TRUST_PROXY` |
|---|---|
| Trình duyệt gọi thẳng backend | `0` (mặc định, bỏ qua header) |
| `compose.yaml`: trình duyệt → Vite → backend | `1` (đã đặt sẵn) |
| Deploy sau một Nginx hoặc nền tảng có một proxy | `1` |
| Deploy sau CDN rồi tới Nginx | `2` |

Khi deploy:

- Đặt thấp hơn thực tế thì mọi học sinh bị coi là chung một IP, 100 lần sai là cả trường phải chờ. Đặt cao hơn thực tế thì kẻ dò tự ghi được IP giả và không bao giờ bị chặn.
- Mỗi proxy phải nối thêm IP nó nhìn thấy vào `X-Forwarded-For`. Với Nginx: `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`.
- Đặt từ 1 trở lên thì không mở cổng backend ra ngoài. Gọi thẳng vào cổng đó là giả được IP; trong `compose.yaml` cổng này chỉ nghe ở `127.0.0.1`.
- Docker Desktop thay IP máy khách bằng IP gateway của Docker, nên trên máy cá nhân mọi trình duyệt thường hiện chung một IP.

## Tài liệu và chạy

Định dạng request, response và mã lỗi: [API Contract](../docs/system-design/API_Contract.md). Phiên đăng nhập nằm trong cookie `e6_session` ký bằng `SESSION_SECRET`; production từ chối giá trị mẫu và giá trị dưới 32 ký tự.

- Đổi mật khẩu làm mọi phiên cũ hết dùng được (`src/utils/session.js`). Đăng xuất hủy đúng phiên đó, nhưng danh sách hủy nằm trong bộ nhớ: khởi động lại, hoặc chạy nhiều tiến trình, thì cookie đã đăng xuất mà bị chép ra vẫn dùng được đến khi hết hạn.
- `src/middleware/browser-security.js` đặt header bảo vệ và chặn request ghi từ trang web khác. Khi deploy, máy chủ phục vụ giao diện phải đặt cùng ba header.

`db/schema.sql` tạo DB mới, `db/seed_dev.sql` tạo Unit/Lesson mẫu, `db/seed_dev_activities.sql` tạo hoạt động, từ vựng và mục "Now I can" mẫu, `db/migrations/001_content_codes.sql` dành riêng cho schema cũ. Xem [Content Contract](db/CONTENT_CONTRACT.md) và [Data Dictionary](../docs/system-design/DataDictionary.xlsx). Không mount migration vào init và không xóa volume có dữ liệu.

Standalone ngoài Docker: cài dependencies bằng npm ci, copy backend/.env.example thành backend/.env và cấu hình DB_HOST, DB_* theo MySQL riêng, SESSION_SECRET; chạy npm run dev. Không commit file .env.

Test: `docker compose exec backend npm test` (chạy các file `test/**/*.test.js`). Mỗi file test tự tạo rồi xóa một database `english6_test_*`; quyền tạo do `db/init/00_test_grants.sh` cấp, volume có từ trước phải chạy script này một lần, xem [README.md](../README.md).

Đây là đủ 20 API của contract. Chưa có: bài mẫu của bài `SELF` (`post_submit.sample` luôn là `null`) và học liệu thật đã duyệt. Frontend đã nối vào các API này khi học sinh dùng tài khoản thật. Không coi chế độ "Dùng tài khoản mẫu" là backend đã triển khai.
