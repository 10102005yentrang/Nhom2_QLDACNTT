# API Contract – Web tự học Tiếng Anh 6

Dự thảo 23/12/2026. Backend đã chốt theo các đề xuất ở mục 8, còn chờ PM và Frontend xác nhận.

Nguồn: SRS (FR-01 đến FR-11, BR-01 đến BR-07, NFR-02), SystemDiagrams SD-02/03/04, `backend/db/schema.sql`, `backend/db/CONTENT_CONTRACT.md`. Khi giao diện hiện tại khác SRS, tài liệu này theo SRS.

**Đợt 1** đủ cho luồng: đăng ký/đăng nhập → chọn Unit 1 → chọn Lesson → làm bài → nộp → xem điểm → lưu tiến độ. **Đợt 2** là phần còn lại.

## 1. Quy ước chung

- Mọi đường dẫn bắt đầu bằng `/api`. Body và kết quả là JSON, tên trường viết `snake_case` như tên cột trong database.
- Thành công trả `{ "data": ... }`. `204` không có body. `GET /api/health` giữ nguyên dạng hiện có.
- Lỗi trả `{ "error": { "code", "message" } }`. Frontend xét theo `code`, hiện `message` cho học sinh. Riêng `VALIDATION_ERROR` có thêm `fields` để báo lỗi từng ô:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Thông tin chưa hợp lệ",
    "fields": { "username": "Tên đăng nhập cần 3–32 ký tự" }
  }
}
```

- ID là số nguyên dương. Thời gian là chuỗi ISO 8601, giờ UTC. Điểm và phần trăm là số, không phải chuỗi (`mysql2` trả DECIMAL thành chuỗi, backend phải đổi).
- Trừ `health`, `register`, `login` và `logout`, mọi API đều cần đăng nhập; thiếu hoặc hết phiên trả `401 UNAUTHENTICATED`.
- Server lấy `student_id` từ phiên, không nhận từ request. Truy cập lượt làm của người khác trả `404`, giống như không tồn tại.

### Phiên đăng nhập

Server đặt cookie `e6_session` có chữ ký: `HttpOnly`, `SameSite=Lax`, `Path=/`, hạn 7 ngày, thêm `Secure` khi deploy. Frontend không đọc và không lưu cookie này; trình duyệt tự gửi vì `/api` đi qua proxy cùng địa chỉ với giao diện.

Cách này không cần thêm bảng vào database. Backend cần thêm biến `SESSION_SECRET` vào `.env.example` và `compose.yaml`.

## 2. Danh sách API

| # | Method và đường dẫn | Việc | SRS | Đợt |
|---|---|---|---|---|
| 1 | `POST /api/auth/register` | Đăng ký, đăng nhập luôn | FR-01 | 1 |
| 2 | `POST /api/auth/login` | Đăng nhập | FR-01 | 1 |
| 3 | `POST /api/auth/logout` | Đăng xuất | FR-01 | 1 |
| 4 | `GET /api/auth/me` | Học sinh đang đăng nhập | FR-01 | 1 |
| 5 | `GET /api/units` | Danh mục, trạng thái khóa, tiến độ | FR-02 | 1 |
| 6 | `GET /api/units/:id/lessons` | Lesson của một Unit | FR-02 | 1 |
| 7 | `GET /api/lessons/:id` | Lesson và danh sách hoạt động | FR-03 | 1 |
| 8 | `GET /api/activities/:id` | Nội dung, câu hỏi, bản nháp | FR-03, FR-05 | 1 |
| 9 | `POST /api/activities/:id/attempts` | Mở lượt làm bài | FR-06 | 1 |
| 10 | `PUT /api/attempts/:id/answers` | Lưu nháp | FR-06 | 1 |
| 11 | `POST /api/attempts/:id/submit` | Nộp và chấm | FR-06, FR-07 | 1 |
| 12 | `GET /api/progress` | Tiến độ chung, tiếp tục học | FR-10, FR-11 | 1 |
| 13 | `GET /api/attempts` | Lịch sử làm bài | FR-11 | 2 |
| 14 | `GET /api/attempts/:id` | Chi tiết một lượt | FR-11 (Should) | 2 |
| 15 | `PUT /api/activities/:id/self-assessment` | Bài nói, viết, Project | FR-08, FR-09 | 2 |
| 16 | `POST /api/activities/:id/confirm` | Xác nhận đã học | FR-10 | 2 |
| 17 | `GET /api/units/:id/can-do` | Danh sách Now I can | FR-09 | 2 |
| 18 | `PUT /api/can-do/:id` | Đánh dấu Now I can | FR-09 | 2 |
| 19 | `GET /api/vocabulary` | Tra từ | FR-04 (Should) | 2 |
| 20 | `PUT /api/auth/password` | Đổi mật khẩu | FR-04 (Should) | 2 |

API 5 và 6 đã có trong code nhưng chưa yêu cầu đăng nhập và chưa có trạng thái khóa. Khi sửa, phải sửa cùng lúc `scripts/smoke-dev-seed.sh`, vì script này đang gọi hai API đó mà không đăng nhập và sẽ làm CI báo lỗi.

## 3. Tài khoản

### POST /api/auth/register

```json
{ "full_name": "Học Sinh Thử", "username": "hocsinh01", "password": "mat-khau-thu" }
```

`201`, kèm cookie phiên:

```json
{ "data": { "student_id": 1, "username": "hocsinh01", "full_name": "Học Sinh Thử" } }
```

| Trường | Quy tắc |
|---|---|
| `full_name` | Bỏ khoảng trắng hai đầu, 1–150 ký tự |
| `username` | Bỏ khoảng trắng hai đầu, đổi thành chữ thường, 3–32 ký tự, chỉ gồm `a-z 0-9 _ .` |
| `password` | 6–128 ký tự, giữ nguyên khoảng trắng |

Username chỉ nhận chữ không dấu vì database so sánh không phân biệt dấu, nên `hau` và `hậu` sẽ bị coi là trùng. Ô nhập lại mật khẩu do frontend tự kiểm tra, không gửi lên.

Lỗi: `400 VALIDATION_ERROR`, `409 USERNAME_TAKEN`.

### POST /api/auth/login

Body gồm `username`, `password`. `200` trả cùng dạng với đăng ký, kèm cookie. Sai tên hay sai mật khẩu đều trả `401 INVALID_CREDENTIALS` với cùng một thông báo, để không lộ tên nào đã tồn tại.

### POST /api/auth/logout

`204`, xóa cookie. Gọi khi chưa đăng nhập vẫn trả `204`.

### GET /api/auth/me

`200` trả cùng dạng với đăng ký. Frontend gọi khi mở trang để biết còn phiên hay không.

### PUT /api/auth/password (Đợt 2)

Body gồm `current_password`, `new_password`. `204`. Sai mật khẩu hiện tại trả `400 WRONG_PASSWORD`, không dùng `401` vì `401` khiến frontend hiểu là hết phiên.

## 4. Nội dung học

### GET /api/units

```json
{
  "data": [
    {
      "unit_id": 1, "code": "U01", "volume": 1, "unit_type": "UNIT", "number": 1,
      "title": "[THỬ] Unit 1", "sort_order": 1,
      "access": "OPEN",
      "progress": { "status": "IN_PROGRESS", "done_activities": 0, "total_activities": 4, "percent": 0 }
    },
    {
      "unit_id": 2, "code": "U02", "volume": 1, "unit_type": "UNIT", "number": 2,
      "title": "[THỬ] Unit 2", "sort_order": 2,
      "access": "LOCKED",
      "progress": { "status": "NOT_STARTED", "done_activities": 0, "total_activities": 3, "percent": 0 }
    }
  ]
}
```

| `access` | Nghĩa |
|---|---|
| `OPEN` | Vào học được |
| `LOCKED` | Đã xuất bản nhưng Unit trước chưa hoàn thành |
| `COMING_SOON` | Chưa xuất bản, giao diện hiện "Sắp có" |

### GET /api/units/:id/lessons

```json
{
  "data": [
    {
      "lesson_id": 1, "unit_id": 1, "code": "U01-GS", "lesson_type": "GS",
      "title": "[THỬ] Getting Started", "page_from": null, "page_to": null, "sort_order": 1,
      "progress": { "status": "IN_PROGRESS", "done_activities": 0, "total_activities": 2, "percent": 0 }
    }
  ]
}
```

### GET /api/lessons/:id

Trả các trường của Lesson như trên và thêm `activities`, chưa có câu hỏi:

```json
{
  "data": {
    "lesson_id": 1, "unit_id": 1, "code": "U01-GS", "lesson_type": "GS",
    "title": "[THỬ] Getting Started", "page_from": null, "page_to": null, "sort_order": 1,
    "progress": { "status": "IN_PROGRESS", "done_activities": 0, "total_activities": 2, "percent": 0 },
    "activities": [
      {
        "activity_id": 101, "code": "U01-GS-A02", "sort_order": 2,
        "skill": "READING", "grading_mode": "AUTO", "activity_type": "TRUE_FALSE",
        "instruction": "Read the notice. Choose True or False.",
        "required": true, "status": "IN_PROGRESS", "percent": 50,
        "latest_score": null, "best_score": null
      }
    ]
  }
}
```

`status` của hoạt động là `NOT_STARTED`, `IN_PROGRESS` hoặc `DONE`. Hoạt động chưa xuất bản (`content_json.published` khác `true`) không xuất hiện.

### GET /api/activities/:id

```json
{
  "data": {
    "activity_id": 101, "lesson_id": 1, "code": "U01-GS-A02", "sort_order": 2,
    "skill": "READING", "grading_mode": "AUTO", "activity_type": "TRUE_FALSE",
    "instruction": "Read the notice. Choose True or False.",
    "required": true, "status": "IN_PROGRESS", "percent": 50,
    "latest_score": null, "best_score": null,
    "content": {
      "widget": null,
      "blocks": [{ "type": "TEXT", "text": "The dev club meets every Friday in Room 9." }]
    },
    "audio": null,
    "media": [],
    "questions": [
      {
        "question_id": 1001, "code": "U01-GS-A02-Q01", "sort_order": 1,
        "prompt": "The dev club meets on Monday.", "points": 1, "media_id": null,
        "input": {
          "type": "SINGLE_CHOICE",
          "choices": [{ "id": "TRUE", "label": "True" }, { "id": "FALSE", "label": "False" }]
        }
      },
      {
        "question_id": 1002, "code": "U01-GS-A02-Q02", "sort_order": 2,
        "prompt": "The dev club meets in Room 9.", "points": 1, "media_id": null,
        "input": {
          "type": "SINGLE_CHOICE",
          "choices": [{ "id": "TRUE", "label": "True" }, { "id": "FALSE", "label": "False" }]
        }
      }
    ],
    "draft": {
      "attempt_id": 501,
      "answers": [{ "question_id": 1001, "value": "FALSE" }]
    },
    "self_assessment": null
  }
}
```

- Nội dung ví dụ do nhóm tự viết, không lấy từ SGK.
- `draft` là `null` khi chưa có lượt đang làm. Mở trang không tạo lượt làm.
- `audio` và từng phần tử của `media` có dạng `{ "media_id", "media_type", "url", "duration_sec" }`.
- **Backend chỉ trả đúng các trường ở trên, không trả nguyên `content_json` hay `options_json`.** Không bao giờ trả trước khi nộp: đáp án, `answer_key`, `source_ref`, `grading_codec`, `verification_status`, bài mẫu, lời thoại bài nghe.

### Kiểu câu hỏi và cách gửi đáp án

`activity_type` cho frontend biết nên vẽ dạng bài nào. `input.type` quyết định dạng của `value`:

| `input.type` | `value` | Ví dụ | Dùng cho |
|---|---|---|---|
| `SINGLE_CHOICE` | Mã lựa chọn | `"TRUE"` | Trắc nghiệm, đúng/sai, nối, phân loại (mỗi mục là một câu) |
| `TEXT` | Chuỗi | `"pencil"` | Điền từ (mỗi chỗ trống là một câu) |
| `MULTI_CHOICE` | Mảng mã | `["A", "C"]` | Chọn nhiều đáp án |
| `MULTI_FIELD` | Object | `{ "F01": "is", "F02": "are" }` | Câu có nhiều ô, chấm cả câu |

Đợt 1 làm `SINGLE_CHOICE` và `TEXT`. Hai kiểu còn lại theo contract v2.2 trong PR 9, làm sau khi PR đó vào `main`.

Chưa trả lời là `null`. Chuỗi rỗng, mảng rỗng và object rỗng cũng tính là chưa trả lời.

## 5. Làm bài tự chấm

Trình tự: học sinh trả lời câu đầu tiên → API 9 → tự lưu bằng API 10 → nộp bằng API 11. Làm lại thì gọi API 9 lần nữa để có lượt mới.

### POST /api/activities/:id/attempts

Không có body. Có lượt nháp thì trả lại lượt đó (`200`), chưa có thì tạo mới (`201`). Mỗi học sinh có tối đa một lượt nháp cho mỗi hoạt động.

```json
{ "data": { "attempt_id": 501, "activity_id": 101, "status": "DRAFT", "answers": [] } }
```

Hoạt động không phải `AUTO` trả `409 WRONG_GRADING_MODE`.

### PUT /api/attempts/:id/answers

Chỉ cần gửi những câu vừa đổi; câu không gửi giữ nguyên. Gửi `null` để xóa câu trả lời.

```json
{ "answers": [{ "question_id": 1001, "value": "FALSE" }] }
```

```json
{ "data": { "attempt_id": 501, "answered": 1, "total": 2, "percent": 50 } }
```

Lỗi: `400 INVALID_ANSWER` (câu không thuộc hoạt động, sai kiểu, mã lựa chọn không tồn tại; khi đó không lưu câu nào), `409 ATTEMPT_SUBMITTED`.

### POST /api/attempts/:id/submit

Body giống API 10 và không bắt buộc. Nên gửi toàn bộ câu trả lời đang có trên màn hình, để không mất câu chưa kịp tự lưu.

```json
{
  "data": {
    "attempt_id": 501, "activity_id": 101, "status": "SUBMITTED",
    "submitted_at": "2026-12-23T09:30:00.000Z",
    "score": 50, "max_score": 100,
    "correct": 1, "answered": 2, "total": 2,
    "results": [
      { "question_id": 1001, "value": "FALSE", "is_correct": true, "correct_value": "FALSE" },
      { "question_id": 1002, "value": "FALSE", "is_correct": false, "correct_value": "TRUE" }
    ],
    "activity": { "status": "DONE", "percent": 100, "latest_score": 50, "best_score": 50 },
    "lesson_progress": { "status": "IN_PROGRESS", "done_activities": 1, "total_activities": 2, "percent": 50 },
    "unlocked_unit_id": null
  }
}
```

- **Nộp lại cùng `attempt_id`** (do mạng lỗi hoặc bấm hai lần) trả lại đúng kết quả cũ với `200`, bỏ qua body, không chấm lại. `unlocked_unit_id` khi đó là `null`.
- **Còn câu trống:** frontend cảnh báo trước khi gọi. Server vẫn nhận, câu trống tính 0 điểm và hoạt động chưa `DONE`.
- `correct_value` là đáp án chính (`is_primary`).
- `unlocked_unit_id` là Unit vừa được mở nhờ lần nộp này.

## 6. Tiến độ, lịch sử và phần Đợt 2

### GET /api/progress

```json
{
  "data": {
    "program": { "done_activities": 1, "total_activities": 7, "percent": 14.29 },
    "units": [
      { "unit_id": 1, "status": "IN_PROGRESS", "done_activities": 1, "total_activities": 4, "percent": 25 },
      { "unit_id": 2, "status": "NOT_STARTED", "done_activities": 0, "total_activities": 3, "percent": 0 }
    ],
    "resume": { "unit_id": 1, "lesson_id": 1, "activity_id": 101, "has_draft": false }
  }
}
```

`resume` là hoạt động học gần nhất, `null` khi chưa học gì.

### GET /api/attempts (Đợt 2)

Tham số: `activity_id` (không bắt buộc), `page` từ 1, `page_size` mặc định 20, tối đa 50. Chỉ gồm lượt đã nộp, mới nhất trước.

```json
{
  "data": [
    {
      "attempt_id": 501, "activity_id": 101, "activity_code": "U01-GS-A02",
      "unit_id": 1, "lesson_id": 1, "score": 50, "max_score": 100,
      "submitted_at": "2026-12-23T09:30:00.000Z"
    }
  ],
  "meta": { "page": 1, "page_size": 20, "total": 1 }
}
```

### GET /api/attempts/:id (Đợt 2)

Lượt đã nộp trả cùng dạng với API 11, trừ `activity`, `lesson_progress` và `unlocked_unit_id`. Lượt nháp trả cùng dạng với API 9, không có đáp án đúng.

### PUT /api/activities/:id/self-assessment (Đợt 2)

Dùng cho hoạt động `SELF`. Gửi trạng thái đầy đủ hiện tại:

```json
{ "text_answer": "My school day starts early.", "checklist": ["C01"], "confirmed": true }
```

```json
{
  "data": {
    "status": "DRAFT", "text_answer": "My school day starts early.", "word_count": 5,
    "checklist": ["C01"], "confirmed": true,
    "post_submit": {
      "sample": null,
      "checklist": [{ "id": "C01", "label": "Em đã viết đủ câu" }, { "id": "C02", "label": "Em đã đọc lại bài" }]
    }
  }
}
```

- `confirmed: false` là lưu nháp. `confirmed: true` là đã nộp hoặc bấm "Đã làm", và không quay lại `false` được.
- `post_submit` là `null` cho đến khi `confirmed` là `true` (SD-03: bài mẫu và checklist hiện sau khi nộp).
- Server tự tính `word_count` và `status`. `DONE` khi đã xác nhận, đủ mọi mục checklist và có bài viết nếu hoạt động yêu cầu.
- `self_assessment` trong API 8 có cùng dạng này.

### POST /api/activities/:id/confirm (Đợt 2)

Dùng cho hoạt động `NONE`, không có body. `200` trả `activity`, `lesson_progress`, `unlocked_unit_id` như API 11. Gọi lại không đổi kết quả. Lưu vào `self_assessment` với `confirmed` đúng và `status` là `DONE`.

### Now I can (Đợt 2)

- `GET /api/units/:id/can-do` trả mảng `{ "can_do_id", "sort_order", "statement", "checked" }`.
- `PUT /api/can-do/:id` nhận `{ "checked": true }`, trả lại mục đó.

### GET /api/vocabulary (Đợt 2)

Tham số `unit_id` hoặc `q`, cần ít nhất một. Trả mảng `{ "vocab_id", "unit_id", "word", "phonetic", "part_of_speech", "meaning_vi", "example", "audio" }`, chỉ từ các Unit đang mở. Không tìm thấy trả mảng rỗng.

## 7. Quy tắc server

### Mở khóa (BR-01)

1. Unit chưa xuất bản là `COMING_SOON`.
2. `UNIT` đầu tiên theo `sort_order` luôn mở.
3. `UNIT` khác mở khi `UNIT` liền trước đã `DONE`. `REVIEW` không nằm trong chuỗi này.
4. Không xét điểm. Lesson trong Unit đã mở được chọn tự do.
5. API 6 đến 11 và 15 đến 18 đều kiểm tra quyền Unit ở server, kể cả khi gọi thẳng.

### Chấm điểm (BR-03)

- Điểm = 100 × tổng `points` câu đúng / tổng `points` mọi câu, làm tròn 2 chữ số.
- `EXACT`: so khớp chính xác. `NORMALIZED`: đưa về Unicode NFC, bỏ khoảng trắng hai đầu, gộp khoảng trắng liền nhau, đổi thành chữ thường rồi so. So sánh trong JavaScript, không dùng phép so sánh của MySQL vì nó bỏ qua dấu.
- Đúng khi khớp một trong các `answer_key` của câu. Lưu `given_value` như học sinh nhập, chỉ chuẩn hóa lúc so.

### Tiến độ (BR-04, BR-05, BR-06)

- `AUTO`: phần trăm = số câu đã trả lời / tổng số câu. `DONE` khi đã nộp một lượt trả lời đủ mọi câu, điểm thấp vẫn tính. Database chưa có cờ câu bắt buộc, nên mọi câu đều được coi là bắt buộc.
- Lesson, Unit và chương trình tính theo số hoạt động bắt buộc đã xuất bản và `DONE`, không lấy trung bình điểm. Không có hoạt động bắt buộc nào thì không bao giờ `DONE`.
- Đã `DONE` thì giữ `DONE` khi làm lại.

### Ghi dữ liệu

- Chấm điểm, chốt lượt và cập nhật `lesson_progress` nằm trong cùng một transaction, khóa dòng `attempt` trước khi chấm.
- Database chưa có ràng buộc "một lượt nháp mỗi hoạt động", nên API 9 phải khóa dòng `student` trong transaction trước khi kiểm tra và tạo.
- Khi cập nhật vị trí học, phải gán `updated_at` rõ ràng: MySQL không tự đổi cột này nếu các cột khác giữ nguyên giá trị, và `resume` sẽ sai.
- Mật khẩu băm bằng `scrypt` có sẵn trong Node.js, mỗi mật khẩu một salt. Không ghi mật khẩu hay cookie vào log.

### Mã lỗi

| HTTP | `code` | Khi nào |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Thiếu hoặc sai trường, có `fields` |
| 400 | `INVALID_ID` | ID trên đường dẫn không phải số nguyên dương |
| 400 | `INVALID_JSON` | Body không phải JSON |
| 400 | `INVALID_ANSWER` | Đáp án sai kiểu hoặc không thuộc hoạt động |
| 400 | `WRONG_PASSWORD` | Đổi mật khẩu, sai mật khẩu hiện tại |
| 401 | `UNAUTHENTICATED` | Chưa đăng nhập hoặc hết phiên |
| 401 | `INVALID_CREDENTIALS` | Sai tên đăng nhập hoặc mật khẩu |
| 403 | `UNIT_LOCKED` | Unit chưa mở |
| 403 | `UNIT_NOT_PUBLISHED` | Unit chưa xuất bản |
| 404 | `UNIT_NOT_FOUND`, `LESSON_NOT_FOUND`, `ACTIVITY_NOT_FOUND`, `ATTEMPT_NOT_FOUND`, `CAN_DO_NOT_FOUND` | Không tồn tại, không phải của mình, hoặc hoạt động chưa xuất bản |
| 404 | `NOT_FOUND` | Không có đường dẫn này |
| 409 | `USERNAME_TAKEN` | Tên đăng nhập đã có |
| 409 | `ATTEMPT_SUBMITTED` | Lưu nháp vào lượt đã nộp |
| 409 | `WRONG_GRADING_MODE` | Gọi API không đúng loại hoạt động |
| 413 | `PAYLOAD_TOO_LARGE` | Body quá 100 KB |
| 500 | `INTERNAL_ERROR` | Lỗi server, không lộ chi tiết |
| 503 | `DB_UNAVAILABLE` | Không kết nối được MySQL |

## 8. Điểm cần PM và Frontend xác nhận

Backend đã đồng ý cột "Đề xuất" ngày 23/12/2026 và sẽ làm theo đó. PM và Frontend xác nhận hoặc góp ý ở bảng này.

| # | Câu hỏi | Đề xuất | Ảnh hưởng |
|---|---|---|---|
| 1 | Học sinh tự đăng ký hay giáo viên cấp tài khoản? | Tự đăng ký, theo FR-01 | Trang đăng ký phải có form |
| 2 | Mở Unit tiếp theo có cần đúng hết không? | Không cần, theo BR-01 | Sửa câu thông báo sau khi nộp |
| 3 | Sau đăng nhập thật dùng trang học nào? | Dùng các trang Unit → Lesson → Hoạt động của bản mẫu, thay nguồn dữ liệu bằng API | Bỏ trang bài kiểm tra 3 câu mỗi Unit |
| 4 | Phiên đăng nhập lưu thế nào? | Cookie có chữ ký, không thêm bảng | Đăng xuất chỉ xóa cookie trên máy đó; cookie bị lấy cắp vẫn dùng được đến khi hết hạn |
| 5 | Nhập sai mật khẩu nhiều lần? | Chỉ đếm vào `failed_login_count`, chưa khóa, vì chưa có cách mở khóa (TBD-04) | Chưa chống dò mật khẩu, cần xử lý trước khi công khai |
| 6 | Duyệt công thức điểm và tiến độ (TBD-02, TBD-03)? | Như mục 7 | SRS còn ghi là đề xuất |
| 7 | Review mở khi nào (TBD-01)? | Review 1/2/3/4 mở sau khi xong Unit 1–3/4–6/7–9/10–12, theo BR-07 | Không chặn Unit tiếp theo |
| 8 | Now I can lưu có/không hay mức 1–3 (DD-02)? | Có/không, vì bảng `student_can_do` chỉ lưu được vậy | Muốn mức 1–3 phải thêm cột |
| 9 | Khi deploy, giao diện và API có chung tên miền không? | Có, để cookie hoạt động | Khác tên miền thì phải đổi cách đặt cookie |

## 9. Frontend cần đổi gì

| Đang gọi | Đổi thành |
|---|---|
| `POST /api/login` | `POST /api/auth/login`, trả luôn thông tin học sinh |
| `POST /api/logout` | `POST /api/auth/logout` |
| `GET /api/state` | `GET /api/auth/me`, `GET /api/units`, `GET /api/progress` |
| `POST /api/submit` (`unitId`, `answers`) | API 9, 10, 11 theo từng hoạt động |
| `POST /api/practice`, `POST /api/exercise` | API 9, 10, 11 |
| `POST /api/account` | `PUT /api/auth/password` |
| `/api/user`, `/api/assign`, `/api/link` và các trang giáo viên, phụ huynh, quản trị | Không có, SRS ghi ngoài phạm vi |

- Hàm `api()` trong `frontend/src/api.js` hiện chỉ gửi GET và POST, cần thêm PUT. Dữ liệu nằm trong `data`. Nên giữ thêm `error.code` và `error.fields`.
- Bản mẫu gửi vị trí lựa chọn (`0`, `1`) và `true`/`false`; API dùng mã lựa chọn (`"A"`, `"TRUE"`).
- Nối và phân loại: bản mẫu gộp nhiều mục vào một câu, API tách mỗi mục thành một câu.
