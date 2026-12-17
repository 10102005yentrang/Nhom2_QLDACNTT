# CR-001 — Học theo 4 kỹ năng và video cho từng Unit

| Trường | Nội dung |
|---|---|
| Mã CR | CR-001 |
| Ngày đề xuất | 2026-12-09 |
| Người đề xuất | Người dùng (PO) |
| Trạng thái | **PO đã duyệt 2026-12-09 · đã triển khai bản MVP** (xem §5) — GVHD chưa xác nhận |
| Mô tả thay đổi | (1) Mỗi tập sách hiển thị đúng cấu trúc Global Success 6: **Tập 1 = Unit 1–6 + Review 1–2 (Học kỳ I), Tập 2 = Unit 7–12 + Review 3–4 (Học kỳ II)**. (2) Mỗi Unit có 4 tab kỹ năng **Nghe · Nói · Đọc · Viết**. (3) Mỗi bài học/kỹ năng có thể kèm **video** do hệ thống (Admin, theo phiên bản học liệu) hoặc **giáo viên** (bổ sung cho lớp mình) cập nhật |
| Lý do / giá trị | Sách và giờ học trên lớp tổ chức theo 4 kỹ năng; MVP hiện mạnh về từ vựng/ngữ pháp nhưng chưa có lối vào rõ cho nghe/nói/đọc/viết. Video mẫu giúp học sinh tự luyện ở nhà; giáo viên chủ động bổ sung theo lớp |
| Loại | Thêm phạm vi |
| WBS bị ảnh hưởng | 1.2.1.2 (cây chương trình), 1.3.2.2 (learning resources), 1.3.2.3 (FE Admin), 1.3.2.4 (FE bản đồ Unit/Lesson); **thêm WP mới 1.3.2.5** |

## 1. Hiện trạng (đã kiểm tra trong repo)

| Yêu cầu | Đã có | Còn thiếu |
|---|---|---|
| Tập 1 ↔ HK I, Tập 2 ↔ HK II | ERD DB-001 v0.2 (`textbook_volumes`, `semester_book_volumes`), API `/curriculum/terms`, bộ chọn học kỳ trong prototype | `curriculum.yaml` chưa ghi Unit thuộc tập nào |
| 12 Unit + 4 Review | `curriculum.yaml` version A | — |
| 4 kỹ năng | Enum `skill` có `READING`, `LISTENING`, `SPEAKING`, `WRITING` (DB-002) cho `exercises` | Học liệu (`learning_resources`) chưa gắn kỹ năng; chưa có màn hình theo kỹ năng |
| Video | `resource_type = VIDEO_LINK` | Chưa có quy tắc nguồn video, chưa có chức năng GV thêm video cho lớp |

## 2. Thiết kế đề xuất (thay đổi tối thiểu)

### 2.1 Phân tập theo sách
Thêm `volume: T1 | T2` cho từng mục trong `curriculum.yaml`: U01–U06, R01, R02 → `T1`; U07–U12, R03, R04 → `T2`. Seed ghi vào `units.textbook_volume_id` đã có trong ERD. **Không đổi schema.**

### 2.2 Bốn kỹ năng lấy từ các phần sẵn có của sách
Không tạo bảng mới. Gắn `skill` cho học liệu và bài tập theo các phần (section) đã có:

| Tab | Lấy từ section | Hoạt động trong MVP |
|---|---|---|
| 🎧 Nghe | SKILLS_2 (Listening), GETTING_STARTED (hội thoại mở đầu) | Video/audio + câu hỏi trắc nghiệm, điền từ — chấm tự động bằng `scoring` (ADR-003) |
| 🗣 Nói | SKILLS_1 (Speaking), COMMUNICATION | Xem video mẫu → **tự ghi âm trên trình duyệt và nghe lại**; không lưu lên server, không chấm điểm (chấm phát âm vẫn ngoài MVP) |
| 📖 Đọc | SKILLS_1 (Reading) | Đoạn đọc do nhóm tự soạn + câu hỏi chấm tự động |
| ✍️ Viết | SKILLS_2 (Writing), LOOKING_BACK_PROJECT | Sắp xếp câu, điền từ (chấm tự động); câu tự viết ngắn để GV xem (không chấm tự động) |

Thay đổi dữ liệu: thêm cột `learning_resources.skill` (NULL được, dùng chung enum `skill`).

### 2.3 Video: hai nguồn, hai quy tắc

| | Video hệ thống | Video giáo viên |
|---|---|---|
| Ai thêm | Admin | GV được phân công lớp |
| Lưu ở | `learning_resources` (`VIDEO_LINK`) thuộc phiên bản học liệu | Bảng mới `class_lesson_resources` |
| Vòng đời | Theo phiên bản: sau Publish **bất biến** (ADR-002) | GV thêm/ẩn bất kỳ lúc nào, **không** tạo phiên bản học liệu mới |
| Ai thấy | Mọi HS dùng phiên bản đó | Chỉ HS trong lớp đó |

`class_lesson_resources`: `id`, `class_id` FK, `lesson_stable_key` (vd. `G6.U01.L6`, dùng `stable_key` để video không bị mất khi lớp chuyển phiên bản), `skill`, `title`, `url`, `created_by` FK users, `is_visible`, `created_at`.

**MVP chỉ lưu đường link**, không tải file video lên server (laptop demo không đủ dung lượng/băng thông). Tải file lên để ở giai đoạn mở rộng (VER-001).

### 2.4 Bảo mật và bản quyền
- Chỉ nhận URL `https` thuộc danh sách cho phép (`youtube.com`, `youtu.be`, `drive.google.com`, `vimeo.com`); hiển thị bằng iframe có `sandbox` và `referrerpolicy="strict-origin-when-cross-origin"` (YouTube từ chối phát khi không có Referer, nên chỉ gửi origin chứ không tắt hẳn); YouTube dùng `youtube-nocookie.com`.
- GV chỉ thêm/ẩn video cho lớp mình được phân công — kiểm tra ở service (SEC-001, chống IDOR). HS chỉ đọc video của lớp mình.
- Ghi audit khi thêm/ẩn video.
- Video phải do GV/nhóm tự làm hoặc có giấy phép; **không** đăng lại video/âm thanh của bộ sách (quy tắc `CLAUDE.md`). Ghi nguồn ở `D_EDUCATIONAL_CONTENT/sources-and-licenses/`.
- Ghi âm phần Nói chỉ nằm trong trình duyệt, xin quyền micro, không gửi đi đâu.

### 2.5 API bổ sung
| Method | Endpoint | Quyền |
|---|---|---|
| GET | `/lessons/:id/resources?skill=` | HS/GV/Admin trong phạm vi; trả cả video hệ thống và video của lớp HS |
| POST | `/classes/:classId/lesson-resources` | GV của lớp |
| PATCH | `/classes/:classId/lesson-resources/:id` (ẩn/hiện, sửa tiêu đề) | GV của lớp |

### 2.6 Kiểm thử
| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| TC-CR1-01 | Seed version A | Tập 1 có đúng U01–U06 + R01–R02; Tập 2 có U07–U12 + R03–R04 |
| TC-CR1-02 | GV lớp 6A thêm video cho lớp 6B | 403, ghi audit |
| TC-CR1-03 | URL `http://` hoặc domain ngoài danh sách | 400 |
| TC-CR1-04 | HS 6A mở Lesson | Thấy video hệ thống + video 6A, không thấy video 6B |
| TC-CR1-05 | Clone phiên bản A → B | Video GV (theo `stable_key`) vẫn hiện cho lớp chuyển sang B |
| TC-CR1-06 | Từ chối quyền micro ở tab Nói | Vẫn xem được video, có thông báo, không lỗi |

## 3. Đánh giá tác động (5 ràng buộc — BT01 §3.2)

| Yếu tố | Tác động | Ghi chú |
|---|---|---|
| Phạm vi | Thêm WP **1.3.2.5 "BE+FE – 4 kỹ năng và video theo lớp"**; mở rộng 1.2.1.2, 1.3.2.2–1.3.2.4 | Không đổi công nghệ cốt lõi; 1 bảng + 1 cột |
| Thời gian | +2 ngày (song song được với Sprint 2) | Ước lượng ban đầu, nhóm cần xác nhận |
| Công sức | ≈ +6 ngày công: BE 2 · FE tab + trình phát 2 · FE GV thêm video 1 · test 1 | Chưa gồm việc **soạn nội dung** đọc/nghe cho 12 Unit (thuộc v1.2 "Học liệu đầy đủ" trong VER-001) |
| Chất lượng | Tăng độ bám sách và giá trị sử dụng; thêm 6 test | Rủi ro: thiếu video thật lúc demo → dùng 2–3 video tự quay cho Unit 1–2 |
| Nguồn lực | Frontend Engineer chịu phần lớn | Backend nhỏ |

**Phương án bù (để nhóm chọn):** dời chế độ `apply` của AI Dev Assistant (sửa code sau phê duyệt, AI-002 §4) sang phiên bản sau trong VER-001, chỉ giữ `ask`/`suggest`; hoặc dời streak tập thể của lớp. MVP demo chỉ cần đủ 4 tab + video cho **Unit 1–2** (`mvp: true` trong `curriculum.yaml`).

## 4. Quyết định
| Trường | Nội dung |
|---|---|
| Quyết định | Duyệt (PO) — chờ GVHD xác nhận |
| Người duyệt | PO (người dùng) |
| Ngày | 2026-12-09 |
| Tài liệu cần nâng phiên bản khi duyệt | DOC-005, WBS.csv (thêm 1.3.2.5), DB-001/DB-002 (cột `skill`, bảng `class_lesson_resources`), API-001, UX-002, SEC-001, `curriculum.yaml` |

## 5. Ghi chú triển khai (2026-12-09)

Triển khai trong ứng dụng chung `C_APPLICATION_SOURCE/app` (chép từ kho nhóm `Nhom2_QLDACNTT/app` ngày 2026-12-09) (SQLite, Node thuần) — nơi duy nhất nhận chức năng mới theo README backend. Thiết kế PostgreSQL/Prisma ở §2 vẫn là đích; khi chuyển sang Prisma thì ánh xạ như cột "Đích" dưới đây.

| Hạng mục | Đích (§2) | Bản MVP đã làm | Lý do khác |
|---|---|---|---|
| Phân tập theo sách | `volume` trong `curriculum.yaml` | App đã có sẵn `term` (Unit 1–6 + Review 1–2 → Học kỳ I/Tập 1; còn lại → Học kỳ II/Tập 2); test *two terms, four reviews* đã phủ TC-CR1-01 | Không cần sửa |
| Video | `learning_resources` (hệ thống) + `class_lesson_resources` (lớp) | Một bảng `videos`: `class IS NULL` = video hệ thống, có `class` = video lớp | Một bảng, một luật phân quyền |
| Bất biến | Video hệ thống theo phiên bản (ADR-002) | Trigger chỉ cho phép đổi cột `visible`; muốn sửa → thêm video mới, ẩn video cũ | Giữ lịch sử mà không cần phiên bản cho link |
| URL | allowlist domain | Chỉ lưu `provider` + `videoId` đã kiểm tra; URL nhúng dựng lại từ mẫu cố định trên server | Không URL người dùng nào vào thẳng iframe |
| CSP | — | Thêm `frame-src` 3 domain nhúng và `media-src 'self' blob:` (phát lại bản ghi âm) | Cần cho video và ghi âm |

**File thay đổi:** `videos.mjs` (mới), `videos.test.mjs` (mới), `server.mjs` (route, state, CSP), `school.mjs` (xuất `classOf`), `public/app.js` (tab 4 kỹ năng, ghi âm, form video cho GV/Admin), `public/style.css`.

**API:** `POST /api/videos/add {unitId, skill, title, url}` · `POST /api/videos/visibility {id, visible}` · `GET /api/state` trả thêm `videos` (HS: video hiện của hệ thống + lớp mình; GV: thêm video đang ẩn của lớp mình; Admin: video hệ thống; Phụ huynh: rỗng).

**Kiểm chứng**
| Test | Kết quả |
|---|---|
| `npm --prefix app test` | 15/15 đạt (12 cũ + 3 mới) |
| TC-CR1-01 | Đạt bằng test có sẵn *two terms, four reviews* |
| TC-CR1-02, 03, 04 | Đạt — `videos.test.mjs` (GV lớp khác/Admin/HS không ẩn được; URL `http`, domain giả, `javascript:` bị từ chối; HS 6A không thấy video 6B) |
| TC-CR1-05 | Không áp dụng cho bản MVP: app chưa có clone phiên bản; video gắn theo `unitId` |
| TC-CR1-06 | Đạt thủ công trên trình duyệt: từ chối micro → thông báo, video vẫn xem được |
| Trình duyệt 390 px | Đạt: 4 tab chuyển đúng, chỉ 1 panel hiện, không tràn ngang; GV thêm/ẩn/hiện video |
| Chrome E2E (`browser.e2e.mjs`) | Đạt: GV thêm video qua form, HS mở tab Nói thấy đúng iframe `youtube-nocookie`, tab Nghe ẩn, không tràn ngang 390 px. Chạy bằng Playwright đi kèm `@playwright/cli` cài global: `NODE_PATH=<npm root -g>/@playwright/cli/node_modules npm run test:e2e` |

**Chưa kiểm chứng / còn lại**
- Chưa nghe thử bản ghi âm thật (trình duyệt kiểm thử chặn micro).
- Trình phát YouTube tải được khung nhúng; Vimeo chưa xác nhận phát được trong trình duyệt kiểm thử.
- Chưa có video thật của GV; nội dung đọc/nghe đầy đủ 12 Unit vẫn thuộc v1.2.

## 6. Ánh xạ sang WBS cá nhân (tài liệu chính)

Tài liệu chính của dự án là `Nhom2_QLDACNTT/Nguyễn_Hoàng_Huy_2380612877_v1/BT02_WBS_English6_CaNhan_v1.csv`; WBS kho cha (1.3.2.5) chỉ để tham khảo.

| Phần của CR-001 | WBS cá nhân | ScheduleID | Sprint | Ghi chú |
|---|---|---|---|---|
| Tab Nghe (nghe thường/chậm, video nghe) | 1.4.3.2 Luyện nghe | 37 | S3 | Đã có trong WBS |
| Tab Nói + ghi âm và nghe lại trên trình duyệt | 1.4.3.3 Ghi âm và nghe lại | 38 | S4 | Bản MVP không lưu bản ghi lên server; WBS ghi "lưu" → cần thống nhất |
| Nội dung nghe Unit 1–6 | 1.5.6, 1.5.7 Quiz, bài nghe Unit 1–3 / 4–6 | 58, 59 | S2–S3 | Nội dung, không đổi |
| Tab Đọc, Viết | — | — | — | Dùng lại đoạn đọc và Sổ học tập có sẵn |
| Video hệ thống/giáo viên theo Unit và kỹ năng | **Chưa có** | — | — | **Cần thêm dòng WBS mới** (đề xuất dưới Module F – Giáo viên và phụ huynh, 1.4.6) |

Việc chủ tài liệu chính cần làm: thêm dòng WBS cho video và quyết định ghi âm của 1.4.3.3 có lưu lên server hay không.
