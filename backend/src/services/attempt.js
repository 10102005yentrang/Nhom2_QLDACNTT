// Làm bài tự chấm: mở lượt, lưu nháp, nộp và chấm (API 9, 10, 11).
// Mọi thao tác chạy trong withStudentLock và chỉ dùng db được đưa vào.
const HttpError = require('../utils/http-error');
const { parseAnswers, toValue, gradingCodec } = require('../utils/answers');
const { percentOf } = require('../rules/progress');
const { isCorrect, scoreOf } = require('../rules/scoring');
const {
  loadCurriculum, loadQuestions, loadStoredAnswers, loadDraft, findActivity,
} = require('./curriculum');
const {
  withStudentLock, findOpenActivity, saveLessonProgress, recordOutcome, toOutcome,
} = require('./student-work');
const { loadAnswerKeys, loadResult } = require('./attempt-result');

// Trả { created, attempt }.
function openAttempt(studentId, activityId) {
  return withStudentLock(studentId, async (db) => {
    const units = await loadCurriculum(db, studentId);
    const { lesson, activity } = findOpenActivity(units, activityId, 'AUTO');

    if (activity.draft_id !== null) {
      await saveLessonProgress(db, studentId, lesson, activityId);
      return { created: false, attempt: await loadDraft(db, activity.draft_id, activityId) };
    }

    const [result] = await db.query(
      'INSERT INTO attempt (student_id, activity_id, started_at) VALUES (?, ?, UTC_TIMESTAMP())',
      [studentId, activityId],
    );
    const after = findActivity(await loadCurriculum(db, studentId), activityId);
    await saveLessonProgress(db, studentId, after.lesson, activityId);
    return { created: true, attempt: await loadDraft(db, result.insertId, activityId) };
  });
}

function saveDraft(studentId, attemptId, body) {
  return withStudentLock(studentId, async (db) => {
    const attempt = await lockAttempt(db, studentId, attemptId);
    const units = await loadCurriculum(db, studentId);
    const { lesson, activity } = findOpenActivity(units, attempt.activity_id, 'AUTO');
    if (attempt.status === 'SUBMITTED') {
      throw new HttpError(409, 'ATTEMPT_SUBMITTED', 'Bài này đã nộp, em bấm làm lại để có lượt mới');
    }

    const questions = await loadQuestions(db, attempt.activity_id);
    const changes = parseAnswers(body?.answers, activity.activity_type, questions);
    await writeAnswers(db, attemptId, [...changes].map(([questionId, value]) => (
      { question_id: questionId, value, is_correct: null }
    )));
    // Lưu nháp không đổi số hoạt động đã xong, chỉ đổi vị trí học gần nhất.
    await saveLessonProgress(db, studentId, lesson, attempt.activity_id);

    const answered = (await loadStoredAnswers(db, attemptId)).filter((row) => row.answered).length;
    const total = questions.length;
    return { attempt_id: attemptId, answered, total, percent: percentOf(answered, total) };
  });
}

function submitAttempt(studentId, attemptId, body) {
  return withStudentLock(studentId, async (db) => {
    const attempt = await lockAttempt(db, studentId, attemptId);
    const activityId = attempt.activity_id;
    const before = await loadCurriculum(db, studentId);
    const { activity } = findOpenActivity(before, activityId, 'AUTO');

    // Nộp lại do mạng lỗi hoặc bấm hai lần: trả kết quả cũ, bỏ qua body, không ghi gì.
    if (attempt.status === 'SUBMITTED') {
      return { ...await loadResult(db, attemptId), ...toOutcome(before, activityId, null) };
    }

    const questions = await loadQuestions(db, activityId);
    const values = new Map(
      (await loadStoredAnswers(db, attemptId)).map((row) => [row.question_id, row.given_value]),
    );
    if (body?.answers !== undefined) {
      const changes = parseAnswers(body.answers, activity.activity_type, questions);
      for (const [questionId, value] of changes) values.set(questionId, value);
    }

    const keys = await loadAnswerKeys(db, questions.map((question) => question.question_id));
    const graded = questions.map((question) => {
      const options = question.options_json;
      const stored = values.get(question.question_id) ?? null;
      // Nháp cũ không còn đọc được theo kiểu câu hiện tại thì coi như chưa trả lời.
      const value = toValue(stored, options) === null ? null : stored;
      return {
        question_id: question.question_id,
        points: question.points,
        value,
        is_correct: isCorrect(
          value, keys.get(question.question_id) ?? [], gradingCodec(options), options?.strict_article === true,
        ),
      };
    });

    // Ghi cả câu trống, để "đủ câu" của lượt này không đổi khi sau này thêm câu hỏi.
    await writeAnswers(db, attemptId, graded);
    await db.query(
      `UPDATE attempt SET status = 'SUBMITTED', score = ?, submitted_at = UTC_TIMESTAMP()
        WHERE attempt_id = ?`,
      [scoreOf(graded), attemptId],
    );

    const outcome = await recordOutcome(db, studentId, activityId, before);
    return { ...await loadResult(db, attemptId), ...outcome };
  });
}

async function lockAttempt(db, studentId, attemptId) {
  const [rows] = await db.query(
    'SELECT activity_id, status FROM attempt WHERE attempt_id = ? AND student_id = ? FOR UPDATE',
    [attemptId, studentId],
  );
  // Lượt của người khác trả giống hệt lượt không tồn tại.
  if (rows.length === 0) throw new HttpError(404, 'ATTEMPT_NOT_FOUND', 'Không tìm thấy lượt làm bài này');
  return rows[0];
}

// rows: { question_id, value, is_correct }; is_correct là null khi còn nháp.
// Không dùng ON DUPLICATE KEY UPDATE hay DELETE rồi INSERT: chúng khóa cả khoảng trống trong
// index, nhiều học sinh lưu cùng lúc có thể deadlock.
async function writeAnswers(db, attemptId, rows) {
  const [saved] = await db.query(
    'SELECT question_id, attempt_answer_id FROM attempt_answer WHERE attempt_id = ?',
    [attemptId],
  );
  const savedId = new Map(saved.map((row) => [row.question_id, row.attempt_answer_id]));

  for (const row of rows.filter((item) => savedId.has(item.question_id))) {
    await db.query(
      'UPDATE attempt_answer SET given_value = ?, is_correct = ? WHERE attempt_answer_id = ?',
      [row.value, row.is_correct, savedId.get(row.question_id)],
    );
  }
  const added = rows.filter((item) => !savedId.has(item.question_id));
  if (added.length > 0) {
    await db.query(
      'INSERT INTO attempt_answer (attempt_id, question_id, given_value, is_correct) VALUES ?',
      [added.map((row) => [attemptId, row.question_id, row.value, row.is_correct])],
    );
  }
}

module.exports = { openAttempt, saveDraft, submitAttempt };
