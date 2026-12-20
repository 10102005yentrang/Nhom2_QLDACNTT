-- Chỉ chạy trên DB DEV dùng schema.sql mới hoặc migration thành công.
-- Fixture tự tạo, không phải nội dung SGK. Chạy bằng mysql (không --force).
USE english6;
SELECT COUNT(*) AS expected_15_tables
  FROM information_schema.tables WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE';
SELECT COUNT(*) AS expected_106_columns
  FROM information_schema.columns WHERE table_schema = DATABASE();
SELECT COUNT(*) AS expected_19_foreign_keys
  FROM information_schema.referential_constraints WHERE constraint_schema = DATABASE();

START TRANSACTION;
INSERT INTO unit(code, volume, unit_type, number, title, sort_order, is_published)
VALUES ('DEV-SMOKE', 1, 'UNIT', 1, 'Synthetic test', 4294967295, FALSE);
SET @unit_id = LAST_INSERT_ID();
INSERT INTO lesson(unit_id, code, lesson_type, title, sort_order)
VALUES (@unit_id, 'DEV-SMOKE-GS', 'GS', 'Synthetic lesson', 1);
SET @lesson_id = LAST_INSERT_ID();
INSERT INTO activity(lesson_id, code, sort_order, skill, grading_mode, activity_type, instruction, content_json, max_score)
VALUES (@lesson_id, 'DEV-SMOKE-GS-A01', 1, 'VOCAB', 'AUTO', 'MCQ', 'Choose one.',
        JSON_OBJECT('required',JSON_EXTRACT('true','$'),'published',JSON_EXTRACT('false','$'),'verification_status','PENDING','media_refs',JSON_ARRAY()),1);
SET @activity_id = LAST_INSERT_ID();
INSERT INTO question(activity_id, code, sort_order, prompt, options_json, points)
VALUES (@activity_id, 'DEV-SMOKE-GS-A01-Q01', 1, 'Which item can you write with?',
        JSON_OBJECT('choices', JSON_ARRAY(JSON_OBJECT('id','A','label','pencil'),JSON_OBJECT('id','B','label','chair'))),1);
SET @question_id = LAST_INSERT_ID();
INSERT INTO answer_key(question_id, accepted_value, match_rule, is_primary, source_ref)
VALUES (@question_id, 'A', 'EXACT', TRUE, 'DEV_FIXTURE');
SELECT u.code AS unit_code, l.code AS lesson_code, a.code AS activity_code, q.code AS question_code,
       k.accepted_value, JSON_TYPE(a.content_json) AS content_type, JSON_TYPE(q.options_json) AS options_type
  FROM unit u JOIN lesson l ON l.unit_id=u.unit_id
  JOIN activity a ON a.lesson_id=l.lesson_id JOIN question q ON q.activity_id=a.activity_id
  JOIN answer_key k ON k.question_id=q.question_id WHERE u.unit_id=@unit_id;
-- Mong đợi 1 dòng, A, OBJECT, OBJECT.
ROLLBACK;
