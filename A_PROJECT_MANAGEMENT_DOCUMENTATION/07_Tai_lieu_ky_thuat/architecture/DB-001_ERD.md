# DB-001 — Entity Relationship Diagram

| Thuộc tính | Giá trị |
|---|---|
| Phiên bản | v0.2 — thêm parent_student_links và phân kỳ Tập 1/Tập 2; chờ nhóm/GVHD duyệt · 2026-12-06 |
| DBMS | PostgreSQL · ORM Prisma |
| Bản Prisma nháp | [schema.draft.prisma](../../../C_APPLICATION_SOURCE/database/prisma/schema.draft.prisma) |
| Từ điển dữ liệu | [DB-002](DB-002_DATA_DICTIONARY.md) |

## 1. Nhóm 1 — Người dùng và lớp học

```mermaid
erDiagram
    roles ||--o{ users : "có"
    users ||--o{ refresh_tokens : "sở hữu"
    users ||--o{ class_members : "là HS trong"
    classes ||--o{ class_members : "gồm"
    users ||--o{ parent_student_links : "là phụ huynh"
    users ||--o{ parent_student_links : "là HS được liên kết"
    users ||--o{ parent_student_links : "xác minh liên kết"
    users ||--o{ teacher_assignments : "dạy"
    classes ||--o{ teacher_assignments : "được dạy bởi"
    classes ||--o{ class_curriculum_assignments : "dùng"
    curriculum_versions ||--o{ class_curriculum_assignments : "được gán"
    classes ||--o| class_streaks : "có"

    roles {
        int id PK
        string code UK
    }
    users {
        uuid id PK
        string username UK
        string email UK
        string password_hash
        int role_id FK
        string display_name
        string pseudonym UK
        bool is_active
        timestamptz created_at
    }
    refresh_tokens {
        uuid id PK
        uuid user_id FK
        string token_hash
        timestamptz expires_at
        timestamptz revoked_at
    }
    classes {
        uuid id PK
        string name
        string school_year
        string join_code UK
    }
    class_members {
        uuid class_id PK,FK
        uuid student_id PK,FK
        timestamptz joined_at
    }
    parent_student_links {
        uuid id PK
        uuid parent_id FK
        uuid student_id FK
        uuid verified_by_id FK
        enum status
        timestamptz verified_at
        timestamptz revoked_at
        timestamptz created_at
    }
    teacher_assignments {
        uuid class_id PK,FK
        uuid teacher_id PK,FK
    }
    class_curriculum_assignments {
        uuid id PK
        uuid class_id FK
        uuid curriculum_version_id FK
        date effective_from
        date effective_to
    }
    class_streaks {
        uuid class_id PK,FK
        int current_days
        int best_days
        date last_active_date
    }
```

`parent_student_links` chỉ được tạo sau khi Admin hoặc GV được phân công xác minh quan hệ theo quy trình nhà trường. Unique `(parent_id, student_id)` ngăn liên kết trùng; DELETE đổi trạng thái thành `REVOKED`, không xóa cứng. Tạo lại chỉ sau xác minh lại; mỗi lần tạo/kích hoạt/thu hồi ghi audit event. Service phải kiểm tra role của cả hai tài khoản và phạm vi lớp, không dựa riêng vào FK.

## 2. Nhóm 2 — Chương trình và học liệu (có phiên bản)

```mermaid
erDiagram
    textbooks ||--o{ curriculum_versions : "có"
    textbooks ||--o{ textbook_volumes : "gồm Tập 1/Tập 2"
    academic_years ||--o{ semesters : "gồm"
    semesters ||--o{ semester_book_volumes : "ánh xạ"
    textbook_volumes ||--o{ semester_book_volumes : "được dùng trong"
    textbook_volumes ||--o{ units : "chứa"
    curriculum_versions ||--o{ curriculum_versions : "clone từ"
    curriculum_versions ||--o{ units : "gồm"
    curriculum_versions ||--o{ knowledge_points : "định nghĩa"
    units ||--o{ lessons : "gồm"
    lessons ||--o{ learning_resources : "có"
    lessons ||--o{ vocabulary_items : "dạy"
    lessons ||--o{ exercises : "có"
    exercises ||--o{ questions : "gồm"
    questions ||--o{ answer_options : "có"
    knowledge_points ||--o{ questions : "được kiểm tra bởi"

    textbooks {
        uuid id PK
        string code UK
        string title
        string publisher
        int grade
    }
    textbook_volumes {
        uuid id PK
        uuid textbook_id FK
        string code UK
        string title
        int order_no
    }
    academic_years {
        uuid id PK
        string code UK
        string label
        date starts_on
        date ends_on
        bool is_active
    }
    semesters {
        uuid id PK
        uuid academic_year_id FK
        enum code
        string name
        int order_no
        date starts_on
        date ends_on
    }
    semester_book_volumes {
        uuid id PK
        uuid semester_id FK
        uuid textbook_volume_id FK
        bool is_default
    }
    curriculum_versions {
        uuid id PK
        uuid textbook_id FK
        string label
        enum status
        uuid parent_version_id FK
        timestamptz published_at
        uuid published_by FK
    }
    units {
        uuid id PK
        uuid curriculum_version_id FK
        uuid textbook_volume_id FK
        string stable_key
        int order_no
        string title
    }
    lessons {
        uuid id PK
        uuid unit_id FK
        string stable_key
        int order_no
        enum section
        string title
    }
    learning_resources {
        uuid id PK
        uuid lesson_id FK
        enum type
        text content_md
        string media_url
    }
    vocabulary_items {
        uuid id PK
        uuid lesson_id FK
        string stable_key
        string word
        string ipa
        string meaning_vi
        string example_en
        string image_url
    }
    knowledge_points {
        uuid id PK
        uuid curriculum_version_id FK
        string code
        string name_vi
        text explanation_vi
        enum skill
    }
    exercises {
        uuid id PK
        uuid lesson_id FK
        string stable_key
        string title
        enum kind
        enum skill
        enum cefr_level
        int pass_percent
    }
    questions {
        uuid id PK
        uuid exercise_id FK
        uuid knowledge_point_id FK
        string stable_key
        enum type
        text prompt
        jsonb accepted_answers
        int points
    }
    answer_options {
        uuid id PK
        uuid question_id FK
        string label
        bool is_correct
        string match_key
    }
```

> Phân kỳ mặc định: `SEMESTER_1 → T1` và `SEMESTER_2 → T2`. Trường có thể cấu hình lại ánh xạ trong `semester_book_volumes`; không hard-code ngày học kỳ vào nội dung. Ràng buộc duy nhất: `(curriculum_version_id, stable_key)` cho units; `(unit_id, stable_key)` cho lessons; `(curriculum_version_id, code)` cho knowledge_points. Xem [ADR-002](adr/ADR-002_curriculum-versioning.md).

## 3. Nhóm 3 — Làm bài, tiến độ, ôn tập

```mermaid
erDiagram
    users ||--o{ quiz_attempts : "làm"
    exercises ||--o{ quiz_attempts : "được làm"
    curriculum_versions ||--o{ quiz_attempts : "tại phiên bản"
    quiz_attempts ||--o{ question_attempts : "gồm"
    questions ||--o{ question_attempts : "được trả lời"
    users ||--o{ student_progress : "có"
    lessons ||--o{ student_progress : "theo dõi"
    users ||--o{ student_unit_progress : "có tiến độ Unit"
    units ||--o{ student_unit_progress : "được mở khóa/hoàn thành"
    users ||--o{ vocabulary_reviews : "ôn"
    vocabulary_items ||--o{ vocabulary_reviews : "được ôn"

    quiz_attempts {
        uuid id PK
        uuid student_id FK
        uuid exercise_id FK
        uuid curriculum_version_id FK
        enum status
        int score
        int max_score
        timestamptz started_at
        timestamptz submitted_at
    }
    question_attempts {
        uuid id PK
        uuid quiz_attempt_id FK
        uuid question_id FK
        jsonb response
        bool is_correct
        int points_awarded
        int hints_used
        timestamptz answered_at
    }
    student_progress {
        uuid student_id PK,FK
        uuid lesson_id PK,FK
        int best_percent
        int attempts_count
        bool completed
        int xp
    }
    student_unit_progress {
        uuid student_id PK,FK
        uuid unit_id PK,FK
        enum status
        timestamptz completed_at
        timestamptz last_opened_at
    }
    vocabulary_reviews {
        uuid student_id PK,FK
        uuid vocabulary_item_id PK,FK
        int box
        date due_at
        bool last_result
        int review_count
    }
```

> `student_unit_progress` là nguồn lưu trạng thái khóa/đang học/hoàn thành của Unit; API chỉ được chuyển `LOCKED → ACTIVE → COMPLETED` theo thứ tự curriculum. `question_attempts` đóng vai trò `learning_attempts` nhắc trong DOC-003 §3.1 — đủ dữ liệu để huấn luyện HLR sau này ([ADR-006](adr/ADR-006_leitner-before-hlr.md)).

## 4. Nhóm 4 — AI và kiểm toán

```mermaid
erDiagram
    users ||--o{ ai_conversations : "mở"
    lessons ||--o{ ai_conversations : "ngữ cảnh"
    quiz_attempts ||--o{ ai_conversations : "ngữ cảnh"
    ai_conversations ||--o{ ai_messages : "gồm"
    users ||--o{ audit_logs : "thực hiện"

    ai_conversations {
        uuid id PK
        uuid student_id FK
        uuid lesson_id FK
        uuid quiz_attempt_id FK
        uuid question_id FK
        timestamptz created_at
    }
    ai_messages {
        uuid id PK
        uuid conversation_id FK
        enum role
        enum mode
        text content
        string prompt_version
        string model
        int latency_ms
        bool is_fallback
        smallint feedback
    }
    audit_logs {
        bigint id PK
        uuid actor_id FK
        string action
        string entity
        string entity_id
        jsonb before
        jsonb after
        timestamptz at
    }
```

## 5. Index quan trọng
| Bảng | Index | Phục vụ |
|---|---|---|
| `quiz_attempts` | `(student_id, exercise_id, submitted_at DESC)` | Lịch sử làm bài |
| `question_attempts` | `(question_id, is_correct)` | Heatmap GV |
| `questions` | `(knowledge_point_id)` | Heatmap, Proactive Rule |
| `vocabulary_reviews` | `(student_id, due_at)` | "Cần ôn hôm nay" |
| `class_curriculum_assignments` | `(class_id, effective_from DESC)` | Tìm phiên bản hiện hành của lớp |
| `ai_messages` | `(conversation_id, created_at)` | Hiển thị hội thoại |
