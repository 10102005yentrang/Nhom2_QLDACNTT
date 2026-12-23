-- =====================================================================
-- HOẠT ĐỘNG THỬ CHO MÔI TRƯỜNG PHÁT TRIỂN – KHÔNG PHẢI NỘI DUNG SGK.
-- Nội dung do nhóm tự viết, nhãn "[THỬ]", source_ref là DEV_FIXTURE.
-- Đủ để đi hết luồng: xong 4 hoạt động của Unit 1 thì Unit 2 (2 hoạt động) mở.
--
-- Chạy MỘT lần sau seed_dev.sql, vì cần Lesson U01-GS, U01-ACL1, U02-GS, U02-ACL1.
-- Volume mới: Docker Compose tự chạy. Volume có từ trước: xem README.md ở thư mục gốc.
-- Chạy lại sẽ báo "Duplicate entry" và không ghi gì thêm (cả file nằm trong một transaction).
-- =====================================================================

USE english6;
SET NAMES utf8mb4 COLLATE utf8mb4_0900_ai_ci;

START TRANSACTION;

INSERT INTO activity (lesson_id, code, sort_order, skill, grading_mode, activity_type,
                      instruction, content_json, max_score)
SELECT l.lesson_id, v.code, v.sort_order, v.skill, 'AUTO', v.activity_type, v.instruction,
       JSON_OBJECT(
         'required', CAST('true' AS JSON),
         'published', CAST('true' AS JSON),
         'verification_status', 'PENDING',
         'source_ref', JSON_OBJECT('book', 'DEV_FIXTURE'),
         'media_refs', JSON_ARRAY(),
         'blocks', CAST(v.blocks AS JSON)),
       v.max_score
  FROM (
    SELECT 'U01-GS' AS lesson_code, 'U01-GS-A01' AS code, 1 AS sort_order, 'READING' AS skill,
           'TRUE_FALSE' AS activity_type,
           '[THỬ] Read the notice. Choose True or False.' AS instruction,
           '[{"type": "TEXT", "text": "The dev club meets every Friday in Room 9. Bring a notebook."}]' AS blocks,
           2 AS max_score
    UNION ALL SELECT 'U01-GS', 'U01-GS-A02', 2, 'VOCAB', 'MCQ',
           '[THỬ] Choose the correct answer.', '[]', 2
    UNION ALL SELECT 'U01-ACL1', 'U01-ACL1-A01', 1, 'GRAMMAR', 'FILL_BLANK',
           '[THỬ] Fill in each blank with ONE word.',
           '[{"type": "TEXT", "text": "Minh is new here. He (1) ___ a red bike and he (2) ___ to the dev club on foot."}]', 2
    UNION ALL SELECT 'U01-ACL1', 'U01-ACL1-A02', 2, 'GRAMMAR', 'FILL_BLANK',
           '[THỬ] Write the short form.', '[]', 3
    UNION ALL SELECT 'U02-GS', 'U02-GS-A01', 1, 'READING', 'TRUE_FALSE',
           '[THỬ] Read about the test house. Choose True or False.',
           '[{"type": "TEXT", "text": "The test house has two bedrooms. The kitchen is next to the garden."}]', 2
    UNION ALL SELECT 'U02-ACL1', 'U02-ACL1-A01', 1, 'VOCAB', 'MCQ',
           '[THỬ] Choose the correct room.', '[]', 2
  ) AS v
  JOIN lesson l ON l.code = v.lesson_code;

-- options_json NULL: câu TRUE_FALSE tự có hai lựa chọn, câu FILL_BLANK là ô nhập chữ.
INSERT INTO question (activity_id, code, sort_order, prompt, options_json, points)
SELECT a.activity_id, v.code, v.sort_order, v.prompt, v.options_json, v.points
  FROM (
    SELECT 'U01-GS-A01' AS activity_code, 'U01-GS-A01-Q01' AS code, 1 AS sort_order,
           'The dev club meets on Monday.' AS prompt, CAST(NULL AS JSON) AS options_json, 1 AS points
    UNION ALL SELECT 'U01-GS-A01', 'U01-GS-A01-Q02', 2, 'The dev club meets in Room 9.', NULL, 1
    UNION ALL SELECT 'U01-GS-A02', 'U01-GS-A02-Q01', 1, 'Which object can you write with?',
           '{"choices": [{"id": "A", "label": "pencil"}, {"id": "B", "label": "chair"}, {"id": "C", "label": "door"}]}', 1
    UNION ALL SELECT 'U01-GS-A02', 'U01-GS-A02-Q02', 2, 'Which object can you sit on?',
           '{"choices": [{"id": "A", "label": "ruler"}, {"id": "B", "label": "chair"}, {"id": "C", "label": "eraser"}]}', 1
    UNION ALL SELECT 'U01-ACL1-A01', 'U01-ACL1-A01-Q01', 1, '(1) have / has', NULL, 1
    UNION ALL SELECT 'U01-ACL1-A01', 'U01-ACL1-A01-Q02', 2, '(2) go / goes', NULL, 1
    -- Trọng số khác nhau: đúng riêng câu 2 được 66.67 điểm.
    UNION ALL SELECT 'U01-ACL1-A02', 'U01-ACL1-A02-Q01', 1, 'it is', NULL, 1
    UNION ALL SELECT 'U01-ACL1-A02', 'U01-ACL1-A02-Q02', 2, 'they are not', NULL, 2
    UNION ALL SELECT 'U02-GS-A01', 'U02-GS-A01-Q01', 1, 'The test house has three bedrooms.', NULL, 1
    UNION ALL SELECT 'U02-GS-A01', 'U02-GS-A01-Q02', 2, 'The kitchen is next to the garden.', NULL, 1
    UNION ALL SELECT 'U02-ACL1-A01', 'U02-ACL1-A01-Q01', 1, 'Where do you cook?',
           '{"choices": [{"id": "A", "label": "bathroom"}, {"id": "B", "label": "bedroom"}, {"id": "C", "label": "kitchen"}]}', 1
    UNION ALL SELECT 'U02-ACL1-A01', 'U02-ACL1-A01-Q02', 2, 'Where do you sleep?',
           '{"choices": [{"id": "A", "label": "garage"}, {"id": "B", "label": "bedroom"}, {"id": "C", "label": "kitchen"}]}', 1
  ) AS v
  JOIN activity a ON a.code = v.activity_code;

INSERT INTO answer_key (question_id, accepted_value, match_rule, is_primary, source_ref)
SELECT q.question_id, v.accepted_value, v.match_rule, v.is_primary, 'DEV_FIXTURE'
  FROM (
    SELECT 'U01-GS-A01-Q01' AS question_code, 'FALSE' AS accepted_value, 'EXACT' AS match_rule, TRUE AS is_primary
    UNION ALL SELECT 'U01-GS-A01-Q02',   'TRUE',      'EXACT',      TRUE
    UNION ALL SELECT 'U01-GS-A02-Q01',   'A',         'EXACT',      TRUE
    UNION ALL SELECT 'U01-GS-A02-Q02',   'B',         'EXACT',      TRUE
    UNION ALL SELECT 'U01-ACL1-A01-Q01', 'has',       'NORMALIZED', TRUE
    UNION ALL SELECT 'U01-ACL1-A01-Q02', 'goes',      'NORMALIZED', TRUE
    -- Bàn phím điện thoại hay tự đổi ' thành ’, nên chấp nhận cả hai.
    UNION ALL SELECT 'U01-ACL1-A02-Q01', 'it''s',     'NORMALIZED', TRUE
    UNION ALL SELECT 'U01-ACL1-A02-Q01', 'it’s',      'NORMALIZED', FALSE
    UNION ALL SELECT 'U01-ACL1-A02-Q02', 'they aren''t', 'NORMALIZED', TRUE
    UNION ALL SELECT 'U01-ACL1-A02-Q02', 'they aren’t',  'NORMALIZED', FALSE
    UNION ALL SELECT 'U01-ACL1-A02-Q02', 'they''re not', 'NORMALIZED', FALSE
    UNION ALL SELECT 'U01-ACL1-A02-Q02', 'they’re not',  'NORMALIZED', FALSE
    UNION ALL SELECT 'U02-GS-A01-Q01',   'FALSE',     'EXACT',      TRUE
    UNION ALL SELECT 'U02-GS-A01-Q02',   'TRUE',      'EXACT',      TRUE
    UNION ALL SELECT 'U02-ACL1-A01-Q01', 'C',         'EXACT',      TRUE
    UNION ALL SELECT 'U02-ACL1-A01-Q02', 'B',         'EXACT',      TRUE
  ) AS v
  JOIN question q ON q.code = v.question_code;

COMMIT;

-- Kiểm tra nhanh: 6 hoạt động, 12 câu, 16 đáp án.
SELECT (SELECT COUNT(*) FROM activity) AS activities, (SELECT COUNT(*) FROM question) AS questions,
       (SELECT COUNT(*) FROM answer_key) AS answers;
