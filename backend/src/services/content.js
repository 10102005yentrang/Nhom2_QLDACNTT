// Học liệu cho học sinh: danh mục Unit, Lesson, danh sách và nội dung hoạt động.
// Mọi hàm chỉ đọc. Dữ liệu trả về được chọn từng trường theo API_Contract.md mục 4.
const { pool } = require('../config/db');
const HttpError = require('../utils/http-error');
const {
  loadCurriculum, loadQuestions, loadDraft, findUnit, findLesson, findActivity, assertUnitOpen,
} = require('./curriculum');
const { loadMedia } = require('./media');
const { getSelfAssessment } = require('./self-assessment');
const {
  readMediaRefs, toBlocks, contextCodes, toSelfItems, requiresText, toInput, questionMediaId,
} = require('../utils/activity-content');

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
  const published = lesson.activities.filter((item) => item.published);
  return {
    ...toLesson(lesson),
    // Chỉ số đếm, để học sinh biết bài còn thiếu; không trả mã hay nội dung.
    unavailable_activity_count: lesson.activities.length - published.length,
    activities: published.map(toActivity),
  };
}

async function getActivity(studentId, activityId) {
  const units = await loadCurriculum(pool, studentId);
  const { unit, activity } = findActivity(units, activityId);
  assertUnitOpen(unit);

  const [[row]] = await pool.query(
    'SELECT content_json, audio_id FROM activity WHERE activity_id = ?',
    [activityId],
  );
  if (!row) throw new HttpError(404, 'ACTIVITY_NOT_FOUND', 'Không tìm thấy hoạt động này');
  const content = row.content_json;
  const questions = await loadQuestions(pool, activityId);
  const sources = await loadContextSources(units, contextCodes(content));

  const { mediaIds, audioId } = collectMedia(row, questions, sources);
  const mediaById = await loadMedia(audioId === null ? mediaIds : [...mediaIds, audioId]);

  return {
    ...toActivity(activity),
    lesson_id: activity.lesson_id,
    content: {
      widget: typeof content.widget === 'string' ? content.widget : null,
      blocks: buildBlocks(content, sources, (id) => mediaById.has(id)),
      self_items: toSelfItems(content),
      self_study_note: typeof content.self_study_note === 'string' ? content.self_study_note : null,
      requires_text: activity.grading_mode === 'SELF' && requiresText(content),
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
    draft: await getDraft(activity),
    self_assessment: activity.grading_mode === 'SELF'
      ? await getSelfAssessment(studentId, activityId, content)
      : null,
  };
}

// Bài gốc của các khối CONTEXT_REF: Map mã -> { activity_id, instruction, content_json }.
// Chỉ lấy bài học sinh tự mở được, để không lộ nội dung chưa xuất bản hay Unit còn khóa.
async function loadContextSources(units, codes) {
  const sources = new Map();
  for (const unit of units.filter((item) => item.access === 'OPEN')) {
    for (const activity of unit.lessons.flatMap((lesson) => lesson.activities)) {
      if (activity.published && codes.has(activity.code)) sources.set(activity.code, activity);
    }
  }
  if (sources.size === 0) return sources;
  const [rows] = await pool.query(
    'SELECT code, activity_id, instruction, content_json FROM activity WHERE activity_id IN (?)',
    [[...sources.values()].map((activity) => activity.activity_id)],
  );
  return new Map(rows.map((row) => [row.code, row]));
}

// Khối nội dung với CONTEXT_REF đã thay bằng nội dung bài gốc. Media bị ẩn ở bài này hoặc ở
// bài gốc thì không hiện. keepMedia(id): có giữ media_id này không.
function buildBlocks(content, sources, keepMedia) {
  const { hidden } = readMediaRefs(content);
  const keep = (id) => !hidden.has(id) && keepMedia(id);
  return toBlocks(content, keep, (code) => {
    const source = sources.get(code);
    if (!source) return null;
    const { hidden: hiddenInSource } = readMediaRefs(source.content_json);
    return {
      type: 'CONTEXT_REF',
      activity_id: source.activity_id,
      title: source.instruction,
      blocks: toBlocks(source.content_json, (id) => !hiddenInSource.has(id) && keep(id)),
    };
  });
}

// Media được phép hiện trước khi nộp: khai báo ở media_refs, hoặc chỉ được nhắc tới trong
// câu hay khối nội dung (frontend vẫn cần url). Media bị ẩn không được nạp, nên media_id
// của nó ở câu và khối cũng không trả về.
function collectMedia({ content_json: content, audio_id: audio }, questions, sources) {
  const { visible, hidden } = readMediaRefs(content);
  const add = (id) => {
    if (id !== null && !hidden.has(id)) visible.add(id);
    return true;
  };
  buildBlocks(content, sources, add); // chỉ để thu media_id ở các khóa được phép
  for (const question of questions) add(questionMediaId(question.options_json));
  return { mediaIds: [...visible], audioId: hidden.has(audio) ? null : audio };
}

async function getDraft({ activity_id: activityId, draft_id: attemptId }) {
  if (attemptId === null) return null;
  const { answers } = await loadDraft(pool, attemptId, activityId);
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
