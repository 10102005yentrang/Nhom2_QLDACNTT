// Nơi duy nhất nạp khung chương trình (Unit, Lesson, Activity) cùng trạng thái của một
// học sinh. Quyền mở Unit và tiến độ luôn tính lại từ dữ liệu gốc (attempt, self_assessment),
// không lấy số trong lesson_progress vì tổng số bài đổi khi nhập thêm học liệu.
const HttpError = require('../utils/http-error');
const { computeAccess } = require('../rules/access');
const { activityProgress, groupProgress } = require('../rules/progress');
const { toChecklist, tickedIds } = require('../utils/activity-content');
const { toValue } = require('../utils/answers');

// published, required chỉ tính khi đúng bằng JSON true ("true", 1 hay thiếu đều là không).
const JSON_IS_TRUE = (key) => `(JSON_EXTRACT(a.content_json, '$.${key}') = CAST('true' AS JSON)) IS TRUE`;

// Câu đã trả lời: có given_value; riêng MULTI_FIELD phải điền đủ mọi ô. Nơi duy nhất ghi quy tắc
// này. Dùng với bí danh w (attempt_answer) và q (question). CASE để chỉ đọc JSON ở câu có JSON.
const IS_ANSWERED = `CASE
  WHEN JSON_UNQUOTE(JSON_EXTRACT(q.options_json, '$.input.type')) = 'MULTI_FIELD'
  THEN IF(JSON_VALID(w.given_value), JSON_LENGTH(w.given_value) = JSON_LENGTH(q.options_json, '$.input.fields'), FALSE)
  ELSE w.given_value IS NOT NULL END`;

// db: pool, hoặc connection đang mở transaction.
// Trả mảng Unit theo sort_order; mỗi Unit có access, progress, lessons; mỗi Lesson có
// progress, activities; mỗi Activity có published, required, status, percent, điểm, draft_id.
// activities gồm cả hoạt động chưa xuất bản: nơi dùng phải tự xét published.
async function loadCurriculum(db, studentId) {
  const [units] = await db.query(
    `SELECT unit_id, code, volume, unit_type, number, title, sort_order, is_published
       FROM unit
      ORDER BY sort_order`,
  );
  const [lessons] = await db.query(
    `SELECT lesson_id, unit_id, code, lesson_type, title, page_from, page_to, sort_order
       FROM lesson
      ORDER BY unit_id, sort_order`,
  );
  const [activities] = await db.query(
    `SELECT a.activity_id, a.lesson_id, a.code, a.sort_order, a.skill, a.grading_mode,
            a.activity_type, a.instruction,
            ${JSON_IS_TRUE('published')} AS published,
            ${JSON_IS_TRUE('required')} AS required,
            JSON_EXTRACT(a.content_json, '$.checklist') AS checklist,
            (SELECT COUNT(*) FROM question q WHERE q.activity_id = a.activity_id) AS question_count
       FROM activity a
      ORDER BY a.lesson_id, a.sort_order`,
  );
  const [attempts] = await db.query(
    `SELECT t.attempt_id, t.activity_id, t.status, t.submitted_at, t.score,
            COUNT(w.attempt_answer_id) AS total, COUNT(IF(${IS_ANSWERED}, 1, NULL)) AS answered
       FROM attempt t
       LEFT JOIN attempt_answer w ON w.attempt_id = t.attempt_id
       LEFT JOIN question q ON q.question_id = w.question_id
      WHERE t.student_id = ?
      GROUP BY t.attempt_id`,
    [studentId],
  );
  const [selfRows] = await db.query(
    'SELECT activity_id, status, checklist_json FROM self_assessment WHERE student_id = ?',
    [studentId],
  );

  for (const attempt of attempts) {
    // mysql2 trả DECIMAL thành chuỗi.
    if (attempt.score !== null) attempt.score = Number(attempt.score);
  }
  const lessonsByUnit = Map.groupBy(lessons, (row) => row.unit_id);
  const activitiesByLesson = Map.groupBy(activities, (row) => row.lesson_id);
  const attemptsByActivity = Map.groupBy(attempts, (row) => row.activity_id);
  const selfByActivity = new Map(selfRows.map((row) => [row.activity_id, row]));

  for (const activity of activities) {
    const own = attemptsByActivity.get(activity.activity_id) ?? [];
    activity.published = activity.published === 1;
    activity.required = activity.required === 1;
    activity.draft_id = own.find((item) => item.status === 'DRAFT')?.attempt_id ?? null;
    const checklist = activity.grading_mode === 'SELF' ? toChecklist(activity.checklist) : [];
    delete activity.checklist; // chỉ hiện sau khi xác nhận (API 15)
    const self = selfByActivity.get(activity.activity_id);
    Object.assign(activity, activityProgress({
      gradingMode: activity.grading_mode,
      questionCount: activity.question_count,
      attempts: own,
      self: self ? { status: self.status, ticked: tickedIds(checklist, self.checklist_json).length } : null,
      checklistSize: checklist.length,
    }));
  }

  for (const unit of units) {
    unit.lessons = lessonsByUnit.get(unit.unit_id) ?? [];
    for (const lesson of unit.lessons) {
      lesson.activities = activitiesByLesson.get(lesson.lesson_id) ?? [];
      lesson.progress = groupProgress(countedActivities(unit, lesson));
    }
    unit.progress = groupProgress(unit.lessons.flatMap((lesson) => countedActivities(unit, lesson)));
  }

  const access = computeAccess(
    units.map((unit) => ({ ...unit, is_done: unit.progress.status === 'DONE' })),
  );
  for (const unit of units) unit.access = access.get(unit.unit_id);
  return units;
}

// Unit chưa xuất bản thì hoạt động bên trong chưa tính vào tiến độ.
function countedActivities(unit, lesson) {
  return unit.is_published ? lesson.activities.filter((item) => item.published) : [];
}

// Câu hỏi của một hoạt động, gồm cả options_json: phải lọc trước khi gửi cho học sinh.
async function loadQuestions(db, activityId) {
  const [rows] = await db.query(
    `SELECT question_id, code, sort_order, prompt, options_json, points
       FROM question
      WHERE activity_id = ?
      ORDER BY sort_order`,
    [activityId],
  );
  return rows;
}

// Các câu có nội dung trong một lượt, { question_id, given_value, options_json, answered }.
async function loadStoredAnswers(db, attemptId) {
  const [rows] = await db.query(
    `SELECT w.question_id, w.given_value, q.options_json, ${IS_ANSWERED} AS answered
       FROM attempt_answer w
       JOIN question q ON q.question_id = w.question_id
      WHERE w.attempt_id = ? AND w.given_value IS NOT NULL
      ORDER BY q.sort_order`,
    [attemptId],
  );
  return rows;
}

// Lượt đang làm, dạng của API 9; API 8 và 14 dùng lại.
async function loadDraft(db, attemptId, activityId) {
  const answers = (await loadStoredAnswers(db, attemptId)).map((row) => (
    { question_id: row.question_id, value: toValue(row.given_value, row.options_json) }
  ));
  return { attempt_id: attemptId, activity_id: activityId, status: 'DRAFT', answers };
}

function findUnit(units, unitId) {
  const unit = units.find((item) => item.unit_id === unitId);
  if (!unit) throw new HttpError(404, 'UNIT_NOT_FOUND', 'Không tìm thấy Unit này');
  return unit;
}

function findLesson(units, lessonId) {
  for (const unit of units) {
    const lesson = unit.lessons.find((item) => item.lesson_id === lessonId);
    if (lesson) return { unit, lesson };
  }
  throw new HttpError(404, 'LESSON_NOT_FOUND', 'Không tìm thấy bài học này');
}

function findActivity(units, activityId) {
  for (const unit of units) {
    for (const lesson of unit.lessons) {
      const activity = lesson.activities.find((item) => item.activity_id === activityId);
      if (activity?.published) return { unit, lesson, activity };
    }
  }
  throw new HttpError(404, 'ACTIVITY_NOT_FOUND', 'Không tìm thấy hoạt động này');
}

function assertUnitOpen(unit) {
  if (unit.access === 'COMING_SOON') {
    throw new HttpError(403, 'UNIT_NOT_PUBLISHED', 'Phần học này sắp có, em quay lại sau nhé');
  }
  if (unit.access !== 'OPEN') {
    throw new HttpError(403, 'UNIT_LOCKED', 'Em cần hoàn thành phần học trước để mở phần này');
  }
}

module.exports = {
  IS_ANSWERED, loadCurriculum, loadQuestions, loadStoredAnswers, loadDraft,
  findUnit, findLesson, findActivity, assertUnitOpen,
};
