# API-001 — API Specification

| Thuộc tính | Giá trị |
|---|---|
| Phiên bản | v0.2 — bổ sung API Parent/Guardian; chờ nhóm/GVHD duyệt · 2026-12-05 |
| Base URL | `http://localhost:4000/api/v1` |
| AI Service (nội bộ) | `http://localhost:8000/v1` |
| Liên quan | [ARC-002](ARC-002_CONTAINER.md), [SEC-001](../security/SEC-001_SECURITY_DESIGN.md) |

Tuần 3 nhóm chuyển bảng này thành `openapi.yaml` (sinh từ zod bằng `zod-to-openapi` hoặc viết tay) và đặt cạnh file này.

## 1. Quy ước

- JSON, `camelCase`. Ngày giờ ISO-8601 UTC.
- Header bắt buộc: `Authorization: Bearer <accessToken>` (trừ `/auth/*`), `X-Request-Id` (FE sinh UUID, BE sinh nếu thiếu).
- Phân trang: `?page=1&pageSize=20` → `{ items, page, pageSize, total }`.
- Lỗi thống nhất:

```json
{
  "error": {
    "code": "VERSION_IMMUTABLE",
    "message": "Phiên bản đã phát hành, không thể chỉnh sửa.",
    "details": [{ "field": "title", "issue": "..." }],
    "requestId": "8c1e…"
  }
}
```

| HTTP | Khi nào | Mã ví dụ |
|---|---|---|
| 400 | Dữ liệu sai định dạng | `VALIDATION_FAILED` |
| 401 | Thiếu/hết hạn token | `UNAUTHENTICATED` |
| 403 | Không có quyền | `FORBIDDEN` |
| 404 | Không tồn tại **hoặc không thuộc quyền** (tránh lộ sự tồn tại) | `NOT_FOUND` |
| 409 | Xung đột trạng thái | `VERSION_IMMUTABLE`, `ATTEMPT_ALREADY_SUBMITTED` |
| 429 | Vượt giới hạn | `RATE_LIMITED` |
| 503 | AI không sẵn sàng (đã có fallback thì vẫn 200 với `isFallback:true`) | `AI_UNAVAILABLE` |

## 2. Endpoint

### 2.1 Auth
| Method | Path | Vai trò | Mô tả |
|---|---|---|---|
| POST | `/auth/login` | public | `{username, password}` → `{accessToken, user}` + cookie refresh |
| POST | `/auth/refresh` | cookie | Cấp access token mới, xoay vòng refresh token |
| POST | `/auth/logout` | auth | Thu hồi refresh token |
| GET | `/auth/me` | auth | Thông tin người dùng hiện tại |
| POST | `/auth/change-password` | auth | |

### 2.2 Người dùng, lớp
| Method | Path | Vai trò | Mô tả |
|---|---|---|---|
| GET/POST | `/admin/users` | ADMIN | Danh sách, tạo người dùng |
| PATCH | `/admin/users/{id}` | ADMIN | Khóa/mở, đổi vai trò |
| POST/DELETE | `/admin/students/{sid}/parents/{pid}` | ADMIN | Tạo/kích hoạt sau xác minh; DELETE đặt `REVOKED`, không xóa cứng |
| POST/DELETE | `/teacher/classes/{classId}/students/{sid}/parents/{pid}` | TEACHER (lớp được phân công) | Tạo/kích hoạt trong lớp được giao; DELETE đặt `REVOKED` |
| GET | `/classes` | TEACHER, ADMIN | GV: chỉ lớp được phân công |
| POST | `/classes` | ADMIN | |
| POST | `/classes/{id}/members/import` | TEACHER*, ADMIN | CSV học sinh (*lớp của mình) |
| POST | `/classes/{id}/curriculum` | ADMIN | Gán phiên bản `{versionId, effectiveFrom}` |

### 2.3 Chương trình học
| Method | Path | Vai trò | Mô tả |
|---|---|---|---|
| GET | `/textbooks` | auth | |
| GET | `/curriculum/terms?academicYear=` | auth | Trả năm học, Học kỳ I/II và ánh xạ mặc định Tập 1/Tập 2; không trả nội dung SGK |
| GET | `/students/{studentId}/progress?termCode=` | STUDENT (chủ) | Trả danh sách chương đã hoàn thành và chương đang mở khóa |
| POST | `/students/{studentId}/progress/chapters/{chapterCode}/complete?termCode=` | STUDENT (chủ) | Ghi nhận hoàn thành chương; lặp lại cùng chương là idempotent |
| DELETE | `/students/{studentId}/progress/demo` | DEMO only | Xóa tiến độ giả lập cục bộ; không dùng production |
| GET | `/curriculum-versions?textbookId=` | ADMIN | |

Walking skeleton dùng header `x-demo-student-id: student-001` để mô phỏng phạm vi của chính học sinh.
MVP production phải thay header này bằng access token và kiểm tra resource scope ở service layer.
| POST | `/curriculum-versions/{id}/clone` | ADMIN | Tạo DRAFT mới |
| GET | `/curriculum-versions/{id}/validate` | ADMIN | Danh sách lỗi trước khi phát hành |
| POST | `/curriculum-versions/{id}/publish` | ADMIN | DRAFT → PUBLISHED |
| GET | `/me/curriculum` | STUDENT | Cây Unit/Lesson theo phiên bản lớp + tiến độ |
| GET | `/lessons/{id}` | auth | Nội dung, từ vựng, knowledge points |
| POST/PATCH/DELETE | `/admin/units`, `/admin/lessons`, `/admin/exercises`, `/admin/questions` | ADMIN | Chỉ trên phiên bản DRAFT |

### 2.4 Làm bài và chấm điểm
| Method | Path | Vai trò | Mô tả |
|---|---|---|---|
| POST | `/exercises/{id}/attempts` | STUDENT | Bắt đầu; trả câu hỏi **không kèm đáp án** |
| PUT | `/attempts/{id}/answers/{questionId}` | STUDENT (chủ) | `{response}` — lưu tạm |
| POST | `/attempts/{id}/submit` | STUDENT (chủ) | Chấm; trả kết quả, giải thích, `proactiveHints` |
| GET | `/attempts/{id}` | STUDENT (chủ), TEACHER (lớp) | Chi tiết |
| GET | `/me/attempts?exerciseId=` | STUDENT | Lịch sử |

Ví dụ nộp bài — request không có `isCorrect`:

```json
POST /attempts/2b0…/submit
{}
```

```json
200 OK
{
  "score": 7, "maxScore": 10, "passed": true,
  "questions": [
    { "questionId": "…", "isCorrect": false, "yourResponse": "go",
      "correctAnswer": "goes", "knowledgePoint": "present_simple_3rd_person",
      "explanationVi": "Chủ ngữ ngôi thứ ba số ít (he/she/it) → động từ thêm -s/-es." }
  ],
  "proactiveHints": [{ "knowledgePoint": "present_simple_3rd_person", "wrongCount": 2 }]
}
```

### 2.5 Tiến độ, ôn tập
| Method | Path | Vai trò | Mô tả |
|---|---|---|---|
| GET | `/me/progress` | STUDENT | Tổng quan, XP, streak lớp |
| GET | `/parent/children` | PARENT | Danh sách HS có liên kết ACTIVE |
| GET | `/parent/children/{sid}/progress` | PARENT (liên kết ACTIVE) | Tiến độ tổng hợp và bài học hoàn thành; không có câu trả lời/hội thoại AI |

Tạo lại liên kết đã `REVOKED` chỉ sau khi nhà trường xác minh lại; giữ cùng cặp tài khoản và ghi event mới vào `audit_logs`.
| GET | `/me/reviews/due` | STUDENT | Từ vựng đến hạn |
| POST | `/me/reviews/{vocabId}` | STUDENT | `{response}` → backend chấm, đổi hộp |

### 2.6 Giáo viên
| Method | Path | Vai trò | Mô tả |
|---|---|---|---|
| GET | `/teacher/classes/{id}/overview` | TEACHER (lớp) | Tỷ lệ hoàn thành, điểm TB |
| GET | `/teacher/classes/{id}/heatmap?unitId=` | TEACHER (lớp) | Ma trận HS × knowledge point |
| GET | `/teacher/classes/{id}/students/{sid}` | TEACHER (lớp) | Lịch sử HS |

### 2.7 AI Tutor (qua Backend)
| Method | Path | Vai trò | Mô tả |
|---|---|---|---|
| POST | `/ai/tutor/hint` | STUDENT | `{attemptId, questionId, level: 1\|2}` |
| POST | `/ai/tutor/explain` | STUDENT | Sau khi nộp: `{attemptId, questionId}` |
| POST | `/ai/tutor/vocab` | STUDENT | `{vocabularyItemId, question}` |
| POST | `/ai/tutor/practice` | STUDENT | `{knowledgePointId}` → 3 câu luyện thêm (không tính điểm) |
| POST | `/ai/messages/{id}/feedback` | STUDENT (chủ) | `{value: -1\|1}` |
| GET/PUT | `/admin/settings/ai` | ADMIN | Bật/tắt AI |

Response chung:
```json
{ "messageId": "…", "mode": "HINT_1", "text": "…", "knowledgePoint": "…",
  "isFallback": false, "actions": ["HINT_2", "EXAMPLE", "PRACTICE"] }
```

## 3. API nội bộ AI Service
| Method | Path | Mô tả |
|---|---|---|
| GET | `/v1/health` | Trạng thái + model đang dùng |
| POST | `/v1/tutor/{mode}` | `mode ∈ hint1, hint2, explain, vocab, practice` |

Request body (Context Bundle — xem [AI-001 §4](../ai/AI-001_AI_TUTOR_ARCHITECTURE.md)):
```json
{
  "studentRef": "s_7f3a",
  "locale": "vi",
  "lesson": { "unit": "Unit 1 - My New School", "section": "A Closer Look 2" },
  "knowledgePoint": { "code": "present_simple_3rd_person", "explanationVi": "…" },
  "question": { "type": "FILL_BLANK", "prompt": "She ___ (go) to school by bike." },
  "studentResponse": "go",
  "attemptSubmitted": false
}
```
