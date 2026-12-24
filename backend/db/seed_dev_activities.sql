-- =====================================================================
-- HOẠT ĐỘNG THỬ CHO MÔI TRƯỜNG PHÁT TRIỂN – KHÔNG PHẢI NỘI DUNG SGK.
-- Nội dung do nhóm tự viết, nhãn "[THỬ]", source_ref là DEV_FIXTURE.
-- Unit 1 có đủ loại: SINGLE_CHOICE, TEXT, MULTI_CHOICE, MULTI_FIELD, SELF viết, SELF nói,
-- Project, NONE, CONTEXT_REF, "Now I can" và vài từ vựng. Xong mọi hoạt động bắt buộc
-- của Unit 1 thì Unit 2 (2 hoạt động) mở.
--
-- Chạy sau seed_dev.sql, vì cần các Lesson U01-* và U02-*. Volume mới: Docker Compose tự chạy.
-- Volume có từ trước: xem README.md ở thư mục gốc. Chạy lại không sao: dòng đã có (theo code)
-- được giữ nguyên, chỉ thêm dòng còn thiếu. Cả file nằm trong một transaction.
-- scripts/create-trial-db.sh dùng lại file này cho database english6_trial.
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
  JOIN lesson l ON l.code = v.lesson_code
 WHERE NOT EXISTS (SELECT 1 FROM activity x WHERE x.code = v.code);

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
  JOIN activity a ON a.code = v.activity_code
 WHERE NOT EXISTS (SELECT 1 FROM question x WHERE x.code = v.code);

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
  JOIN question q ON q.code = v.question_code
 WHERE NOT EXISTS (SELECT 1 FROM answer_key x WHERE x.question_id = q.question_id);

-- ---------------------------------------------------------------------
-- Các loại của contract v2.2: kiểu nhập nằm trong options_json.input, cách chấm trong
-- options_json.grading_codec; bài SELF có self_items, checklist, completion.requires_text.
-- extra là phần content_json riêng của từng hoạt động, gộp vào các khóa chung.
-- ---------------------------------------------------------------------
INSERT INTO activity (lesson_id, code, sort_order, skill, grading_mode, activity_type,
                      instruction, content_json, max_score)
SELECT l.lesson_id, v.code, v.sort_order, v.skill, v.grading_mode, v.activity_type, v.instruction,
       JSON_MERGE_PATCH(
         JSON_OBJECT(
           'required', CAST(v.required AS JSON),
           'published', CAST('true' AS JSON),
           'verification_status', 'PENDING',
           'source_ref', JSON_OBJECT('book', 'DEV_FIXTURE'),
           'media_refs', JSON_ARRAY(),
           'blocks', JSON_ARRAY(),
           'checklist', JSON_ARRAY(),
           'completion', JSON_OBJECT()),
         CAST(v.extra AS JSON)),
       v.max_score
  FROM (
    SELECT 'U01-ACL2' AS lesson_code, 'U01-ACL2-A01' AS code, 1 AS sort_order, 'GRAMMAR' AS skill,
           'AUTO' AS grading_mode, 'MULTI_SELECT' AS activity_type, 'true' AS required,
           '[THỬ] Choose ALL the correct answers.' AS instruction,
           '{"widget": "MULTI_SELECT", "blocks": [{"type": "REMEMBER", "title": "Remember!", "items": ["I / you / we / they + play", "he / she / it + plays"]}]}' AS extra,
           2 AS max_score
    UNION ALL SELECT 'U01-ACL2', 'U01-ACL2-A02', 2, 'GRAMMAR', 'AUTO', 'FILL_BLANK', 'true',
           '[THỬ] Complete each sentence. Use the words in the box.',
           '{"widget": "FILL_BLANK", "blocks": [{"type": "WORD_BANK", "items": ["at", "in", "on", "to"]}, {"type": "EXAMPLE", "text": "I get up at six and go to school at seven."}]}', 2
    UNION ALL SELECT 'U01-COMM', 'U01-COMM-A01', 1, 'EVERYDAY', 'NONE', 'READ_ONLY', 'true',
           '[THỬ] Read the conversation aloud.',
           '{"widget": "READ_ONLY", "blocks": [{"type": "DIALOGUE", "title": "At the dev club", "lines": [{"speaker": "Lan", "text": "Hi, Nam. This is Minh."}, {"speaker": "Nam", "text": "Nice to meet you, Minh."}, {"speaker": "Minh", "text": "Nice to meet you, too."}]}]}', NULL
    UNION ALL SELECT 'U01-COMM', 'U01-COMM-A02', 2, 'SPEAKING', 'SELF', 'SPEAKING', 'false',
           '[THỬ] Work in groups. Introduce a friend to another friend.',
           '{"widget": "SPEAKING", "blocks": [{"type": "CONTEXT_REF", "activity_code": "U01-COMM-A01"}], "self_items": [{"code": "U01-COMM-A02-S01", "prompt": "Introduce your friend.", "input": {"type": "TEXT"}}], "checklist": [{"id": "C01", "label": "Em đã nói đủ lời của cả ba bạn."}, {"id": "C02", "label": "Em đã nói to, rõ từng câu."}], "completion": {"requires_text": false}, "self_study_note": "Học một mình: em lần lượt đóng vai từng bạn, đổi giọng khi đổi vai."}', NULL
    UNION ALL SELECT 'U01-SKILLS1', 'U01-SKILLS1-A01', 1, 'READING', 'AUTO', 'MCQ', 'true',
           '[THỬ] Read the text and choose the correct answer.',
           '{"widget": "MCQ", "blocks": [{"type": "TEXT", "title": "My test school", "text": "My test school is small. It has ten rooms and a big yard.\\nWe play chess in the yard after class."}, {"type": "TABLE", "title": "Club time", "headers": ["Club", "Day"], "rows": [["Chess", "Monday"], ["Art", "Tuesday"]]}]}', 1
    UNION ALL SELECT 'U01-SKILLS2', 'U01-SKILLS2-A01', 1, 'WRITING', 'SELF', 'FREE_TEXT', 'true',
           '[THỬ] Write 30-40 words about your school.',
           '{"widget": "FREE_TEXT", "blocks": [{"type": "CONTEXT_REF", "activity_code": "U01-SKILLS1-A01"}, {"type": "LIST", "title": "Ideas", "items": ["its name", "its rooms", "what you do there"]}], "self_items": [{"code": "U01-SKILLS2-A01-S01", "prompt": "Write about your school.", "input": {"type": "TEXT"}}], "checklist": [{"id": "C01", "label": "Em đã viết tên trường."}, {"id": "C02", "label": "Em đã viết ít nhất ba câu."}, {"id": "C03", "label": "Em đã đọc lại và kiểm tra chính tả."}], "completion": {"requires_text": true}}', NULL
    UNION ALL SELECT 'U01-LB', 'U01-LB-A01', 1, 'VOCAB', 'AUTO', 'FILL_BLANK', 'true',
           '[THỬ] Write the correct word.', '{"widget": "FILL_BLANK"}', 2
    UNION ALL SELECT 'U01-PROJECT', 'U01-PROJECT-A01', 1, 'WRITING', 'SELF', 'PROJECT', 'false',
           '[THỬ] Make a poster about your dream club.',
           '{"widget": "PROJECT", "self_items": [{"code": "U01-PROJECT-A01-S01", "prompt": "Describe your poster.", "input": {"type": "TEXT"}}], "checklist": [{"id": "C01", "label": "Em đã làm xong áp phích."}, {"id": "C02", "label": "Em đã giới thiệu áp phích với một người."}], "completion": {"requires_text": false}, "self_study_note": "Học một mình: em có thể giới thiệu áp phích cho người thân."}', NULL
  ) AS v
  JOIN lesson l ON l.code = v.lesson_code
 WHERE NOT EXISTS (SELECT 1 FROM activity x WHERE x.code = v.code);

INSERT INTO question (activity_id, code, sort_order, prompt, options_json, points)
SELECT a.activity_id, v.code, v.sort_order, v.prompt,
       JSON_OBJECT(
         'input', CAST(v.input AS JSON),
         'grading_codec', v.codec,
         'verification_status', 'PENDING',
         'source_ref', JSON_OBJECT('book', 'DEV_FIXTURE')),
       1
  FROM (
    SELECT 'U01-ACL2-A01' AS activity_code, 'U01-ACL2-A01-Q01' AS code, 1 AS sort_order,
           'Which words go with "play"?' AS prompt, 'UNORDERED_ID_SET' AS codec,
           '{"type": "MULTI_CHOICE", "min_selected": 1, "choices": [{"id": "A", "label": "chess"}, {"id": "B", "label": "homework"}, {"id": "C", "label": "football"}, {"id": "D", "label": "breakfast"}]}' AS input
    UNION ALL SELECT 'U01-ACL2-A01', 'U01-ACL2-A01-Q02', 2, 'Which sentences are correct?', 'UNORDERED_ID_SET',
           '{"type": "MULTI_CHOICE", "min_selected": 1, "choices": [{"id": "A", "label": "She plays chess."}, {"id": "B", "label": "He play chess."}, {"id": "C", "label": "They play chess."}]}'
    UNION ALL SELECT 'U01-ACL2-A02', 'U01-ACL2-A02-Q01', 1, 'The club starts (1)______ four o''clock (2)______ Mondays.', 'NORMALIZED_FIELDS',
           '{"type": "MULTI_FIELD", "fields": [{"id": "F01", "label": "(1)"}, {"id": "F02", "label": "(2)"}]}'
    UNION ALL SELECT 'U01-ACL2-A02', 'U01-ACL2-A02-Q02', 2, 'We go (1)______ the art room and draw (2)______ the morning.', 'NORMALIZED_FIELDS',
           '{"type": "MULTI_FIELD", "fields": [{"id": "F01", "label": "(1)"}, {"id": "F02", "label": "(2)"}]}'
    UNION ALL SELECT 'U01-SKILLS1-A01', 'U01-SKILLS1-A01-Q01', 1, 'Where do they play chess?', 'EXACT_ID',
           '{"type": "SINGLE_CHOICE", "choices": [{"id": "A", "label": "in the yard"}, {"id": "B", "label": "in the art room"}, {"id": "C", "label": "at home"}]}'
    UNION ALL SELECT 'U01-LB-A01', 'U01-LB-A01-Q01', 1, 'You sit on it in class. It is a ______.', 'NORMALIZED_TEXT',
           '{"type": "TEXT", "max_length": 60}'
    UNION ALL SELECT 'U01-LB-A01', 'U01-LB-A01-Q02', 2, 'You draw straight lines with it. It is a ______.', 'NORMALIZED_TEXT',
           '{"type": "TEXT", "max_length": 60}'
  ) AS v
  JOIN activity a ON a.code = v.activity_code
 WHERE NOT EXISTS (SELECT 1 FROM question x WHERE x.code = v.code);

-- MULTI_CHOICE và MULTI_FIELD lưu JSON chuẩn hóa (id và khóa đã sắp xếp, không khoảng trắng).
INSERT INTO answer_key (question_id, accepted_value, match_rule, is_primary, source_ref)
SELECT q.question_id, v.accepted_value, v.match_rule, TRUE, 'DEV_FIXTURE'
  FROM (
    SELECT 'U01-ACL2-A01-Q01' AS question_code, '["A","C"]' AS accepted_value, 'EXACT' AS match_rule
    UNION ALL SELECT 'U01-ACL2-A01-Q02',    '["A","C"]',                'EXACT'
    UNION ALL SELECT 'U01-ACL2-A02-Q01',    '{"F01":"at","F02":"on"}',  'EXACT'
    UNION ALL SELECT 'U01-ACL2-A02-Q02',    '{"F01":"to","F02":"in"}',  'EXACT'
    UNION ALL SELECT 'U01-SKILLS1-A01-Q01', 'A',                        'EXACT'
    UNION ALL SELECT 'U01-LB-A01-Q01',      'chair',                    'NORMALIZED'
    UNION ALL SELECT 'U01-LB-A01-Q02',      'ruler',                    'NORMALIZED'
  ) AS v
  JOIN question q ON q.code = v.question_code
 WHERE NOT EXISTS (SELECT 1 FROM answer_key x WHERE x.question_id = q.question_id);

INSERT INTO can_do_item (unit_id, sort_order, statement)
SELECT u.unit_id, v.sort_order, v.statement
  FROM (
    SELECT 1 AS sort_order, '[THỬ] I can introduce a friend.' AS statement
    UNION ALL SELECT 2, '[THỬ] I can write about my school.'
    UNION ALL SELECT 3, '[THỬ] I can talk about a club.'
  ) AS v
  JOIN unit u ON u.code = 'U01'
 WHERE NOT EXISTS (SELECT 1 FROM can_do_item x WHERE x.unit_id = u.unit_id AND x.sort_order = v.sort_order);

INSERT INTO vocabulary (unit_id, word, phonetic, part_of_speech, meaning_vi, example)
SELECT u.unit_id, v.word, v.phonetic, v.part_of_speech, v.meaning_vi, v.example
  FROM (
    SELECT 1 AS n, 'chess' AS word, '/tʃes/' AS phonetic, 'n' AS part_of_speech, '[THỬ] cờ vua' AS meaning_vi,
           'We play chess after class.' AS example
    UNION ALL SELECT 2, 'draw',        '/drɔː/', 'v',   '[THỬ] vẽ', 'I draw a cat.'
    UNION ALL SELECT 3, 'noisy',       NULL,     'adj', '[THỬ] ồn ào', NULL
    UNION ALL SELECT 4, 'after class', NULL,     NULL,  '[THỬ] sau giờ học', 'See you after class.'
  ) AS v
  JOIN unit u ON u.code = 'U01'
 WHERE NOT EXISTS (SELECT 1 FROM vocabulary x WHERE x.unit_id = u.unit_id AND x.word = v.word)
 ORDER BY v.n;

COMMIT;

-- Kiểm tra nhanh: 14 hoạt động, 19 câu, 23 đáp án, 3 mục "Now I can", 4 từ vựng.
SELECT (SELECT COUNT(*) FROM activity) AS activities, (SELECT COUNT(*) FROM question) AS questions,
       (SELECT COUNT(*) FROM answer_key) AS answers, (SELECT COUNT(*) FROM can_do_item) AS can_do,
       (SELECT COUNT(*) FROM vocabulary) AS vocabulary;
