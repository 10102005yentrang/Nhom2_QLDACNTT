-- =====================================================================
-- DỮ LIỆU THỬ CHO MÔI TRƯỜNG PHÁT TRIỂN – KHÔNG PHẢI NỘI DUNG SGK.
-- Tên Unit/Lesson là nhãn giả "[THỬ] ...", chỉ để thử API /api/units.
-- Học liệu thật được nạp bằng script import (Python + JSON), không lấy từ file này.
--
-- Chạy MỘT lần trên database english6 vừa tạo từ schema.sql (trong thư mục backend/,
-- chạy được cả PowerShell lẫn Git Bash; không chuyển file bằng "<" ngay trong PowerShell
-- vì PowerShell không hỗ trợ và có thể làm hỏng chữ tiếng Việt):
--   Docker:  docker cp db/seed_dev.sql english6-mysql:/tmp/seed_dev.sql
--            docker exec english6-mysql sh -c 'MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysql -uroot --default-character-set=utf8mb4 < /tmp/seed_dev.sql'
--   Local:   mysql -u root -p --default-character-set=utf8mb4 -e "source db/seed_dev.sql"
-- Chạy lại sẽ báo "Duplicate entry" và không ghi gì thêm (cả file nằm trong
-- một transaction). Muốn làm lại: Docker `docker compose down -v`, local DROP DATABASE
-- english6 rồi chạy lại schema.sql.
--
-- Mã lesson_type dùng ở đây (GS, ACL1, ACL2, COMM, SKILLS1, SKILLS2, LB, PROJECT;
-- Review: LANGUAGE, SKILLS) là đề xuất tạm, DataDictionary chưa chốt danh sách.
-- =====================================================================

USE english6;
SET NAMES utf8mb4 COLLATE utf8mb4_0900_ai_ci;

START TRANSACTION;

-- 3 Unit + 1 Review của tập 1. U03 để is_published = FALSE và không có lesson,
-- để thử danh sách rỗng.
INSERT INTO unit (code, volume, unit_type, number, title, sort_order, is_published) VALUES
  ('U01', 1, 'UNIT',   1, '[THỬ] Unit 1',   1, TRUE),
  ('U02', 1, 'UNIT',   2, '[THỬ] Unit 2',   2, TRUE),
  ('U03', 1, 'UNIT',   3, '[THỬ] Unit 3',   3, FALSE),
  ('R1',  1, 'REVIEW', 1, '[THỬ] Review 1', 4, TRUE);

-- Lesson gắn với Unit qua code (không ghi cứng unit_id).
INSERT INTO lesson (unit_id, code, lesson_type, title, page_from, page_to, sort_order)
SELECT u.unit_id, v.code, v.lesson_type, v.title, v.page_from, v.page_to, v.sort_order
  FROM (
    SELECT 'U01' AS unit_code, 'U01-GS' AS code, 'GS' AS lesson_type,
           '[THỬ] Getting Started' AS title, NULL AS page_from, NULL AS page_to, 1 AS sort_order
    UNION ALL SELECT 'U01', 'U01-ACL1',    'ACL1',    '[THỬ] A Closer Look 1', NULL, NULL, 2
    UNION ALL SELECT 'U01', 'U01-ACL2',    'ACL2',    '[THỬ] A Closer Look 2', NULL, NULL, 3
    UNION ALL SELECT 'U01', 'U01-COMM',    'COMM',    '[THỬ] Communication',   NULL, NULL, 4
    UNION ALL SELECT 'U01', 'U01-SKILLS1', 'SKILLS1', '[THỬ] Skills 1',        NULL, NULL, 5
    UNION ALL SELECT 'U01', 'U01-SKILLS2', 'SKILLS2', '[THỬ] Skills 2',        NULL, NULL, 6
    UNION ALL SELECT 'U01', 'U01-LB',      'LB',      '[THỬ] Looking Back',    NULL, NULL, 7
    UNION ALL SELECT 'U01', 'U01-PROJECT', 'PROJECT', '[THỬ] Project',         NULL, NULL, 8
    UNION ALL SELECT 'U02', 'U02-GS',      'GS',      '[THỬ] Getting Started', NULL, NULL, 1
    UNION ALL SELECT 'U02', 'U02-ACL1',    'ACL1',    '[THỬ] A Closer Look 1', NULL, NULL, 2
    UNION ALL SELECT 'R1',  'R1-LANGUAGE', 'LANGUAGE','[THỬ] Language',        NULL, NULL, 1
    UNION ALL SELECT 'R1',  'R1-SKILLS',   'SKILLS',  '[THỬ] Skills',          NULL, NULL, 2
  ) AS v
  JOIN unit u ON u.code = v.unit_code;

COMMIT;

-- Kiểm tra nhanh: 4 unit, 12 lesson.
SELECT (SELECT COUNT(*) FROM unit) AS units, (SELECT COUNT(*) FROM lesson) AS lessons;
