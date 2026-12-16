# DB-002 — Data Dictionary

| Thuộc tính | Giá trị |
|---|---|
| Phiên bản | v0.2 — thêm ParentStudentLink và phân kỳ học kỳ; chờ nhóm/GVHD duyệt · 2026-12-06 |
| Liên quan | [DB-001 ERD](DB-001_ERD.md) |

Quy ước chung: khóa chính `uuid` (sinh bởi DB `gen_random_uuid()`), thời gian `timestamptz` (UTC, hiển thị giờ Việt Nam), tên bảng/cột `snake_case`, mọi FK có `ON DELETE RESTRICT` trừ khi ghi khác. **Không xóa cứng** dữ liệu học tập; người dùng dùng `is_active=false`.

## 1. Kiểu liệt kê (enum)

| Enum | Giá trị | Ghi chú |
|---|---|---|
| `role_code` | `STUDENT`, `TEACHER`, `PARENT`, `ADMIN` | |
| `parent_student_link_status` | `ACTIVE`, `REVOKED` | Chỉ ACTIVE được cấp quyền; thay đổi ghi audit log |
| `version_status` | `DRAFT`, `PUBLISHED`, `ARCHIVED` | PUBLISHED bất biến |
| `lesson_section` | `GETTING_STARTED`, `CLOSER_LOOK_1`, `CLOSER_LOOK_2`, `COMMUNICATION`, `SKILLS_1`, `SKILLS_2`, `LOOKING_BACK_PROJECT`, `REVIEW` | Theo cấu trúc sách Global Success |
| `skill` | `VOCABULARY`, `GRAMMAR`, `PRONUNCIATION`, `READING`, `LISTENING`, `SPEAKING`, `WRITING` | |
| `cefr_level` | `PRE_A1`, `A1`, `A2` | Lớp 6 chủ yếu A1–A2 |
| `exercise_kind` | `PRACTICE`, `QUIZ`, `REVIEW` | QUIZ mới tính vào tiến độ chính |
| `question_type` | `SINGLE_CHOICE`, `MULTI_CHOICE`, `FILL_BLANK`, `MATCHING`, `ORDERING` | |
| `attempt_status` | `IN_PROGRESS`, `SUBMITTED`, `EXPIRED` | |
| `resource_type` | `TEXT`, `IMAGE`, `AUDIO`, `VIDEO_LINK` | |
| `ai_role` | `STUDENT`, `ASSISTANT`, `SYSTEM` | |
| `ai_mode` | `HINT_1`, `HINT_2`, `EXPLAIN`, `PRACTICE`, `VOCAB`, `FALLBACK` | |
| `semester_code` | `SEMESTER_1`, `SEMESTER_2` | Mã học kỳ trong năm học |
| `unit_progress_status` | `LOCKED`, `ACTIVE`, `COMPLETED` | Trạng thái mở khóa theo thứ tự Unit |

## 2. Bảng chính

### academic_years và semesters
| Bảng | Cột chính | Mô tả |
|---|---|---|
| `academic_years` | `id`, `code`, `label`, `starts_on`, `ends_on`, `is_active` | Năm học cấu hình được; dùng cho báo cáo và lịch |
| `semesters` | `id`, `academic_year_id`, `code`, `name`, `order_no`, `starts_on`, `ends_on` | Hai học kỳ thuộc một năm học; unique `(academic_year_id, code)` |

### textbooks, textbook_volumes và semester_book_volumes
| Bảng | Cột chính | Mô tả |
|---|---|---|
| `textbooks` | `id`, `code`, `title`, `publisher`, `grade` | Bộ sách, ví dụ Global Success 6 |
| `textbook_volumes` | `id`, `textbook_id`, `code`, `title`, `order_no` | Tập sách; mặc định `T1` là Tập 1, `T2` là Tập 2 |
| `semester_book_volumes` | `semester_id`, `textbook_volume_id`, `is_default` | Ánh xạ học kỳ với tập sách; mặc định HK I → T1, HK II → T2 |

Quy tắc ứng dụng: `units.textbook_volume_id` phải thuộc cùng `textbook` với `curriculum_versions.textbook_id`. Mapping học kỳ là cấu hình theo trường/năm học, không làm thay đổi nội dung đã `PUBLISHED`.

### users
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | uuid | PK | |
| username | varchar(50) | UNIQUE, NOT NULL | Tên đăng nhập |
| email | varchar(255) | UNIQUE, NULL | HS lớp 6 có thể không có email |
| password_hash | varchar(255) | NOT NULL | argon2id hoặc bcrypt cost ≥ 10 |
| role_id | int | FK roles | |
| display_name | varchar(100) | NOT NULL | Chỉ hiển thị trong hệ thống, **không gửi AI** |
| pseudonym | varchar(20) | UNIQUE | Ví dụ `s_7f3a`, dùng khi gọi AI |
| is_active | boolean | DEFAULT true | |
| created_at | timestamptz | DEFAULT now() | |

### parent_student_links
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | uuid | PK | |
| parent_id | uuid | FK users, NOT NULL | Tài khoản phải có role `PARENT` |
| student_id | uuid | FK users, NOT NULL | Tài khoản phải có role `STUDENT` |
| verified_by_id | uuid | FK users, NOT NULL | Admin hoặc GV được phân công lớp |
| status | parent_student_link_status | NOT NULL | `ACTIVE` hoặc `REVOKED` |
| created_at | timestamptz | DEFAULT now() | Thời điểm tạo sau khi xác minh |
| verified_at | timestamptz | NOT NULL | Thời điểm xác minh |
| revoked_at | timestamptz, NULL | | Thời điểm thu hồi; audit log giữ lịch sử thao tác |

**Ràng buộc:** `UNIQUE(parent_id, student_id)`. Service xác minh role, quyền trong lớp và trạng thái trước mọi truy vấn; không trả dữ liệu nếu link không ACTIVE. Thu hồi là soft state `REVOKED`; tạo lại sau xác minh cập nhật cùng record, còn lịch sử thao tác nằm trong `audit_logs`.

### curriculum_versions
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | uuid | PK | |
| textbook_id | uuid | FK textbooks | |
| label | varchar(20) | UNIQUE(textbook_id, label) | `A`, `B`, `A.1` |
| status | version_status | DEFAULT DRAFT | |
| parent_version_id | uuid | FK curriculum_versions, NULL | Phiên bản được clone từ |
| published_at | timestamptz | NULL | Bắt buộc khi status ≠ DRAFT |
| published_by | uuid | FK users, NULL | |

### questions
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | uuid | PK | |
| exercise_id | uuid | FK exercises | |
| knowledge_point_id | uuid | FK knowledge_points, NOT NULL | Bắt buộc để có analytics |
| stable_key | varchar(40) | UNIQUE(exercise_id, stable_key) | |
| type | question_type | | |
| prompt | text | NOT NULL | Đề bài |
| accepted_answers | jsonb | NULL | Cho `FILL_BLANK`: `["goes","Goes"]` |
| explanation_vi | text | NULL | Giải thích sau khi nộp (đã duyệt) |
| points | smallint | DEFAULT 1, CHECK > 0 | |

> **Không bao giờ** trả `accepted_answers`, `answer_options.is_correct`, `explanation_vi` qua API khi attempt `IN_PROGRESS`.

### student_unit_progress
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| student_id, unit_id | uuid | PK kép, FK | Một bản ghi tiến độ của học sinh trên một Unit thuộc phiên bản học liệu |
| status | unit_progress_status | NOT NULL | Chỉ chuyển tuần tự `LOCKED → ACTIVE → COMPLETED` |
| completed_at | timestamptz | NULL | Thời điểm hoàn thành Unit |
| last_opened_at | timestamptz | NULL | Lần gần nhất học sinh mở Unit |

Service không nhận `status=COMPLETED` tùy ý từ client. Service xác định Unit kế tiếp từ `order_no`
và phiên bản curriculum hiện hành, sau đó ghi trạng thái trong transaction.

### quiz_attempts
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | uuid | PK | |
| student_id | uuid | FK users | |
| exercise_id | uuid | FK exercises | |
| curriculum_version_id | uuid | FK, NOT NULL | Phiên bản tại lúc làm (ADR-002) |
| status | attempt_status | | |
| score / max_score | int | CHECK score ≤ max_score | Chỉ Scoring ghi |
| started_at / submitted_at | timestamptz | | |

### question_attempts
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | uuid | PK | |
| quiz_attempt_id | uuid | FK, UNIQUE(quiz_attempt_id, question_id) | |
| question_id | uuid | FK | Trỏ đúng câu hỏi của phiên bản cũ |
| response | jsonb | | Câu trả lời thô của HS |
| is_correct | boolean | NULL đến khi chấm | Chỉ Scoring ghi |
| points_awarded | smallint | | |
| hints_used | smallint | DEFAULT 0 | Số bậc gợi ý AI đã dùng |

### vocabulary_reviews
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| student_id, vocabulary_item_id | uuid | PK kép | |
| box | smallint | CHECK 1..5 | Hộp Leitner |
| due_at | date | | Ngày cần ôn |
| last_result | boolean | | |
| review_count | int | | |

### ai_messages
| Cột | Kiểu | Mô tả |
|---|---|---|
| mode | ai_mode | Chế độ trả lời |
| prompt_version | varchar(20) | `hint_v1`, phục vụ đánh giá |
| model | varchar(60) | Tên mô hình Ollama |
| latency_ms | int | |
| is_fallback | boolean | true nếu dùng giải thích tĩnh |
| feedback | smallint | -1, 0, 1 |

## 3. Quy tắc toàn vẹn ở tầng ứng dụng
| Quy tắc | Nơi kiểm tra |
|---|---|
| Không sửa/xóa nội dung thuộc version `PUBLISHED` | `CurriculumService.assertDraft()` + test |
| Một lớp chỉ có 1 assignment hiệu lực tại một ngày | Exclusion constraint `daterange` hoặc kiểm tra trong transaction |
| `quiz_attempts.curriculum_version_id` = version hiện hành của lớp HS lúc bắt đầu | `QuizService.start()` |
| `score`, `is_correct` chỉ ghi bởi Scoring | Review code + test |
