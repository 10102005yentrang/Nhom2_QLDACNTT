// Làm bài tự chấm: mở lượt, lưu nháp, nộp và chấm (API 9, 10, 11).
//
// Mỗi thao tác là một transaction bắt đầu bằng việc khóa dòng student, nên các request của
// cùng một học sinh chạy lần lượt. Nhờ vậy không có hai lượt nháp cho một hoạt động, không
// nộp trùng, và tiến độ không bị ghi đè. Bên trong chỉ dùng db (connection của transaction).
const { withTransaction } = require('../config/db');
const HttpError = require('../utils/http-error');
const { parseAnswers } = require('../utils/answers');
const { findNewlyOpened } = require('../rules/access');
const { percentOf } = require('../rules/progress');
const { isCorrect, scoreOf } = require('../rules/scoring');
const { lockStudent } = require('./account');
const {
  loadCurriculum, loadQuestions, loadAnswers, findActivity, assertUnitOpen,
} = require('./curriculum');

// Trả { created, attempt }.
function openAttempt(studentId, activityId) {
  return withStudentLock(studentId, async (db) => {
    const units = await loadCurriculum(db, studentId);
    const { lesson, activity } = findAutoActivity(units, activityId);

    if (activity.draft_id !== null) {
      const answers = await loadAnswers(db, activity.draft_id);
      await saveLessonProgress(db, studentId, lesson, activityId);
      return { created: false, attempt: toDraft(activity.draft_id, activityId, answers) };
    }

    const [result] = await db.query(
      'INSERT INTO attempt (student_id, activity_id, started_at) VALUES (?, ?, UTC_TIMESTAMP())',
      [studentId, activityId],
    );
    const after = findActivity(await loadCurriculum(db, studentId), activityId);
    await saveLessonProgress(db, studentId, after.lesson, activityId);
    return { created: true, attempt: toDraft(result.insertId, activityId, []) };
  });
}

function saveDraft(studentId, attemptId, body) {
  return withStudentLock(studentId, async (db) => {
    const attempt = await lockAttempt(db, studentId, attemptId);
    const units = await loadCurriculum(db, studentId);
    const { lesson, activity } = findAutoActivity(units, attempt.activity_id);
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

    const answered = (await loadAnswers(db, attemptId)).length;
    const total = questions.length;
    return { attempt_id: attemptId, answered, total, percent: percentOf(answered, total) };
  });
}

function submitAttempt(studentId, attemptId, body) {
  return withStudentLock(studentId, async (db) => {
    const attempt = await lockAttempt(db, studentId, attemptId);
    const activityId = attempt.activity_id;
    const before = await loadCurriculum(db, studentId);
    const { activity } = findAutoActivity(before, activityId);

    // Nộp lại do mạng lỗi hoặc bấm hai lần: trả kết quả cũ, bỏ qua body, không ghi gì.
    if (attempt.status === 'SUBMITTED') return toResult(db, attemptId, before, null);

    const questions = await loadQuestions(db, activityId);
    const values = new Map(
      (await loadAnswers(db, attemptId)).map((item) => [item.question_id, item.value]),
    );
    if (body?.answers !== undefined) {
      const changes = parseAnswers(body.answers, activity.activity_type, questions);
      for (const [questionId, value] of changes) values.set(questionId, value);
    }

    const keys = await loadAnswerKeys(db, questions.map((question) => question.question_id));
    const graded = questions.map((question) => {
      const value = values.get(question.question_id) ?? null;
      return {
        question_id: question.question_id,
        points: question.points,
        value,
        is_correct: isCorrect(value, keys.get(question.question_id) ?? []),
      };
    });

    // Ghi cả câu trống, để "đủ câu" của lượt này không đổi khi sau này thêm câu hỏi.
    await writeAnswers(db, attemptId, graded);
    await db.query(
      `UPDATE attempt SET status = 'SUBMITTED', score = ?, submitted_at = UTC_TIMESTAMP()
        WHERE attempt_id = ?`,
      [scoreOf(graded), attemptId],
    );

    const after = await loadCurriculum(db, studentId);
    await saveLessonProgress(db, studentId, findActivity(after, activityId).lesson, activityId);
    return toResult(db, attemptId, after, findNewlyOpened(before, after));
  });
}

function withStudentLock(studentId, work) {
  return withTransaction(async (db) => {
    // Phải là câu lệnh đầu tiên: ảnh chụp dữ liệu của REPEATABLE READ được tạo ở lần SELECT
    // thường đầu tiên. SELECT trước khi có khóa sẽ thấy dữ liệu cũ của request vừa chạy xong.
    await lockStudent(db, studentId);
    return work(db);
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

function findAutoActivity(units, activityId) {
  const found = findActivity(units, activityId);
  assertUnitOpen(found.unit);
  if (found.activity.grading_mode !== 'AUTO') {
    throw new HttpError(409, 'WRONG_GRADING_MODE', 'Hoạt động này không làm theo kiểu tự chấm');
  }
  return found;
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

// Trả Map question_id -> các answer_key của câu đó.
async function loadAnswerKeys(db, questionIds) {
  if (questionIds.length === 0) return new Map();
  const [rows] = await db.query(
    `SELECT question_id, accepted_value, match_rule, is_primary
       FROM answer_key
      WHERE question_id IN (?)
      ORDER BY answer_id`,
    [questionIds],
  );
  return Map.groupBy(rows, (row) => row.question_id);
}

// Gán updated_at rõ ràng: MySQL không tự đổi cột này khi các cột khác giữ nguyên giá trị,
// và "tiếp tục học" sẽ chỉ sai chỗ.
async function saveLessonProgress(db, studentId, lesson, activityId) {
  const { done_activities: done, total_activities: total, percent, status } = lesson.progress;
  await db.query(
    `INSERT INTO lesson_progress (student_id, lesson_id, done_activities, total_activities,
                                  percent, status, last_activity_id, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP()) AS new
     ON DUPLICATE KEY UPDATE
       done_activities = new.done_activities, total_activities = new.total_activities,
       percent = new.percent, status = new.status,
       last_activity_id = new.last_activity_id, updated_at = new.updated_at`,
    [studentId, lesson.lesson_id, done, total, percent, status, activityId],
  );
}

function toDraft(attemptId, activityId, answers) {
  return { attempt_id: attemptId, activity_id: activityId, status: 'DRAFT', answers };
}

// Kết quả của một lượt đã nộp, luôn dựng từ dữ liệu đã lưu, nên lần nộp đầu và nộp lại
// giống nhau. Chỉ correct_value lấy theo answer_key hiện tại.
async function toResult(db, attemptId, units, unlockedUnitId) {
  const [[attempt]] = await db.query(
    'SELECT activity_id, submitted_at, score, max_score FROM attempt WHERE attempt_id = ?',
    [attemptId],
  );
  const [answers] = await db.query(
    `SELECT w.question_id, w.given_value, w.is_correct
       FROM attempt_answer w
       JOIN question q ON q.question_id = w.question_id
      WHERE w.attempt_id = ?
      ORDER BY q.sort_order`,
    [attemptId],
  );
  const keys = await loadAnswerKeys(db, answers.map((row) => row.question_id));
  const { lesson, activity } = findActivity(units, attempt.activity_id);

  return {
    attempt_id: attemptId,
    activity_id: attempt.activity_id,
    status: 'SUBMITTED',
    submitted_at: attempt.submitted_at,
    score: Number(attempt.score),
    max_score: Number(attempt.max_score),
    correct: answers.filter((row) => row.is_correct).length,
    answered: answers.filter((row) => row.given_value !== null).length,
    total: answers.length,
    results: answers.map((row) => ({
      question_id: row.question_id,
      value: row.given_value,
      is_correct: row.is_correct,
      correct_value: keys.get(row.question_id)?.find((key) => key.is_primary)?.accepted_value ?? null,
    })),
    activity: {
      status: activity.status,
      percent: activity.percent,
      latest_score: activity.latest_score,
      best_score: activity.best_score,
    },
    lesson_progress: lesson.progress,
    unlocked_unit_id: unlockedUnitId,
  };
}

module.exports = { openAttempt, saveDraft, submitAttempt };
