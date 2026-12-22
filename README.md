# Nhom2_QLDACNTT — English 6
Nhóm 2 – Quản lý đồ án công nghệ thông tin.

## Môi trường phát triển chung (draft)

Nhánh tích hợp dùng frontend của nhóm (`feature/R-frontend-setup` @ `7255def`) và backend đã kiểm thử (`fix/database-schema` @ `0587029`). Giữ nguyên source và tài nguyên demo của frontend; chỉ đổi kỹ thuật kết nối proxy và bỏ dependency workspace ngoài repo không được source import. Chưa có API tương thích đầy đủ với giao diện, chưa đưa dữ liệu SGK thật vào server.

### Yêu cầu

- Git, Docker Desktop/Engine với Docker Compose v2 đang chạy.
- Không cần cài Node hay MySQL riêng trên máy host: Dockerfile và Compose khóa image Node 22/MySQL 8.4, npm sử dụng lockfile.

### Lần đầu chạy (từ thư mục gốc)

Trong Git Bash hoặc shell tương đương:

```bash
cp .env.example .env
# Mở .env và thay hai mật khẩu mẫu bằng mật khẩu local riêng; không commit .env.
docker compose up -d --build --wait
docker compose ps
```

Không sao chép đè .env nếu đã có. Nếu môi trường cũ trên máy sử dụng database thật hoặc tên project Docker trùng, kiểm tra bằng docker compose ps, sao lưu DB và chọn project riêng (ví dụ `docker compose -p english6-team up -d --build --wait`; dùng cùng tham số -p cho các lệnh tiếp theo).

| Thành phần | Địa chỉ mặc định |
| --- | --- |
| Frontend | http://localhost:5173 |
| Backend | http://localhost:3000/api/health |
| Proxy frontend → backend → DB | http://localhost:5173/api/health |
| Unit demo | http://localhost:5173/api/units |
| MySQL | Nội bộ Docker, db:3306; không mở port trên máy host |

Thay BACKEND_PORT/FRONTEND_PORT trong .env nếu host đang dùng cổng đó. Trong container backend luôn là 4000, frontend 5173. MySQL lưu trong named volume; schema và seed demo tự chạy lần đầu khi volume trống. DB hiện có cần backup và migration đúng phiên bản; **không dùng down -v trên DB có dữ liệu**.

### Lệnh thường dùng

```bash
docker compose logs -f backend
docker compose logs -f frontend
docker compose exec frontend npm run build
docker compose exec frontend npm test
docker compose down
```

Source được mount cho dev; khi thay package.json/lockfile hay Dockerfile cần build lại. Không commit node_modules, dist, .env, hoặc học liệu/đáp án thật nếu chưa có quyền sử dụng. `dataset/` hiện là học liệu nguồn, không được copy vào image hay public frontend.

### Phạm vi và phần còn thiếu

- Frontend là giao diện Figma đã có; demo UI sử dụng dữ liệu giả từ nguồn gốc.
- Backend Express/MySQL hiện cung cấp health, Unit và Lesson; schema 15 bảng/106 cột/19 FK đang review tại PR #6: https://github.com/10102005yentrang/Nhom2_QLDACNTT/pull/6.
- Data Dictionary v0.2 và ERD v0.5 ở `docs/system-design/` là bản đồng bộ với SQL từ PR #6, chờ thống nhất khi review.
- Frontend cũ gọi API của app khác (login, state, submit, practice, exercise, role management). Các API đó **chưa chạy** trên backend này. Demo UI không chứng minh chức năng học tập thật đã hoàn thành.
- Tiếp theo: chốt API contract theo scope học sinh, validate/import Unit 1 vào MySQL, tích hợp ảnh/audio Cloudinary, nối UI vào API và chống lộ đáp án.
- Đây là môi trường phát triển, không phải production deployment.
