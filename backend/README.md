# Backend – English 6 Global Success

REST API viết bằng Node.js + Express 5, đọc/ghi MySQL 8.4 qua `mysql2`.
Cấu trúc database ở `db/schema.sql` (database `english6`, 15 bảng).

```
backend/
├─ db/
│  ├─ schema.sql        cấu trúc database (không sửa tùy tiện)
│  └─ seed_dev.sql      dữ liệu THỬ cho dev, không phải nội dung SGK
├─ src/
│  ├─ server.js         khởi động server (đọc PORT)
│  ├─ app.js            express app: CORS, JSON, routes, xử lý lỗi
│  ├─ config/env.js     đọc biến môi trường (+ file .env khi chạy local)
│  ├─ config/db.js      pool kết nối mysql2/promise
│  ├─ routes/           /api/health, /api/units
│  ├─ middleware/       404 và lỗi -> JSON
│  └─ utils/
├─ docker-compose.yml   MySQL 8.4 cho dev
└─ .env.example         mẫu biến môi trường
```

## Yêu cầu

- Node.js 20 trở lên (đã thử với Node 24.22.1, npm 11).
- MySQL 8.4: dùng Docker Desktop **hoặc** cài MySQL Community Server 8.4 trực tiếp.

## Chạy local

Mọi lệnh chạy trong thư mục `backend/`.

### 1. Tạo file `.env`

```powershell
copy .env.example .env
```

Đổi mật khẩu trong `.env`. File này đã nằm trong `.gitignore`, không commit.
Một file `.env` dùng chung cho `docker-compose.yml` (biến `MYSQL_*`) và backend (biến `DB_*`, `PORT`, ...).

### 2a. MySQL bằng Docker

```powershell
docker compose up -d
```

Lần đầu (volume trống) container tự chạy `db/schema.sql`. Chờ `docker compose ps` báo `healthy`.
Khi dùng Docker, `DB_USER`/`DB_PASSWORD`/`DB_PORT` trong `.env` phải trùng `MYSQL_USER`/`MYSQL_PASSWORD`/`MYSQL_PORT`.

Nạp dữ liệu thử (một lần):

```powershell
docker cp db/seed_dev.sql english6-mysql:/tmp/seed_dev.sql
docker exec english6-mysql sh -c 'MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysql -uroot --default-character-set=utf8mb4 < /tmp/seed_dev.sql'
```

Làm lại từ đầu (xóa toàn bộ dữ liệu): `docker compose down -v` rồi `docker compose up -d`.

### 2b. MySQL cài trực tiếp (không có Docker)

1. Cài MySQL Community Server **8.4** (schema cần tối thiểu 8.0.16 vì dùng CHECK; bản 5.7 không chạy được).
2. Tạo database và bảng:

   ```powershell
   mysql -u root -p --default-character-set=utf8mb4 -e "source db/schema.sql"
   ```

3. Tạo tài khoản cho app (đổi mật khẩu):

   ```sql
   CREATE USER 'english6_app'@'127.0.0.1' IDENTIFIED BY 'mat_khau_cua_ban';
   GRANT SELECT, INSERT, UPDATE, DELETE ON english6.* TO 'english6_app'@'127.0.0.1';
   ```

   Rồi đặt `DB_HOST=127.0.0.1`, `DB_USER`, `DB_PASSWORD`, `DB_PORT` (thường 3306) trong `.env`.
   Bỏ qua các biến `MYSQL_*` (chỉ Docker dùng).
4. Nạp dữ liệu thử: `mysql -u root -p --default-character-set=utf8mb4 -e "source db/seed_dev.sql"`.

Không dùng `mysql ... < file.sql` trong PowerShell: PowerShell không hỗ trợ `<` và có thể làm hỏng chữ tiếng Việt.

### 3. Chạy server

```powershell
npm install
npm run dev
```

`npm run dev` dùng `node --watch`, tự khởi động lại khi sửa file trong `src/` (sửa `.env` thì phải tự chạy lại).
`npm start` để chạy bình thường. Mặc định server ở `http://localhost:4000`.

Kiểm tra: mở `http://localhost:4000/api/health`, phải thấy `"db":"ok"`.

## Biến môi trường

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `PORT` | `4000` | Cổng HTTP. Railway tự cấp biến này. |
| `NODE_ENV` | `development` | `production` thì `/api/health` không trả mã lỗi DB. |
| `CORS_ORIGIN` | `http://localhost:5173,http://127.0.0.1:5173` | Origin frontend được gọi API, cách nhau dấu phẩy. |
| `DB_HOST` | `127.0.0.1` | Máy MySQL. |
| `DB_PORT` | `3306` | Cổng MySQL. |
| `DB_NAME` | `english6` | Tên database. |
| `DB_USER` | (bắt buộc) | Tài khoản MySQL của app. |
| `DB_PASSWORD` | rỗng | Mật khẩu. |
| `DB_CONNECTION_LIMIT` | `10` | Số kết nối tối đa trong pool. |
| `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` | `true` nếu `DB_HOST` là 127.0.0.1/localhost, ngược lại `false` | Xem mục dưới. |

**Vì sao có `DB_ALLOW_PUBLIC_KEY_RETRIEVAL`:** user MySQL 8.4 mặc định dùng `caching_sha2_password`.
Khi kết nối không có TLS, client phải lấy RSA public key của server để gửi mật khẩu; mysql2 3.x mặc định chặn việc này
và báo `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`. Lỗi chỉ hiện ở lần đăng nhập đầu sau mỗi lần MySQL khởi động
(sau đó server nhớ đăng nhập), nên dễ bị tưởng là lỗi ngẫu nhiên. Với DB trên chính máy mình, backend tự bật;
DB ở máy khác thì phải đặt `true` có chủ đích (hoặc sau này chuyển sang TLS).

Không dùng gói npm `mysql` cũ: gói này không đăng nhập được user `caching_sha2_password` của MySQL 8.4.

## API

Thành công trả `{ "data": ... }` (riêng `/api/health` trả object trạng thái). Lỗi luôn có dạng:

```json
{ "error": { "code": "UNIT_NOT_FOUND", "message": "Không tìm thấy Unit có id 999" } }
```

Mã lỗi hiện có: `INVALID_ID` (400), `INVALID_JSON` (400), `NOT_FOUND` (404, sai đường dẫn), `UNIT_NOT_FOUND` (404),
`DB_UNAVAILABLE` (503), `INTERNAL_ERROR` (500). Tên trường trong JSON giữ nguyên tên cột DB (snake_case).

### `GET /api/health`

Trạng thái app và kết nối DB (`SELECT 1`, chờ tối đa 3 giây).

```json
// 200
{ "status": "ok", "db": "ok", "uptime_s": 10, "timestamp": "2026-12-18T15:09:39.365Z" }
```

```json
// 503 khi DB lỗi (db_error chỉ có khi NODE_ENV khác production)
{ "status": "error", "db": "error", "uptime_s": 25, "timestamp": "2026-12-18T15:09:54.927Z", "db_error": "ECONNREFUSED" }
```

### `GET /api/units`

Toàn bộ bảng `unit`, sắp theo `sort_order` (chưa lọc `is_published`).

```json
// 200
{
  "data": [
    { "unit_id": 1, "code": "U01", "volume": 1, "unit_type": "UNIT", "number": 1,
      "title": "[THỬ] Unit 1", "sort_order": 1, "is_published": true },
    { "unit_id": 4, "code": "R1", "volume": 1, "unit_type": "REVIEW", "number": 1,
      "title": "[THỬ] Review 1", "sort_order": 4, "is_published": true }
  ]
}
```

### `GET /api/units/:id/lessons`

Lesson của một Unit, sắp theo `sort_order`.

```json
// 200
{
  "data": [
    { "lesson_id": 3, "unit_id": 1, "code": "U01-GS", "lesson_type": "GS",
      "title": "[THỬ] Getting Started", "page_from": null, "page_to": null, "sort_order": 1 }
  ]
}
```

- `400 INVALID_ID`: `id` không phải số nguyên dương (`abc`, `0`, `-1`, ...).
- `404 UNIT_NOT_FOUND`: không có Unit với `id` đó.
- Unit có thật nhưng chưa có lesson: `200` với `"data": []`.

## Deploy Railway (chưa thử)

Không dùng file `.env`; đặt biến trong Variables của service backend, ví dụ tham chiếu tới service MySQL của Railway:
`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` lấy từ biến của service MySQL; `DB_NAME=english6`;
`DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` (mạng nội bộ Railway, không TLS); `NODE_ENV=production`;
`CORS_ORIGIN=<URL frontend>`. `PORT` do Railway tự cấp. Health check path: `/api/health`.
Phải chạy `db/schema.sql` trên MySQL của Railway trước (tài khoản cần quyền tạo database `english6`).
