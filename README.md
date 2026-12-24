# Nhom2_QLDACNTT — English 6
Nhóm 2 – Quản lý đồ án công nghệ thông tin.

## Môi trường phát triển chung (draft)

Nhánh tích hợp dùng frontend của nhóm (`feature/R-frontend-setup` @ `7255def`) và backend đã kiểm thử (`fix/database-schema` @ `0587029`). Giữ nguyên source và tài nguyên demo của frontend; chỉ đổi kỹ thuật kết nối proxy và bỏ dependency workspace ngoài repo không được source import. Giao diện đã nối vào API của backend này; chưa đưa dữ liệu SGK thật vào server.

### Yêu cầu

- Git, Docker Desktop/Engine với Docker Compose v2 đang chạy.
- Không cần cài Node hay MySQL riêng trên máy host: Dockerfile và Compose khóa image Node 22/MySQL 8.4, npm sử dụng lockfile.

### Lần đầu chạy (từ thư mục gốc)

Trong Git Bash hoặc shell tương đương:

```bash
cp .env.example .env
# Mở .env, thay hai mật khẩu mẫu bằng mật khẩu local riêng và thay SESSION_SECRET
# bằng kết quả của lệnh: openssl rand -hex 32. Không commit .env.
docker compose up -d --build --wait
docker compose ps
```

Không sao chép đè .env nếu đã có. Nếu môi trường cũ trên máy sử dụng database thật hoặc tên project Docker trùng, kiểm tra bằng docker compose ps, sao lưu DB và chọn project riêng (ví dụ `docker compose -p english6-team up -d --build --wait`; dùng cùng tham số -p cho các lệnh tiếp theo).

### Đã có .env và database từ trước

Docker Compose báo thiếu `SESSION_SECRET` (khóa ký cookie đăng nhập) nếu .env được tạo trước khi có biến này. Không cần xóa volume:

```bash
printf '\nSESSION_SECRET=%s\n' "$(openssl rand -hex 32)" >> .env   # chỉ chạy một lần
docker compose up -d --build --wait
# Cho phép tạo database riêng cho test; volume mới thì tự có, chạy lại không sao.
docker compose exec -T db bash /docker-entrypoint-initdb.d/00_test_grants.sh
# Nạp hoạt động thử cho Unit 1 và Unit 2. Chạy lại không sao: chỉ thêm dòng còn thiếu.
# Unit 1 có thêm hoạt động bắt buộc, nên học sinh thử đã xong Unit 1 phải làm tiếp phần mới.
docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot < /docker-entrypoint-initdb.d/03_seed_dev_activities.sql'
```

Trong Git Bash trên Windows, chạy `export MSYS_NO_PATHCONV=1` trước hai lệnh cuối để đường dẫn trong container không bị đổi. Đổi `SESSION_SECRET` thì mọi người đang đăng nhập phải đăng nhập lại.

### Địa chỉ

| Thành phần | Địa chỉ mặc định |
| --- | --- |
| Frontend | http://localhost:5173 |
| Backend | http://localhost:3000/api/health |
| Proxy frontend → backend → DB | http://localhost:5173/api/health |
| Unit demo (cần đăng nhập) | http://localhost:5173/api/units |
| MySQL | Nội bộ Docker, db:3306; không mở port trên máy host |

Thay BACKEND_PORT/FRONTEND_PORT trong .env nếu host đang dùng cổng đó. Trong container backend luôn là 4000, frontend 5173. MySQL lưu trong named volume; schema và seed demo tự chạy lần đầu khi volume trống. DB hiện có cần backup và migration đúng phiên bản; **không dùng down -v trên DB có dữ liệu**.

### Xử lý trùng port (không xóa database)

Nếu đã có project khác chiếm 3000 hoặc 5173, chọn port host trống trên máy (ví dụ BACKEND_PORT=3001, FRONTEND_PORT=5180 trong **file .env cá nhân**). Trên Windows, kiểm tra bằng `netstat -ano` hoặc PowerShell `Get-NetTCPConnection` (port không có listener vẫn có thể được Windows giữ chỗ). Nếu báo lỗi **port is already allocated** / **ports are not available**, thử một port trống khác. Không thay port nội bộ và không chỉnh compose.yaml.

Nếu build đã xong mà frontend không khởi động do xung đột port, sửa .env, rồi chạy lại với **đúng tên project đang kiểm thử**:

```bash
docker compose -p english6-team-test up -d --wait
docker compose -p english6-team-test ps -a
bash scripts/smoke-dev-seed.sh -p english6-team-test
```

Nếu dùng project mặc định thì bỏ `-p english6-team-test` ở cả ba lệnh. Script smoke kiểm tra 3 container healthy, frontend HTML, health của backend/DB trực tiếp và qua proxy, 4 Unit/8 Lesson Unit 1 mẫu, "Now I can", tra từ, lịch sử làm bài trống và việc phải đăng nhập mới xem được; script tự đăng ký một học sinh thử rồi xóa khi kết thúc (chỉ dùng với DB khởi tạo từ seed_dev.sql; không áp dụng số lượng đó cho DB đã import học liệu thật). Script tự lấy port host từ Docker, không cần Node trên host và không in mật khẩu. Nếu frontend chưa healthy, xem `docker compose -p english6-team-test logs --tail=50 frontend`. Không reset database hoặc dừng môi trường khác để xử lý lỗi port.

### Lệnh thường dùng

```bash
docker compose logs -f backend
docker compose logs -f frontend
docker compose exec frontend npm run build
docker compose exec frontend npm test
docker compose exec backend npm test
docker compose down
```

Test backend tự tạo rồi xóa các database riêng `english6_test_*`, không đụng dữ liệu trong `english6`.

Source được mount cho dev; khi thay package.json/lockfile hay Dockerfile cần build lại. Không commit node_modules, dist, .env, hoặc học liệu/đáp án thật nếu chưa có quyền sử dụng. `dataset/` hiện là học liệu nguồn, không được copy vào image hay public frontend.

### Database thử với học liệu thật (chỉ trên máy cá nhân)

Học liệu thật chưa được duyệt nội dung và quyền sử dụng nên không nằm trong repo và **không được dùng cho bản công khai**. Thành viên có cặp file riêng có thể xem thử bằng database `english6_trial`, tách khỏi `english6`:

```bash
bash scripts/create-trial-db.sh /duong/dan/Content.json /duong/dan/ServerOnly.json   # hình, audio: đặt TRIAL_MEDIA_DIR trong .env
docker compose -f compose.yaml -f compose.trial.yaml up -d --wait   # backend dùng english6_trial
docker compose up -d --wait                                         # quay lại english6
```

Dùng project riêng thì thêm `-p ten-project` vào cuối lệnh đầu và vào hai lệnh sau. Tài khoản của hai database tách nhau, nên đăng ký lại khi đổi. Các lớp chặn, cách làm lại từ đầu (`--reset`) và danh sách hoạt động bị giữ lại: [README của bộ nhập](backend/db/content_import/README.md).

### Phạm vi và phần còn thiếu

- Frontend: tài khoản đăng ký thật dùng API của backend này. "Dùng tài khoản mẫu" vẫn chạy bằng dữ liệu giả trong trình duyệt, không chứng minh chức năng học tập thật. Chi tiết: [frontend/README.md](frontend/README.md).
- Backend Express/MySQL đã có đủ 20 API của [API Contract](docs/system-design/API_Contract.md): tài khoản, Unit, Lesson, hoạt động, làm bài tự chấm, bài tự đánh giá, lịch sử, mở khóa Unit, tiến độ, "Now I can" và tra từ. Danh sách endpoint và cấu hình proxy khi deploy: [backend/README.md](backend/README.md).
- Schema 15 bảng/106 cột/19 FK đang review tại PR #6: https://github.com/10102005yentrang/Nhom2_QLDACNTT/pull/6.
- Data Dictionary v0.2 và ERD v0.5 ở `docs/system-design/` là bản đồng bộ với SQL từ PR #6, chờ thống nhất khi review.
- Trang giáo viên, phụ huynh, quản trị đã gỡ khỏi giao diện vì SRS ghi ngoài phạm vi; mã nguồn cũ còn giữ để tham khảo.
- Tiếp theo: PM và Frontend xác nhận mục 8 của API Contract, validate/import Unit 1 vào MySQL, tích hợp ảnh/audio Cloudinary.
- Đây là môi trường phát triển, không phải production deployment.
