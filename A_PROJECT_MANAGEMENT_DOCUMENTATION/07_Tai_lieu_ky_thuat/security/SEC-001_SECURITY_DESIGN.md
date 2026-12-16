# SEC-001 — Security Design

| Thuộc tính | Giá trị |
|---|---|
| Phiên bản | v0.2 — bổ sung quyền Parent/Guardian; chờ nhóm/GVHD duyệt · 2026-12-05 |
| Liên quan | [API-001](../architecture/API-001_API_SPEC.md), [AI-001 §7](../ai/AI-001_AI_TUTOR_ARCHITECTURE.md), [AI-002](../../../B_AI_ASSISTANT/architecture/AI-002_AI_DEV_ASSISTANT_ARCHITECTURE.md) |

Người dùng chính là trẻ em 11–12 tuổi ⇒ ưu tiên **tối thiểu hóa dữ liệu**. Nhóm cần đối chiếu quy định bảo vệ dữ liệu cá nhân hiện hành của Việt Nam (Nghị định 13/2023/NĐ-CP và văn bản thay thế/bổ sung) khi viết báo cáo.

## 1. Mô hình mối đe dọa (STRIDE rút gọn)

| Mối đe dọa | Ví dụ trong LinguaFlow | Biện pháp | Test |
|---|---|---|---|
| **S**poofing | Đoán mật khẩu HS | Băm argon2id/bcrypt, khóa tạm sau 5 lần sai, rate limit `/auth/login` | TC-SEC-01 |
| **T**ampering | Sửa request để gửi `isCorrect:true` | Backend chấm ([ADR-003](../architecture/adr/ADR-003_server-side-scoring.md)), `zod.strict()` | TC-SCO-03 |
| **R**epudiation | Admin sửa nội dung rồi chối | `audit_logs` before/after | TC-SEC-05 |
| **I**nformation disclosure | HS xem bài HS khác; Parent xem HS chưa liên kết; AI lộ đáp án | Kiểm tra phạm vi/link ACTIVE ở service; trả 404; Answer Guard | TC-SEC-02, TC-SEC-06/07, TC-AI-02 |
| **D**enial of service | Spam AI làm treo laptop | Rate limit, hàng đợi Ollama, timeout | TC-AI-04 |
| **E**levation of privilege | HS gọi `/admin/*`; GV tạo link ngoài lớp được giao | Middleware `authorize(roles)` + kiểm tra phạm vi lớp ở service | TC-SEC-03/08 |

## 2. Ma trận phân quyền (RBAC + phạm vi)

| Tài nguyên | STUDENT | TEACHER | PARENT | ADMIN |
|---|---|---|---|---|
| Nội dung học (Published) của lớp mình | Đọc | Đọc | — | Đọc |
| Nội dung Draft | — | — | — | CRUD |
| Phát hành phiên bản | — | — | — | ✅ |
| Lượt làm bài chi tiết | Của mình | HS trong lớp được phân công | — | Tất cả (đọc) |
| Tiến độ tổng hợp | Của mình | Lớp được phân công | HS có liên kết ACTIVE | Tất cả |
| Heatmap lớp | — | Lớp được phân công | — | Tất cả |
| Người dùng | Hồ sơ mình | HS lớp mình (đọc, nhập CSV) | Hồ sơ mình | CRUD |
| AI Tutor | Dùng | Xem log lớp mình | — | Bật/tắt, xem log |

**Phụ huynh:** chỉ Admin hoặc GV được phân công mới tạo/thu hồi liên kết sau khi nhà trường xác minh quan hệ. Mỗi truy vấn phải kiểm tra `parent_id` + `student_id` + trạng thái `ACTIVE` tại service; không dựa vào việc ẩn nút ở Frontend. Phụ huynh chỉ xem tiến độ tổng hợp và bài học hoàn thành, không xem câu trả lời, hội thoại AI hoặc hồ sơ HS khác. Thu hồi liên kết chặn truy cập ngay và giữ audit history.

**Hai lớp kiểm tra:** (1) vai trò ở middleware, (2) **phạm vi** ở service — ví dụ `AttemptService.getForUser(attemptId, user)` truy vấn `WHERE id = ? AND student_id = ?` hoặc kiểm tra lớp của GV. Frontend ẩn nút chỉ để tiện, **không phải** biện pháp bảo mật.

## 3. Xác thực và phiên

| Hạng mục | Thiết kế |
|---|---|
| Access token | JWT HS256, 15 phút, chứa `sub`, `role`; giữ trong bộ nhớ FE (không localStorage) |
| Refresh token | Ngẫu nhiên 256-bit, lưu **băm** trong `refresh_tokens`, cookie `httpOnly; Secure; SameSite=Strict`, 7 ngày, xoay vòng mỗi lần dùng |
| Đăng xuất | Thu hồi refresh token |
| Mật khẩu | ≥ 8 ký tự; HS lớp 6 có thể được GV cấp và đổi lần đầu |
| Bí mật | `JWT_SECRET`, `AI_INTERNAL_KEY`, `DATABASE_URL` chỉ ở `.env`, có `.env.example` không chứa giá trị thật |

## 4. Bảo vệ ứng dụng web

- `helmet` (CSP, X-Frame-Options…), CORS chỉ cho origin FE.
- Mọi input qua `zod`; Prisma tham số hóa (không `$queryRawUnsafe`).
- Nội dung Markdown hiển thị qua thư viện sanitize (chống XSS từ học liệu).
- Upload ảnh/audio (Admin): kiểm tra MIME + kích thước ≤ 2 MB, đổi tên ngẫu nhiên.
- Log không chứa mật khẩu, token, nội dung chat đầy đủ của HS.
- `npm audit` / `pip-audit` trong CI.

## 5. An toàn AI

| Hệ thống | Biện pháp chính |
|---|---|
| AI Tutor | Pseudonym, Answer Guard, input filter, output validator, rate limit, công tắc tắt AI |
| AI Dev Assistant | Policy Engine (allowlist đường dẫn và lệnh), chặn `.env*`/khóa, duyệt từng diff, audit log JSONL — xem [AI-002](../../../B_AI_ASSISTANT/architecture/AI-002_AI_DEV_ASSISTANT_ARCHITECTURE.md) |

## 6. Dữ liệu thử nghiệm
Chỉ dùng dữ liệu giả (`Học sinh 01`, `s_0001`). **Không** dùng tên, ảnh, bài làm thật của học sinh khi thử AI hoặc demo.

## 7. Checklist trước demo
- [ ] Đổi toàn bộ secret mặc định
- [ ] Chạy bộ test bảo mật TC-SEC-01..09 xanh
- [ ] Thử thủ công: HS A mở URL attempt của HS B → 404
- [ ] Thử thủ công: HS gọi `POST /curriculum-versions/x/publish` → 403
- [ ] Parent chỉ đọc được tiến độ HS có liên kết ACTIVE; thử HS khác → 404
- [ ] Thu hồi liên kết Parent–Student, xác nhận request kế tiếp bị từ chối và audit event còn lại
- [ ] Tắt Ollama → trang học vẫn chạy
