# DB-001 — Database Design & ERD

| Thuộc tính | Giá trị |
|---|---|
| Dự án | LinguaFlow English Grade 6 (LF-G6-2026) |
| Phiên bản | v1.1 — baseline v1.0 + bổ sung từ DOC-003 §6 |
| Ngày | 2026-12-01 |
| CSDL | PostgreSQL (ORM: Prisma) |
| Liên quan | DOC-003 Competitor Analysis, AI-001 AI Tutor, UX-002 Wireframes |

## 1. Nguyên tắc thiết kế

1. Tách chương trình học khỏi tài khoản học sinh.
2. Tách học liệu khỏi câu hỏi.
3. Tách lần trả lời (`question_attempts`) khỏi kết quả bài kiểm tra (`quiz_attempts`).
4. Lưu phiên bản chương trình (`curriculum_versions`), không ghi đè chương trình mà học sinh đã dùng.
5. Lưu lịch sử học tập; kết quả cũ không đổi khi nội dung câu hỏi bị sửa.
6. Không phụ thuộc một bộ sách cố định trong cấu trúc database.
7. **(v1.1)** Mỗi câu hỏi gắn một *điểm kiến thức* → phân tích lỗi theo kiến thức, không chỉ theo điểm số.
8. **(v1.1)** Từ vựng là dữ liệu có cấu trúc, nhập một lần, dùng để sinh nhiều dạng bài.

## 2. Thay đổi so với baseline v1.0

| # | Thay đổi | Loại | Phục vụ | Nguồn |
|---|---|---|---|---|
| 1 | Bảng `knowledge_points`; cột `questions.knowledge_point_id` | Bảng mới + FK | Dashboard GV theo điểm kiến thức, ngữ cảnh AI Tutor | DOC-003 §3.2, §3.5 |
| 2 | Cột `exercises.skill`, `exercises.cefr_level` | Cột mới | Biểu đồ năng lực theo 4 kỹ năng | DOC-003 §3.5 |
| 3 | Bảng `vocabulary_items` và `vocabulary_reviews` | 2 bảng mới | Ôn tập ngắt quãng Leitner 5 hộp | DOC-003 §3.1, §6 |
| 4 | Cột `exercises.generator`, bảng nối `exercise_vocabulary` | Cột + bảng nối | Exercise Engine dạng template | DOC-003 §3.4 |
| 5 | Cột `quiz_attempts.status`, `submitted_at` | Cột mới | **Answer Guard**: AI chỉ thấy đáp án khi attempt đã `SUBMITTED` | DOC-003 §3.2 |
| 6 | Bảng `help_triggers` | Bảng mới | Proactive Help Rule (sai ≥ 2 lần cùng điểm kiến thức) | DOC-003 §3.2 |
| 7 | Bảng `class_streaks` | Bảng mới | Streak tập thể của lớp | DOC-003 §3.1 |
| 8 | Cột `question_attempts.is_correct` | Cột mới | Backend lưu kết quả chấm từng câu → R5 và heatmap không phải chấm lại | Hệ quả của #1, #6 |

Không có bảng nào của v1.0 bị xóa hoặc đổi tên → không phá vỡ API đã thống nhất.

## 3. ERD

```mermaid
erDiagram
    ROLE ||--o{ USER : assigns
    USER ||--o{ CLASS_MEMBER : joins
    CLASS ||--o{ CLASS_MEMBER : contains
    CLASS ||--o| CLASS_STREAK : "has (v1.1)"

    TEXTBOOK ||--o{ CURRICULUM_VERSION : versions
    CURRICULUM_VERSION ||--o{ UNIT : contains
    CURRICULUM_VERSION ||--o{ KNOWLEDGE_POINT : "defines (v1.1)"
    UNIT ||--o{ LESSON : contains
    UNIT ||--o{ VOCABULARY_ITEM : "introduces (v1.1)"
    LESSON ||--o{ LEARNING_RESOURCE : includes
    LESSON ||--o{ EXERCISE : contains
    EXERCISE ||--o{ QUESTION : contains
    EXERCISE ||--o{ EXERCISE_VOCABULARY : "uses (v1.1)"
    VOCABULARY_ITEM ||--o{ EXERCISE_VOCABULARY : "used in (v1.1)"
    KNOWLEDGE_POINT ||--o{ QUESTION : "tests (v1.1)"
    QUESTION ||--o{ ANSWER_OPTION : has

    USER ||--o{ QUIZ_ATTEMPT : takes
    EXERCISE ||--o{ QUIZ_ATTEMPT : attempted
    QUIZ_ATTEMPT ||--o{ QUESTION_ATTEMPT : contains
    QUESTION ||--o{ QUESTION_ATTEMPT : answered
    USER ||--o{ STUDENT_PROGRESS : has
    LESSON ||--o{ STUDENT_PROGRESS : tracks

    USER ||--o{ VOCABULARY_REVIEW : "reviews (v1.1)"
    VOCABULARY_ITEM ||--o{ VOCABULARY_REVIEW : "scheduled (v1.1)"
    USER ||--o{ HELP_TRIGGER : "receives (v1.1)"
    KNOWLEDGE_POINT ||--o{ HELP_TRIGGER : "about (v1.1)"

    USER ||--o{ AI_CONVERSATION : owns
    AI_CONVERSATION ||--o{ AI_MESSAGE : contains
    HELP_TRIGGER |o--o| AI_CONVERSATION : "opens (v1.1)"

    KNOWLEDGE_POINT {
        uuid id PK
        uuid curriculum_version_id FK
        string code "present_simple_3rd_person"
        string name_vi
        string category "grammar|vocabulary|pronunciation|skill"
    }
    VOCABULARY_ITEM {
        uuid id PK
        uuid unit_id FK
        string word
        string meaning_vi
        string ipa
        string example_en
        string image_url
    }
    VOCABULARY_REVIEW {
        uuid user_id PK
        uuid vocabulary_item_id PK
        int box "1..5"
        timestamp due_at
        bool last_correct
    }
    EXERCISE {
        uuid id PK
        uuid lesson_id FK
        string type
        string skill "reading|listening|writing|speaking|vocabulary|grammar"
        string cefr_level "A1|A2"
        string generator "null|flashcard|matching|mcq|spelling|fill_blank"
    }
    QUIZ_ATTEMPT {
        uuid id PK
        uuid user_id FK
        uuid exercise_id FK
        string status "IN_PROGRESS|SUBMITTED"
        int score
        timestamp submitted_at
    }
    HELP_TRIGGER {
        uuid id PK
        uuid user_id FK
        uuid knowledge_point_id FK
        int wrong_count
        string status "SHOWN|ACCEPTED|DISMISSED"
        uuid ai_conversation_id FK
    }
    CLASS_STREAK {
        uuid class_id PK
        int current_days
        int best_days
        date last_active_date
    }
```

## 4. Data Dictionary

### 4.1 Bảng baseline v1.0 (giữ nguyên, trừ cột đánh dấu ➕)

| Bảng | Trường chính | Mô tả |
|---|---|---|
| users | id, email, password_hash, role_id, status | Tài khoản |
| roles | id, name | STUDENT / TEACHER / ADMIN |
| classes | id, name, school_year | Lớp |
| class_members | class_id, user_id | Thành viên lớp |
| textbooks | id, name, publisher | Bộ sách |
| curriculum_versions | id, textbook_id, version_code, status, effective_from, effective_to, created_at | Phiên bản chương trình |
| units | id, curriculum_version_id, title, order_no | Unit |
| lessons | id, unit_id, title, order_no | Bài học |
| learning_resources | id, lesson_id, type, content | Học liệu |
| exercises | id, lesson_id, title, type, ➕skill, ➕cefr_level, ➕generator | Bài luyện |
| questions | id, exercise_id, question_text, answer_type, ➕knowledge_point_id | Câu hỏi |
| answer_options | id, question_id, content, is_correct | Đáp án |
| quiz_attempts | id, user_id, exercise_id, score, ➕status, ➕submitted_at | Lần làm bài |
| question_attempts | id, attempt_id, question_id, response, ➕is_correct | Lịch sử trả lời |
| student_progress | id, user_id, lesson_id, status | Tiến độ |
| ai_conversations | id, user_id, context | Hội thoại AI |
| ai_messages | id, conversation_id, role, content | Tin nhắn AI |

### 4.2 Bảng mới v1.1

| Bảng | Trường | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| **knowledge_points** | id | uuid | PK | |
| | curriculum_version_id | uuid | FK → curriculum_versions, NOT NULL | Điểm kiến thức thuộc một phiên bản → không vỡ khi sách đổi |
| | code | varchar(80) | UNIQUE(curriculum_version_id, code) | vd. `present_simple_3rd_person` |
| | name_vi | varchar(200) | NOT NULL | "Thì hiện tại đơn – ngôi thứ ba số ít" |
| | category | enum | grammar / vocabulary / pronunciation / skill | |
| **vocabulary_items** | id | uuid | PK | |
| | unit_id | uuid | FK → units, NOT NULL | Thuộc phiên bản qua unit |
| | word | varchar(100) | NOT NULL, UNIQUE(unit_id, word) | |
| | meaning_vi | varchar(255) | NOT NULL | |
| | ipa, example_en, image_url | varchar | NULL | Thiếu `example_en` thì không sinh được dạng fill_blank |
| **vocabulary_reviews** | user_id | uuid | PK, FK → users | Khóa chính ghép |
| | vocabulary_item_id | uuid | PK, FK → vocabulary_items | |
| | box | smallint | CHECK 1..5, DEFAULT 1 | Hộp Leitner |
| | due_at | timestamptz | NOT NULL, INDEX(user_id, due_at) | Truy vấn "từ cần ôn hôm nay" |
| | last_correct | boolean | NULL | |
| **exercise_vocabulary** | exercise_id, vocabulary_item_id | uuid | PK ghép, FK | Bộ từ mà exercise template dùng |
| **help_triggers** | id | uuid | PK | |
| | user_id | uuid | FK → users | |
| | knowledge_point_id | uuid | FK → knowledge_points | |
| | wrong_count | smallint | NOT NULL | Số lần sai khi kích hoạt |
| | status | enum | SHOWN / ACCEPTED / DISMISSED | Đo tỷ lệ học sinh chấp nhận gợi ý |
| | ai_conversation_id | uuid | FK → ai_conversations, NULL | Có khi học sinh bấm "Hỏi AI" |
| | created_at | timestamptz | | |
| **class_streaks** | class_id | uuid | PK, FK → classes | 1–1 với lớp |
| | current_days, best_days | int | DEFAULT 0 | |
| | last_active_date | date | NULL | |

## 5. Quy tắc nghiệp vụ gắn với dữ liệu

**R1 — Phiên bản chương trình.** `curriculum_versions` dùng `effective_from/effective_to`, không dùng `is_current`. Hệ thống phải biết phiên bản nào áp dụng cho lớp nào tại thời điểm nào.

**R2 — Bảo toàn lịch sử.** `question_attempts.response` lưu nguyên câu trả lời; sửa câu hỏi sau này không thay đổi điểm cũ. Giai đoạn sau có thể thêm `question_versions`.

**R3 — Answer Guard (v1.1).** Context Builder của AI Tutor **chỉ** đọc `answer_options.is_correct` khi `quiz_attempts.status = 'SUBMITTED'`. Đây là kiểm tra ở backend, không phụ thuộc prompt.

**R4 — Leitner (v1.1).** Đúng: `box = min(box + 1, 5)`. Sai: `box = 1`. `due_at = now() + interval[box]` với `interval = {1: 1 ngày, 2: 2, 3: 4, 4: 7, 5: 14}`.

**R5 — Proactive Help (v1.1).** Sau mỗi `question_attempt` sai, đếm số câu sai cùng `knowledge_point_id` của học sinh trong 7 ngày gần nhất. Nếu ≥ 2 và chưa có `help_trigger` trạng thái SHOWN cho điểm kiến thức đó trong 24 giờ → tạo `help_trigger`. Hoàn toàn là rule, không gọi AI.

**R6 — Class Streak (v1.1).** Một ngày được tính cho lớp khi ≥ 50% học sinh của lớp hoàn thành ít nhất 1 bài. Cập nhật bằng job cuối ngày. Nếu ngày hôm qua không đạt thì `current_days = 0`.

**R7 — Ràng buộc mềm.** `questions.knowledge_point_id` cho phép NULL trong MVP để nhập liệu dần, nhưng câu hỏi không có điểm kiến thức sẽ không vào được dashboard phân tích và không kích hoạt R5.

## 6. Truy vấn tiêu biểu (dùng để kiểm thử thiết kế)

```sql
-- Từ cần ôn hôm nay của một học sinh
SELECT v.word, v.meaning_vi, r.box
FROM vocabulary_reviews r JOIN vocabulary_items v ON v.id = r.vocabulary_item_id
WHERE r.user_id = $1 AND r.due_at <= now()
ORDER BY r.box, r.due_at
LIMIT 20;

-- Heatmap lớp × điểm kiến thức cho Teacher Dashboard
SELECT kp.name_vi,
       ROUND(100.0 * AVG(CASE WHEN qa.is_correct THEN 1 ELSE 0 END), 1) AS correct_pct,
       COUNT(*) AS answers
FROM question_attempts qa
JOIN quiz_attempts a   ON a.id = qa.attempt_id AND a.status = 'SUBMITTED'
JOIN class_members cm  ON cm.user_id = a.user_id AND cm.class_id = $1
JOIN questions q       ON q.id = qa.question_id
JOIN knowledge_points kp ON kp.id = q.knowledge_point_id
GROUP BY kp.id, kp.name_vi
ORDER BY correct_pct;
```

## 7. Ghi chú triển khai

- Khi dựng `database/prisma/schema.prisma`, dùng enum Prisma cho `status`, `category`, `skill`, `cefr_level`, `generator`.
- Seed tối thiểu cho demo: 1 textbook (Global Success), 1 curriculum_version, Unit 1–3, ~10 knowledge_points, ~30 vocabulary_items.
- Không seed dữ liệu học sinh thật; dùng tài khoản mẫu.
