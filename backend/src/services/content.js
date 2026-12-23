// Học liệu cho học sinh: danh mục Unit, Lesson, danh sách và nội dung hoạt động.
// Mọi hàm chỉ đọc. Dữ liệu trả về được chọn từng trường theo API_Contract.md mục 4.
const { pool } = require('../config/db');
const HttpError = require('../utils/http-error');
const { loadCurriculum, findUnit, findLesson, findActivity, assertUnitOpen } = require('./curriculum');
const { readMediaRefs, toBlocks, toInput, questionMediaId } = require('../utils/activity-content');

async function listUnits(studentId) {
  const units = await loadCurriculum(pool, studentId);
  return units.map((unit) => ({
    unit_id: unit.unit_id,
    code: unit.code,
    volume: unit.volume,
    unit_type: unit.unit_type,
    number: unit.number,
    title: unit.title,
    sort_order: unit.sort_order,
    access: unit.access,
    progress: unit.progress,
  }));
}

async function listLessons(studentId, unitId) {
  const unit = findUnit(await loadCurriculum(pool, studentId), unitId);
  assertUnitOpen(unit);
  return unit.lessons.map(toLesson);
}

async function getLesson(studentId, lessonId) {
  const { unit, lesson } = findLesson(await loadCurriculum(pool, studentId), lessonId);
  assertUnitOpen(unit);
  return {
    ...toLesson(lesson),
    activities: lesson.activities.filter((item) => item.published).map(toActivity),
  };
}

async function getActivity(studentId, activityId) {
  const { unit, activity } = findActivity(await loadCurriculum(pool, studentId), activityId);
  assertUnitOpen(unit);

  const [[row]] = await pool.query(
    'SELECT content_json, audio_id FROM activity WHERE activity_id = ?',
    [activityId],
  );
  if (!row) throw new HttpError(404, 'ACTIVITY_NOT_FOUND', 'Không tìm thấy hoạt động này');
  const [questions] = await pool.query(
    `SELECT question_id, code, sort_order, prompt, options_json, points
       FROM question
      WHERE activity_id = ?
      ORDER BY sort_order`,
    [activityId],
  );

  const { mediaIds, audioId } = collectMedia(row, questions);
  const mediaById = await loadMedia(audioId === null ? mediaIds : [...mediaIds, audioId]);

  return {
    ...toActivity(activity),
    lesson_id: activity.lesson_id,
    content: {
      widget: typeof row.content_json.widget === 'string' ? row.content_json.widget : null,
      blocks: toBlocks(row.content_json, (id) => mediaById.has(id)),
    },
    audio: mediaById.get(audioId) ?? null,
    media: mediaIds.filter((id) => mediaById.has(id)).map((id) => mediaById.get(id)),
    questions: questions.map((question) => {
      const mediaId = questionMediaId(question.options_json);
      return {
        question_id: question.question_id,
        code: question.code,
        sort_order: question.sort_order,
        prompt: question.prompt,
        points: Number(question.points),
        media_id: mediaById.has(mediaId) ? mediaId : null,
        input: toInput(activity.activity_type, question.options_json),
      };
    }),
    draft: await loadDraft(activity.draft_id),
    self_assessment: null, // Đợt 2 (API 15)
  };
}

// Media được phép hiện trước khi nộp: khai báo ở media_refs, hoặc chỉ được nhắc tới trong
// câu hay khối nội dung (frontend vẫn cần url). Media bị ẩn không được nạp, nên media_id
// của nó ở câu và khối cũng không trả về.
function collectMedia({ content_json: content, audio_id: audio }, questions) {
  const { visible, hidden } = readMediaRefs(content);
  const add = (id) => {
    if (id !== null && !hidden.has(id)) visible.add(id);
    return true;
  };
  toBlocks(content, add); // chỉ để thu media_id ở các khóa được phép
  for (const question of questions) add(questionMediaId(question.options_json));
  return { mediaIds: [...visible], audioId: hidden.has(audio) ? null : audio };
}

async function loadMedia(ids) {
  if (ids.length === 0) return new Map();
  const [rows] = await pool.query(
    'SELECT media_id, media_type, url, duration_sec FROM media_asset WHERE media_id IN (?)',
    [ids],
  );
  return new Map(rows.map((row) => [row.media_id, {
    media_id: row.media_id,
    media_type: row.media_type,
    url: row.url,
    duration_sec: row.duration_sec === null ? null : Number(row.duration_sec),
  }]));
}

async function loadDraft(attemptId) {
  if (attemptId === null) return null;
  const [answers] = await pool.query(
    `SELECT w.question_id, w.given_value AS value
       FROM attempt_answer w
       JOIN question q ON q.question_id = w.question_id
      WHERE w.attempt_id = ? AND w.given_value IS NOT NULL
      ORDER BY q.sort_order`,
    [attemptId],
  );
  return { attempt_id: attemptId, answers };
}

function toLesson(lesson) {
  return {
    lesson_id: lesson.lesson_id,
    unit_id: lesson.unit_id,
    code: lesson.code,
    lesson_type: lesson.lesson_type,
    title: lesson.title,
    page_from: lesson.page_from,
    page_to: lesson.page_to,
    sort_order: lesson.sort_order,
    progress: lesson.progress,
  };
}

function toActivity(activity) {
  return {
    activity_id: activity.activity_id,
    code: activity.code,
    sort_order: activity.sort_order,
    skill: activity.skill,
    grading_mode: activity.grading_mode,
    activity_type: activity.activity_type,
    instruction: activity.instruction,
    required: activity.required,
    status: activity.status,
    percent: activity.percent,
    latest_score: activity.latest_score,
    best_score: activity.best_score,
  };
}

module.exports = { listUnits, listLessons, getLesson, getActivity };
