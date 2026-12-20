-- Chỉ chạy MỘT LẦN trên schema cũ tại commit bd4229d / nhánh feature/ba-system-diagrams.
-- KHÔNG chạy sau khi khởi tạo schema.sql mới. Backup DB trước khi chạy.
-- MySQL DDL tự commit; nếu một bước lỗi, dừng và kiểm tra trạng thái trước khi tiếp tục.
USE english6;

-- Tiền kiểm: nếu hai truy vấn trả dòng, chuyển JSON cũ sang object theo
-- CONTENT_CONTRACT.md trước khi chạy migration (không xóa dữ liệu).
SELECT activity_id, JSON_TYPE(content_json) AS json_type
  FROM activity WHERE JSON_TYPE(content_json) <> 'OBJECT';
SELECT question_id, JSON_TYPE(options_json) AS json_type
  FROM question WHERE options_json IS NOT NULL AND JSON_TYPE(options_json) <> 'OBJECT';

ALTER TABLE activity ADD COLUMN code VARCHAR(64) NULL AFTER lesson_id;
UPDATE activity a JOIN lesson l ON l.lesson_id = a.lesson_id
   SET a.code = CONCAT(l.code, '-A', LPAD(CAST(a.sort_order AS CHAR),
               GREATEST(2, CHAR_LENGTH(CAST(a.sort_order AS CHAR))), '0'));
ALTER TABLE activity
  MODIFY COLUMN code VARCHAR(64) NOT NULL,
  ADD UNIQUE KEY uq_activity_code (code),
  ADD CONSTRAINT ck_activity_code CHECK (CHAR_LENGTH(TRIM(code)) > 0),
  ADD CONSTRAINT ck_activity_content_object CHECK (JSON_TYPE(content_json) = 'OBJECT');

ALTER TABLE question ADD COLUMN code VARCHAR(96) NULL AFTER activity_id;
UPDATE question q JOIN activity a ON a.activity_id = q.activity_id
   SET q.code = CONCAT(a.code, '-Q', LPAD(CAST(q.sort_order AS CHAR),
               GREATEST(2, CHAR_LENGTH(CAST(q.sort_order AS CHAR))), '0'));
ALTER TABLE question
  MODIFY COLUMN code VARCHAR(96) NOT NULL,
  ADD UNIQUE KEY uq_question_code (code),
  ADD CONSTRAINT ck_question_code CHECK (CHAR_LENGTH(TRIM(code)) > 0),
  ADD CONSTRAINT ck_question_options_object CHECK (options_json IS NULL OR JSON_TYPE(options_json) = 'OBJECT');

-- Cần đối chiếu mã đã sinh với dataset trước lần import đầu tiên.
-- Không thay đổi PK/FK hiện có hoặc lịch sử của học sinh.
