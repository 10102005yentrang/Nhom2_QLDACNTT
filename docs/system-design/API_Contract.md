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
- Mọi API cần đăng nhập nhận header tùy chọn `X-Student-Id`: học sinh mà trang đang hiện. Khác học sinh của phiên, kể cả khi sai dạng, thì trả `409 ACCOUNT_CHANGED`, không đọc và không ghi gì. Không có header thì bỏ qua bước này. Hết phiên vẫn trả `401`. Xem "Đổi tài khoản ở tab khác" ở mục 7.

### Phiên đăng nhập

Server đặt cookie `e6_session` có chữ ký: `HttpOnly`, `SameSite=Lax`, `Path=/`, hạn 7 ngày, thêm `Secure` khi deploy. Frontend không đọc và không lưu cookie này; trình duyệt tự gửi vì `/api` đi qua proxy cùng địa chỉ với giao diện.

Cách này không cần thêm bảng vào database. Backend cần thêm biến `SESSION_SECRET` vào `.env.example` và `compose.yaml`.

Phiên hết dùng được trước hạn khi:

- Học sinh đổi mật khẩu: mọi phiên khác của tài khoản trả `401`. Phiên mang một dấu tính từ giá trị băm của mật khẩu, server so lại ở mỗi request.
- Học sinh đăng xuất: đúng phiên đó trả `401`, kể cả khi cookie đã bị chép ra. Danh sách phiên đã đăng xuất nằm trong bộ nhớ của backend, khởi động lại là mất.

### Bảo vệ khỏi trang web khác

- Request ghi (khác `GET`, `HEAD`, `OPTIONS`) mà trình duyệt báo là từ trang khác (`Sec-Fetch-Site: cross-site`) trả `403 CROSS_SITE_REQUEST`. App Android không gửi header này nên không bị ảnh hưởng.
- Mọi response có `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`. Máy chủ phục vụ giao diện khi deploy cũng phải đặt ba header này.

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

Lỗi: `400 VALIDATION_ERROR`, `409 USERNAME_TAKEN`, `429 TOO_MANY_ATTEMPTS`.

Một IP gửi 100 lần đăng ký hợp lệ trong 15 phút (kể cả trùng tên) thì phải chờ 5 phút, `Retry-After` như ở phần đăng nhập. Ngưỡng này để cả lớp chung một mạng vẫn đăng ký được.

### POST /api/auth/login

Body gồm `username`, `password`. `200` trả cùng dạng với đăng ký, kèm cookie. Sai tên hay sai mật khẩu đều trả `401 INVALID_CREDENTIALS` với cùng một thông báo, để không lộ tên nào đã tồn tại.

Chống dò mật khẩu: đếm số lần nhập sai trong 15 phút, tính từ lần sai đầu tiên.

| Đếm theo | Số lần sai | Phải chờ |
|---|---|---|
| Địa chỉ IP và tên đăng nhập | 10 | 5 phút |
| Địa chỉ IP, gộp mọi tên | 100 | 15 phút |

- Đang phải chờ thì mọi lần gọi trả `429 TOO_MANY_ATTEMPTS`, kể cả khi mật khẩu đúng. Header `Retry-After` là số giây còn lại, `message` đã ghi thời gian chờ cho học sinh.
- Đăng nhập đúng xóa số đếm của tên đó ở IP đó. Tên không tồn tại cũng bị đếm và chặn y hệt.
- Không khóa tài khoản: học sinh ở IP khác vẫn đăng nhập được, phiên đang có vẫn dùng được. `failed_login_count` chỉ để theo dõi.
- Số đếm nằm trong bộ nhớ của backend: khởi động lại là đếm lại từ đầu. IPv6 đếm theo dải /64. Cấu hình IP khi có proxy: `TRUST_PROXY` trong `backend/README.md`.

Phần này thay cho đề xuất ở điểm 5 của mục 8.

### POST /api/auth/logout

`204`, xóa cookie và hủy phiên đó. Gọi khi chưa đăng nhập vẫn trả `204`. Có `X-Student-Id` khác học sinh của phiên thì trả `409 ACCOUNT_CHANGED` và giữ nguyên phiên.

### GET /api/auth/me

`200` trả cùng dạng với đăng ký. Frontend gọi khi mở trang để biết còn phiên hay không, và gọi lại để biết ai đang đăng nhập. API này bỏ qua `X-Student-Id`.

### PUT /api/auth/password (Đợt 2)

Body gồm `current_password`, `new_password`. `204`. Sai mật khẩu hiện tại trả `400 WRONG_PASSWORD`, không dùng `401` vì `401` khiến frontend hiểu là hết phiên.

- Thiếu trường, `new_password` sai quy tắc ở phần đăng ký, hoặc trùng mật khẩu hiện tại: `400 VALIDATION_ERROR`.
- Sai mật khẩu hiện tại cũng được đếm như đăng nhập sai, nên có thể trả `429 TOO_MANY_ATTEMPTS`.
- Đổi xong thì response kèm cookie phiên mới cho máy đang dùng. Mọi máy khác phải đăng nhập lại.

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
    "unavailable_activity_count": 1,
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

`status` của hoạt động là `NOT_STARTED`, `IN_PROGRESS` hoặc `DONE`. Hoạt động chưa xuất bản (`content_json.published` khác `true`) không xuất hiện; `unavailable_activity_count` chỉ cho biết có bao nhiêu hoạt động như vậy trong Lesson.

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
      "blocks": [{ "type": "TEXT", "text": "The dev club meets every Friday in Room 9." }],
      "self_items": [],
      "self_study_note": null,
      "requires_text": false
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
- Các trường trong `content` luôn có mặt:
  - `self_items`: câu hỏi mở của bài `SELF`, `[{ "code", "prompt" }]`.
  - `self_study_note`: lời dặn khi học một mình, hoặc `null`.
  - `requires_text`: `true` khi bài `SELF` phải viết mới xác nhận được.
- Khối `CONTEXT_REF` là nội dung lấy từ một hoạt động khác, ví dụ bài đọc dùng chung: `{ "type": "CONTEXT_REF", "activity_id", "title", "blocks" }`. `title` là `instruction` của hoạt động gốc, `blocks` là các khối của nó, hình có trong `media`. Hoạt động gốc chưa xuất bản hoặc thuộc Unit chưa mở thì không có khối này.
- `self_assessment` là `null` với hoạt động không phải `SELF`, hoặc khi chưa làm. Dạng của nó: xem API 15.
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

Với `SINGLE_CHOICE` và `MULTI_CHOICE`, `input` có `choices` là `[{ "id", "label" }]`. Với `MULTI_FIELD`, `input` có `fields` là `[{ "id", "label" }]`. Với `TEXT` và `MULTI_FIELD`, `input` có `max_length` là số ký tự tối đa của mỗi ô.

- `MULTI_CHOICE`: thứ tự mã không quan trọng, server trả về theo thứ tự đã sắp xếp. Mã lặp lại trả `INVALID_ANSWER`.
- `MULTI_FIELD`: gửi các ô đang có chữ. Ô rỗng hoặc chỉ có khoảng trắng là chưa điền, không được lưu. Ô không thuộc câu trả `INVALID_ANSWER`.
- Mỗi ô nhập (`TEXT` và từng ô của `MULTI_FIELD`) dài tối đa `max_length` ký tự: 1000, trừ khi học liệu quy định khác. Dài hơn trả `INVALID_ANSWER`.
- `value` khi trả về (nháp, kết quả) và `correct_value` cùng dạng với bảng trên, không phải chuỗi JSON.

Chưa trả lời là `null`. Chuỗi rỗng, mảng rỗng và object rỗng cũng tính là chưa trả lời. Câu `MULTI_FIELD` còn thiếu ô vẫn được lưu và trả lại, nhưng tính là chưa trả lời ở `answered`, `percent` và `DONE`; nộp thì sai.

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
- `correct_value` là đáp án chính (`is_primary`). Đáp án dạng chữ giữ chữ hoa của nguồn (ví dụ `Sydney`) để hiện cho học sinh. Giao diện nên ghi chú máy chấm không phân biệt chữ hoa, chữ thường.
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
      "instruction": "Read the notice. Choose True or False.",
      "unit_id": 1, "unit_type": "UNIT", "unit_number": 1, "unit_title": "[THỬ] Unit 1",
      "lesson_id": 1, "lesson_type": "GS", "lesson_title": "[THỬ] Getting Started",
      "score": 50, "max_score": 100,
      "submitted_at": "2026-12-23T09:30:00.000Z"
    }
  ],
  "meta": { "page": 1, "page_size": 20, "total": 1 }
}
```

- Tham số sai (không phải số nguyên dương, `page_size` quá 50) trả `400 VALIDATION_ERROR`. Trang vượt quá trả mảng rỗng, `total` vẫn đúng.
- Gồm cả lượt của hoạt động đã gỡ xuất bản, nên không phải `activity_id` nào ở đây cũng mở lại được bằng API 8.

### GET /api/attempts/:id (Đợt 2)

Lượt đã nộp trả cùng dạng với API 11, trừ `activity`, `lesson_progress` và `unlocked_unit_id`. Lượt nháp trả cùng dạng với API 9, không có đáp án đúng. Xem được cả khi hoạt động đã gỡ xuất bản.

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
      "sample": [{ "code": "U01-SKILLS2-A05-S01", "text": "My school day starts at 7 a.m." }],
      "checklist": [{ "id": "C01", "label": "Em đã viết đủ câu" }, { "id": "C02", "label": "Em đã đọc lại bài" }]
    },
    "activity": { "status": "IN_PROGRESS", "percent": 50, "latest_score": null, "best_score": null },
    "lesson_progress": { "status": "IN_PROGRESS", "done_activities": 1, "total_activities": 2, "percent": 50 },
    "unlocked_unit_id": null
  }
}
```

- `confirmed: false` là lưu nháp. `confirmed: true` là đã nộp hoặc bấm "Đã làm", và không quay lại `false` được.
- `post_submit` là `null` cho đến khi `confirmed` là `true` (SD-03: bài mẫu và checklist hiện sau khi nộp).
- Server tự tính `word_count` và `status`. `DONE` khi đã xác nhận, đủ mọi mục checklist và có bài viết nếu hoạt động yêu cầu.
- `self_assessment` trong API 8 có cùng dạng này, trừ `activity`, `lesson_progress` và `unlocked_unit_id`.
- Phải gửi đủ ba trường, thiếu trả `400 VALIDATION_ERROR`. `text_answer` là chuỗi tối đa 5000 ký tự hoặc `null`; `checklist` chỉ gồm mã của hoạt động, không lặp.
- Hoạt động có `requires_text` mà bài viết trống: không xác nhận được, và đã xác nhận rồi thì không xóa trống bài được (`400`, lỗi ở `text_answer`).
- Mã trong checklist lấy từ `post_submit`, nên học sinh xác nhận trước rồi mới đánh dấu, mỗi lần đổi gửi lại API này.
- Đã `DONE` thì giữ `DONE` và 100%, kể cả khi bỏ bớt mục hay sửa bài.
- `sample` là bài mẫu theo từng `self_items` (`code` là mã mục), hoặc `null` khi bài chưa có mẫu. Bài mẫu nằm ở `content_json.self_samples`, do bộ nhập ghi từ file riêng. API 8 không trả khóa này trong `content`; học sinh chỉ thấy sau khi xác nhận.
- Hoạt động không phải `SELF` trả `409 WRONG_GRADING_MODE`.

### POST /api/activities/:id/confirm (Đợt 2)

Dùng cho hoạt động `NONE`, không có body. `200` trả `activity`, `lesson_progress`, `unlocked_unit_id` như API 11. Gọi lại không đổi kết quả. Lưu vào `self_assessment` với `confirmed` đúng và `status` là `DONE`. Hoạt động không phải `NONE` trả `409 WRONG_GRADING_MODE`.

### Now I can (Đợt 2)

- `GET /api/units/:id/can-do` trả mảng `{ "can_do_id", "sort_order", "statement", "checked" }`.
- `PUT /api/can-do/:id` nhận `{ "checked": true }`, trả lại mục đó. `checked` không phải `true`/`false` trả `400 VALIDATION_ERROR`.
- Không ảnh hưởng tiến độ. Unit chưa mở trả `403` như API 6.

### GET /api/vocabulary (Đợt 2)

Tham số `unit_id` hoặc `q`, cần ít nhất một. Trả mảng `{ "vocab_id", "unit_id", "word", "phonetic", "part_of_speech", "meaning_vi", "example", "audio" }`, chỉ từ các Unit đang mở. Không tìm thấy trả mảng rỗng.

- `audio` có dạng như ở API 8, hoặc `null`.
- `q`: tối đa 100 ký tự, tìm trong `word` và `meaning_vi`, không phân biệt hoa thường và dấu (`den ban` khớp `đèn bàn`).
- Chỉ có `q`: tối đa 100 từ, xếp từ khớp nguyên trước, rồi từ bắt đầu bằng `q`, rồi còn lại.
- Có `unit_id`: mọi từ khớp của Unit đó, theo thứ tự nhập. Có cả hai thì phải thỏa cả hai.
- Thiếu cả hai, hoặc tham số sai: `400 VALIDATION_ERROR`. Unit không có trả `404`, chưa mở trả `403`.

## 7. Quy tắc server

### Mở khóa (BR-01)

1. Unit chưa xuất bản là `COMING_SOON`.
2. `UNIT` đầu tiên theo `sort_order` luôn mở.
3. `UNIT` khác mở khi `UNIT` liền trước đã `DONE`. `REVIEW` không nằm trong chuỗi này.
4. Không xét điểm. Lesson trong Unit đã mở được chọn tự do.
5. API 6 đến 11 và 15 đến 19 đều kiểm tra quyền Unit ở server, kể cả khi gọi thẳng. API 13 và 14 thì không: bài đã làm luôn xem lại được.

### Chấm điểm (BR-03)

- Điểm = 100 × tổng `points` câu đúng / tổng `points` mọi câu, làm tròn 2 chữ số.
- `EXACT`: so khớp chính xác. `NORMALIZED`: đưa về Unicode NFC, bỏ khoảng trắng hai đầu, gộp khoảng trắng liền nhau, đổi thành chữ thường rồi so. So sánh trong JavaScript, không dùng phép so sánh của MySQL vì nó bỏ qua dấu.
- `MULTI_CHOICE`: đúng khi chọn đúng và đủ, không xét thứ tự. `MULTI_FIELD`: đúng khi mọi ô đều đúng sau khi chuẩn hóa như `NORMALIZED`. Không có điểm từng phần.
- Chuẩn hóa ở server phải trùng với bộ nhập học liệu (`backend/db/content_import`); hai bên dùng chung các ca kiểm tra trong `golden_vectors.json`.
- Câu gõ chữ (`NORMALIZED` và từng ô của `MULTI_FIELD`) bỏ qua thêm lỗi gõ nhỏ: nháy cong hoặc dấu sắc (´, \`) gõ thay dấu nháy, gạch nối giữa hai chữ cái gõ thành khoảng trắng, khoảng trắng trước `'s` và quanh dấu phẩy, `can not` thay `cannot`, dấu câu ở cuối, và `a`/`an`/`the` gõ thừa ở đầu khi đáp án không có mạo từ. Sai chính tả, thiếu `'s`, thiếu hẳn dấu phẩy, hoặc thiếu mạo từ mà đáp án có thì vẫn sai.
- Câu có `options_json.strict_article: true` (mạo từ là điều đang học: a/an/the, some/any, so sánh hơn, sở hữu) thì `a`/`an`/`the` gõ thừa cũng là sai, ví dụ `the taller`. Cờ chỉ dùng ở server, API không trả về.
- Đúng khi khớp một trong các `answer_key` của câu. Lưu `given_value` như học sinh nhập, chỉ chuẩn hóa lúc so.

### Tiến độ (BR-04, BR-05, BR-06)

- `AUTO`: phần trăm = số câu đã trả lời / tổng số câu. `DONE` khi đã nộp một lượt trả lời đủ mọi câu, điểm thấp vẫn tính. Database chưa có cờ câu bắt buộc, nên mọi câu đều được coi là bắt buộc.
- `SELF`: phần trăm = số mục checklist đã đánh dấu / tổng số mục. `DONE` khi đã xác nhận, đủ mọi mục và có bài viết nếu `requires_text`. Đủ mục mà chưa xác nhận thì là 100% nhưng chưa `DONE`.
- `NONE`: 0% hoặc 100%, `DONE` khi đã xác nhận.
- Lesson, Unit và chương trình tính theo số hoạt động bắt buộc đã xuất bản và `DONE`, không lấy trung bình điểm. Không có hoạt động bắt buộc nào thì không bao giờ `DONE`.
- Đã `DONE` thì giữ `DONE` khi làm lại.

### Đổi tài khoản ở tab khác

Các tab của một trình duyệt dùng chung cookie phiên. Em A đang mở bài ở một tab, tab khác đăng xuất rồi đăng nhập em B, thì request của tab cũ sẽ chạy bằng phiên của B.

- Frontend gửi `X-Student-Id` ở mọi request của tài khoản thật. Phần lưu nháp giữ mã của học sinh đã mở bài đó, không lấy theo tài khoản đang hiện.
- Server so header ngay sau khi đọc phiên, trước khi kiểm tra tham số và trước khi đọc hay ghi dữ liệu. Header chỉ để so, không cấp quyền gì.
- Gặp `ACCOUNT_CHANGED`, frontend bỏ màn hình của em cũ, gọi `GET /api/auth/me`, chuyển sang tài khoản đang đăng nhập và báo cho học sinh. Nháp chưa lưu của em cũ bị bỏ, không gửi nữa.
- Nếu `GET /api/auth/me` trả `401` (em mới cũng đã đăng xuất), frontend về trang đăng nhập. Nháp của em cũ còn giữ trong tab, chỉ được gửi với `X-Student-Id` của em cũ và chỉ lưu được khi chính em đó đăng nhập lại.
- Frontend cũng gọi `GET /api/auth/me` khi tab hiện lại hoặc cửa sổ nhận tiêu điểm.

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
| 403 | `CROSS_SITE_REQUEST` | Request ghi đến từ một trang web khác |
| 403 | `UNIT_LOCKED` | Unit chưa mở |
| 403 | `UNIT_NOT_PUBLISHED` | Unit chưa xuất bản |
| 404 | `UNIT_NOT_FOUND`, `LESSON_NOT_FOUND`, `ACTIVITY_NOT_FOUND`, `ATTEMPT_NOT_FOUND`, `CAN_DO_NOT_FOUND` | Không tồn tại, không phải của mình, hoặc hoạt động chưa xuất bản |
| 404 | `NOT_FOUND` | Không có đường dẫn này |
| 409 | `USERNAME_TAKEN` | Tên đăng nhập đã có |
| 409 | `ATTEMPT_SUBMITTED` | Lưu nháp vào lượt đã nộp |
| 409 | `ACCOUNT_CHANGED` | `X-Student-Id` khác học sinh của phiên |
| 409 | `WRONG_GRADING_MODE` | Gọi API không đúng loại hoạt động |
| 413 | `PAYLOAD_TOO_LARGE` | Body quá 100 KB |
| 429 | `TOO_MANY_ATTEMPTS` | Nhập sai mật khẩu hoặc đăng ký quá nhiều lần, có header `Retry-After` |
| 500 | `INTERNAL_ERROR` | Lỗi server, không lộ chi tiết |
| 503 | `DB_UNAVAILABLE` | Không kết nối được MySQL |

## 8. Điểm cần PM và Frontend xác nhận

Backend đã đồng ý cột "Đề xuất" ngày 23/12/2026 và sẽ làm theo đó. PM và Frontend xác nhận hoặc góp ý ở bảng này.

| # | Câu hỏi | Đề xuất | Ảnh hưởng |
|---|---|---|---|
| 1 | Học sinh tự đăng ký hay giáo viên cấp tài khoản? | Tự đăng ký, theo FR-01 | Trang đăng ký phải có form |
| 2 | Mở Unit tiếp theo có cần đúng hết không? | Không cần, theo BR-01 | Sửa câu thông báo sau khi nộp |
| 3 | Sau đăng nhập thật dùng trang học nào? | Dùng các trang Unit → Lesson → Hoạt động của bản mẫu, thay nguồn dữ liệu bằng API | Bỏ trang bài kiểm tra 3 câu mỗi Unit |
| 4 | Phiên đăng nhập lưu thế nào? | Cookie có chữ ký, không thêm bảng | Đăng xuất và đổi mật khẩu hủy được phiên cũ (mục 1), trừ phiên đã đăng xuất trước khi backend khởi động lại |
| 5 | Nhập sai mật khẩu nhiều lần? | Chỉ đếm vào `failed_login_count`, chưa khóa, vì chưa có cách mở khóa (TBD-04) | Chưa chống dò mật khẩu, cần xử lý trước khi công khai |
| 6 | Duyệt công thức điểm và tiến độ (TBD-02, TBD-03)? | Như mục 7 | SRS còn ghi là đề xuất |
| 7 | Review mở khi nào (TBD-01)? | Review 1/2/3/4 mở sau khi xong Unit 1–3/4–6/7–9/10–12, theo BR-07 | Không chặn Unit tiếp theo |
| 8 | Now I can lưu có/không hay mức 1–3 (DD-02)? | Có/không, vì bảng `student_can_do` chỉ lưu được vậy | Muốn mức 1–3 phải thêm cột |
| 9 | Khi deploy, giao diện và API có chung tên miền không? | Có, để cookie hoạt động | Khác tên miền thì phải đổi cách đặt cookie |

## 9. Frontend dùng API thế nào

Tài khoản thật đã gọi các API ở mục 2 (mã nguồn: `frontend/src/live/`). "Dùng tài khoản mẫu" vẫn chạy bằng dữ liệu trong trình duyệt, không gọi API.

| API cũ của bản mẫu | Đã thay bằng |
|---|---|
| `POST /api/login` | `POST /api/auth/login`, trả luôn thông tin học sinh |
| `POST /api/logout` | `POST /api/auth/logout` |
| `GET /api/state` | `GET /api/auth/me`, `GET /api/units`, `GET /api/progress` |
| `POST /api/submit`, `POST /api/practice`, `POST /api/exercise` | API 9, 10, 11 theo từng hoạt động |
| `POST /api/account` | `PUT /api/auth/password` |
| `/api/user`, `/api/assign`, `/api/link` và các trang giáo viên, phụ huynh, quản trị | Bỏ khỏi giao diện, SRS ghi ngoài phạm vi |

- Nháp: frontend gom khoảng một giây rồi gửi API 10, chỉ gồm các câu vừa đổi. Khi nộp, API 11 nhận kèm những câu chưa kịp lưu.
- Nháp chỉ được tạo (API 9) khi học sinh trả lời câu đầu tiên. Mở bài để xem thì không tạo lượt làm.
- API 10 báo `ATTEMPT_SUBMITTED` thì frontend hiện nút "Xem kết quả đã nộp", nút này gọi lại API 11.
- Nối và phân loại: mỗi mục là một câu `SINGLE_CHOICE` chung bộ `choices`. Frontend gộp thành một bảng khi `activity_type` là `MATCHING` hoặc `CLASSIFICATION` và các câu có `choices` giống hệt nhau.
- Chỗ trống trong `prompt` viết bằng từ ba dấu `_` liền nhau. Số chỗ trống bằng số ô thì ô nhập nằm ngay trong câu; không bằng thì ô nằm dưới câu.
- Ô nhập dừng ở `max_length` do API 8 trả, nên học sinh không gõ được quá giới hạn của API 10 và 11.
- API chưa có chỗ lưu từ yêu thích, mục tiêu học và lời nhắc, nên tài khoản thật không có các mục này.
