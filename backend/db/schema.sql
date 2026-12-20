-- =====================================================================
-- English 6 – Global Success | Cấu trúc database (MySQL 8.4)
-- Nguồn: docs/SystemDiagrams.drawio (trang "6. ERD"),
--        docs/DataDictionary.xlsx, docs/SRS.docx §6.
-- Bổ sung đề xuất theo FR-IMP-03 / BR-IMP-02: Activity, Question có code ổn định.
-- Chi tiết hợp đồng JSON và nâng cấp DB hiện có: db/CONTENT_CONTRACT.md.
-- 15 bảng: 8 bảng học liệu, 6 bảng dữ liệu học sinh, 1 bảng vận hành.
-- Đây là schema khởi tạo mới; DB đã có bảng dùng migrations/001_content_codes.sql.
--
-- Quy ước:
-- - Tên bảng viết thường (student, unit, ...) để chạy giống nhau trên
--   MySQL Linux/Docker và MySQL cài trên Windows (lower_case_table_names).
-- - Thời gian lưu UTC; backend tự chuyển múi giờ khi hiển thị.
-- - Khóa ngoại ON DELETE RESTRICT: không xóa dữ liệu cha khi còn lịch sử.
-- - Quy tắc không biểu diễn được bằng ràng buộc DB (cột "APP" trong
--   DataDictionary) do script import và backend kiểm tra.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS english6
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
USE english6;

-- ---------------------------------------------------------------------
-- 1. HỌC LIỆU
-- ---------------------------------------------------------------------

-- Metadata hình và audio; file thật nằm trên Cloudinary, DB lưu URL và public_id.
CREATE TABLE media_asset (
  media_id        BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  media_type      ENUM('AUDIO','IMAGE') NOT NULL,
  track_code      VARCHAR(64)      NULL,      -- mã track SGK, vd. "1.02"; nên kèm tập để tránh trùng
  url             VARCHAR(2048)    NOT NULL,
  public_id       VARCHAR(255)     NULL,      -- Cloudinary public_id (xóa/thay/biến đổi file).
                                              -- Cloudinary: IMAGE -> resource_type "image", AUDIO -> "video".
  duration_sec    DECIMAL(10,2)    NULL,
  license_status  VARCHAR(32)      NOT NULL DEFAULT 'PENDING',  -- quyền sử dụng (D2/D3, TBD-05)
  PRIMARY KEY (media_id),
  UNIQUE KEY uq_media_track_code (track_code),
  UNIQUE KEY uq_media_public_id (media_type, public_id),
  CONSTRAINT ck_media_duration CHECK (duration_sec IS NULL OR duration_sec >= 0)
) ENGINE=InnoDB;

-- Unit 1–12 và Review 1–4.
CREATE TABLE unit (
  unit_id       BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  code          VARCHAR(12)      NOT NULL,   -- U01..U12, R1..R4
  volume        TINYINT UNSIGNED NOT NULL,   -- 1 hoặc 2
  unit_type     ENUM('UNIT','REVIEW') NOT NULL,
  number        TINYINT UNSIGNED NOT NULL,   -- số Unit hoặc số Review
  title         VARCHAR(200)     NOT NULL,
  sort_order    INT UNSIGNED     NOT NULL,   -- thứ tự trong chương trình; dùng để mở khóa tuần tự
  is_published  BOOLEAN          NOT NULL DEFAULT FALSE,
  PRIMARY KEY (unit_id),
  UNIQUE KEY uq_unit_code (code),
  UNIQUE KEY uq_unit_sort_order (sort_order),
  CONSTRAINT ck_unit_volume CHECK (volume IN (1, 2))
) ENGINE=InnoDB;

-- Lesson trong Unit: Getting Started, A Closer Look 1/2, Communication, ...
CREATE TABLE lesson (
  lesson_id    BIGINT UNSIGNED   NOT NULL AUTO_INCREMENT,
  unit_id      BIGINT UNSIGNED   NOT NULL,
  code         VARCHAR(32)       NOT NULL,   -- vd. U01-ACL1
  lesson_type  VARCHAR(32)       NOT NULL,   -- GS, ACL1, ... SKILLS (10 loại)
  title        VARCHAR(200)      NOT NULL,
  page_from    SMALLINT UNSIGNED NULL,
  page_to      SMALLINT UNSIGNED NULL,
  sort_order   INT UNSIGNED      NOT NULL,
  PRIMARY KEY (lesson_id),
  UNIQUE KEY uq_lesson_code (code),
  UNIQUE KEY uq_lesson_unit_sort (unit_id, sort_order),
  CONSTRAINT fk_lesson_unit FOREIGN KEY (unit_id)
    REFERENCES unit (unit_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT ck_lesson_pages CHECK (page_from IS NULL OR page_to IS NULL OR page_from <= page_to)
) ENGINE=InnoDB;

-- Hoạt động (bài tập) theo SGK.
CREATE TABLE activity (
  activity_id    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  lesson_id      BIGINT UNSIGNED NOT NULL,
  code           VARCHAR(64)     NOT NULL,   -- mã import ổn định, vd. U01-GS-A01
  sort_order     INT UNSIGNED    NOT NULL,   -- số bài trong SGK
  skill          VARCHAR(32)     NOT NULL,   -- 8 kỹ năng: VOCAB ... EVERYDAY
  grading_mode   ENUM('AUTO','SELF','NONE') NOT NULL,
  activity_type  VARCHAR(40)     NOT NULL,   -- dạng bài mở rộng theo SGK
  instruction    TEXT            NOT NULL,
  content_json   JSON            NOT NULL,   -- object; required, published, source_ref, verification_status, media_refs, checklist
  audio_id       BIGINT UNSIGNED NULL,
  max_score      DECIMAL(10,2)   NULL,       -- chỉ AUTO có điểm
  PRIMARY KEY (activity_id),
  UNIQUE KEY uq_activity_code (code),
  UNIQUE KEY uq_activity_lesson_sort (lesson_id, sort_order),
  KEY ix_activity_audio (audio_id),
  CONSTRAINT fk_activity_lesson FOREIGN KEY (lesson_id)
    REFERENCES lesson (lesson_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_activity_audio FOREIGN KEY (audio_id)
    REFERENCES media_asset (media_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT ck_activity_code CHECK (CHAR_LENGTH(TRIM(code)) > 0),
  CONSTRAINT ck_activity_content_object CHECK (JSON_TYPE(content_json) = 'OBJECT'),
  CONSTRAINT ck_activity_max_score CHECK (max_score IS NULL OR max_score > 0)
) ENGINE=InnoDB;

-- Câu hỏi của hoạt động.
CREATE TABLE question (
  question_id   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  activity_id   BIGINT UNSIGNED NOT NULL,
  code          VARCHAR(96)     NOT NULL,    -- mã import ổn định, vd. U01-GS-A01-Q01
  sort_order    INT UNSIGNED    NOT NULL,
  prompt        TEXT            NOT NULL,
  options_json  JSON            NULL,        -- object cấu hình câu; lựa chọn, source_ref, verification_status
  points        DECIMAL(10,2)   NOT NULL DEFAULT 1,  -- trọng số (TBD-02)
  PRIMARY KEY (question_id),
  UNIQUE KEY uq_question_code (code),
  UNIQUE KEY uq_question_activity_sort (activity_id, sort_order),
  CONSTRAINT fk_question_activity FOREIGN KEY (activity_id)
    REFERENCES activity (activity_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT ck_question_code CHECK (CHAR_LENGTH(TRIM(code)) > 0),
  CONSTRAINT ck_question_options_object CHECK (options_json IS NULL OR JSON_TYPE(options_json) = 'OBJECT'),
  CONSTRAINT ck_question_points CHECK (points > 0)
) ENGINE=InnoDB;

-- Đáp án đã đối chiếu SGV/SGK. Không bao giờ gửi cho client trước khi nộp.
CREATE TABLE answer_key (
  answer_id       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  question_id     BIGINT UNSIGNED NOT NULL,
  accepted_value  TEXT            NOT NULL,                -- ID lựa chọn/đích hoặc văn bản; mỗi cặp/mục là một câu
  match_rule      ENUM('EXACT','NORMALIZED') NOT NULL DEFAULT 'EXACT',
  is_primary      BOOLEAN         NOT NULL DEFAULT FALSE,  -- tối đa 1 đáp án chính mỗi câu (kiểm tra khi import)
  source_ref      VARCHAR(255)    NOT NULL,                -- SGV/SGK, tập, trang, bài
  PRIMARY KEY (answer_id),
  KEY ix_answer_key_question (question_id),
  CONSTRAINT fk_answer_key_question FOREIGN KEY (question_id)
    REFERENCES question (question_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

-- Từ vựng (Glossary).
CREATE TABLE vocabulary (
  vocab_id        BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  unit_id         BIGINT UNSIGNED NOT NULL,
  word            VARCHAR(150)    NOT NULL,
  phonetic        VARCHAR(150)    NULL,
  part_of_speech  VARCHAR(40)     NULL,
  meaning_vi      TEXT            NOT NULL,
  example         TEXT            NULL,
  audio_id        BIGINT UNSIGNED NULL,
  PRIMARY KEY (vocab_id),
  KEY ix_vocabulary_unit (unit_id),
  KEY ix_vocabulary_word (word),
  KEY ix_vocabulary_audio (audio_id),
  CONSTRAINT fk_vocabulary_unit FOREIGN KEY (unit_id)
    REFERENCES unit (unit_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_vocabulary_audio FOREIGN KEY (audio_id)
    REFERENCES media_asset (media_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

-- Mục tiêu "Now I can" của Unit.
CREATE TABLE can_do_item (
  can_do_id   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  unit_id     BIGINT UNSIGNED NOT NULL,
  sort_order  INT UNSIGNED    NOT NULL,
  statement   TEXT            NOT NULL,
  PRIMARY KEY (can_do_id),
  UNIQUE KEY uq_can_do_unit_sort (unit_id, sort_order),
  CONSTRAINT fk_can_do_unit FOREIGN KEY (unit_id)
    REFERENCES unit (unit_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. DỮ LIỆU HỌC SINH
-- ---------------------------------------------------------------------

-- Tài khoản học sinh. Mật khẩu chỉ lưu dạng băm.
CREATE TABLE student (
  student_id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username            VARCHAR(64)     NOT NULL,
  password_hash       VARCHAR(255)    NOT NULL,
  full_name           VARCHAR(150)    NOT NULL,
  recovery_code_hash  VARCHAR(255)    NULL,          -- Should S06, TBD-04
  failed_login_count  INT UNSIGNED    NOT NULL DEFAULT 0,
  created_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at       DATETIME        NULL,
  PRIMARY KEY (student_id),
  UNIQUE KEY uq_student_username (username)
) ENGINE=InnoDB;

-- Học sinh đánh dấu mục "Now I can" (DD-02 còn mở).
CREATE TABLE student_can_do (
  student_id  BIGINT UNSIGNED NOT NULL,
  can_do_id   BIGINT UNSIGNED NOT NULL,
  checked_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id, can_do_id),
  KEY ix_student_can_do_item (can_do_id),
  CONSTRAINT fk_student_can_do_student FOREIGN KEY (student_id)
    REFERENCES student (student_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_student_can_do_item FOREIGN KEY (can_do_id)
    REFERENCES can_do_item (can_do_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

-- Lượt làm bài AUTO. Nháp: score và submitted_at NULL. Đã nộp: bất biến.
-- Một nháp đang mở cho mỗi học sinh/bài: backend kiểm tra trong giao dịch.
CREATE TABLE attempt (
  attempt_id    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id    BIGINT UNSIGNED NOT NULL,
  activity_id   BIGINT UNSIGNED NOT NULL,
  started_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  submitted_at  DATETIME        NULL,
  score         DECIMAL(10,2)   NULL,
  max_score     DECIMAL(10,2)   NOT NULL DEFAULT 100,  -- thang điểm đề xuất (TBD-02)
  status        ENUM('DRAFT','SUBMITTED') NOT NULL DEFAULT 'DRAFT',
  PRIMARY KEY (attempt_id),
  KEY ix_attempt_history (student_id, activity_id, status, submitted_at),
  KEY ix_attempt_activity (activity_id),
  CONSTRAINT fk_attempt_student FOREIGN KEY (student_id)
    REFERENCES student (student_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_attempt_activity FOREIGN KEY (activity_id)
    REFERENCES activity (activity_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT ck_attempt_state CHECK (
    (status = 'DRAFT'     AND score IS NULL AND submitted_at IS NULL)
    OR
    (status = 'SUBMITTED' AND submitted_at IS NOT NULL)
  ),
  CONSTRAINT ck_attempt_score CHECK (score IS NULL OR (score >= 0 AND score <= max_score))
) ENGINE=InnoDB;

-- Câu trả lời từng câu trong một lượt.
-- question phải thuộc cùng activity với attempt: backend kiểm tra.
CREATE TABLE attempt_answer (
  attempt_answer_id  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  attempt_id         BIGINT UNSIGNED NOT NULL,
  question_id        BIGINT UNSIGNED NOT NULL,
  given_value        TEXT            NULL,     -- cùng quy ước biểu diễn với answer_key.accepted_value
  is_correct         BOOLEAN         NULL,     -- NULL khi còn nháp
  PRIMARY KEY (attempt_answer_id),
  UNIQUE KEY uq_attempt_answer (attempt_id, question_id),
  KEY ix_attempt_answer_question (question_id),
  CONSTRAINT fk_attempt_answer_attempt FOREIGN KEY (attempt_id)
    REFERENCES attempt (attempt_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_attempt_answer_question FOREIGN KEY (question_id)
    REFERENCES question (question_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

-- Bài mở (SELF: viết, nói, Project) và xác nhận đã học (NONE).
-- Chỉ lưu trạng thái hiện tại, không lưu lịch sử từng lượt (DD-03).
CREATE TABLE self_assessment (
  self_id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id      BIGINT UNSIGNED NOT NULL,
  activity_id     BIGINT UNSIGNED NOT NULL,
  text_answer     TEXT            NULL,
  word_count      INT UNSIGNED    NULL,
  checklist_json  JSON            NULL,
  confirmed       BOOLEAN         NOT NULL DEFAULT FALSE,
  updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  status          ENUM('DRAFT','DONE') NOT NULL DEFAULT 'DRAFT',
  PRIMARY KEY (self_id),
  UNIQUE KEY uq_self_assessment (student_id, activity_id),
  KEY ix_self_assessment_activity (activity_id),
  CONSTRAINT fk_self_assessment_student FOREIGN KEY (student_id)
    REFERENCES student (student_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_self_assessment_activity FOREIGN KEY (activity_id)
    REFERENCES activity (activity_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

-- Tiến độ tổng hợp theo Lesson (công thức: TBD-03).
-- Quyền mở Unit tính từ bảng này + unit.sort_order; không có bảng khóa riêng.
-- last_activity_id phải thuộc lesson_id: backend kiểm tra.
CREATE TABLE lesson_progress (
  student_id        BIGINT UNSIGNED NOT NULL,
  lesson_id         BIGINT UNSIGNED NOT NULL,
  done_activities   INT UNSIGNED    NOT NULL DEFAULT 0,
  total_activities  INT UNSIGNED    NOT NULL DEFAULT 0,
  percent           DECIMAL(5,2)    NOT NULL DEFAULT 0,
  status            ENUM('NOT_STARTED','IN_PROGRESS','DONE') NOT NULL DEFAULT 'NOT_STARTED',
  last_activity_id  BIGINT UNSIGNED NULL,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id, lesson_id),
  KEY ix_lesson_progress_lesson (lesson_id),
  KEY ix_lesson_progress_last_activity (last_activity_id),
  CONSTRAINT fk_lesson_progress_student FOREIGN KEY (student_id)
    REFERENCES student (student_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_lesson_progress_lesson FOREIGN KEY (lesson_id)
    REFERENCES lesson (lesson_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_lesson_progress_last_activity FOREIGN KEY (last_activity_id)
    REFERENCES activity (activity_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT ck_lesson_progress_count CHECK (done_activities <= total_activities),
  CONSTRAINT ck_lesson_progress_percent CHECK (percent BETWEEN 0 AND 100)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. VẬN HÀNH
-- ---------------------------------------------------------------------

-- Nhật ký mỗi lần chạy script nhập học liệu (FR-13).
CREATE TABLE content_import_log (
  import_id    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  file_name    VARCHAR(255)    NOT NULL,
  checksum     CHAR(64)        NOT NULL,   -- SHA-256 của file JSON
  status       ENUM('OK','ERROR') NOT NULL,
  error_count  INT UNSIGNED    NOT NULL DEFAULT 0,
  run_at       DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (import_id),
  KEY ix_import_log_file (file_name, run_at)
) ENGINE=InnoDB;
