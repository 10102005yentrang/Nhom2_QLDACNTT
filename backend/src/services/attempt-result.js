// Kết quả của một lượt đã nộp (API 11, 14), luôn dựng từ dữ liệu đã lưu, nên lần nộp đầu, nộp
// lại và xem lại giống nhau. Chỉ correct_value lấy theo answer_key hiện tại.
const { toValue } = require('../utils/answers');
const { IS_ANSWERED } = require('./curriculum');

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

async function loadResult(db, attemptId) {
  const [[attempt]] = await db.query(
    'SELECT activity_id, submitted_at, score, max_score FROM attempt WHERE attempt_id = ?',
    [attemptId],
  );
  const [answers] = await db.query(
    `SELECT w.question_id, w.given_value, w.is_correct, q.options_json, ${IS_ANSWERED} AS answered
       FROM attempt_answer w
       JOIN question q ON q.question_id = w.question_id
      WHERE w.attempt_id = ?
      ORDER BY q.sort_order`,
    [attemptId],
  );
  const keys = await loadAnswerKeys(db, answers.map((row) => row.question_id));

  return {
    attempt_id: attemptId,
    activity_id: attempt.activity_id,
    status: 'SUBMITTED',
    submitted_at: attempt.submitted_at,
    score: Number(attempt.score),
    max_score: Number(attempt.max_score),
    correct: answers.filter((row) => row.is_correct).length,
    answered: answers.filter((row) => row.answered).length,
    total: answers.length,
    results: answers.map((row) => {
      const primary = keys.get(row.question_id)?.find((key) => key.is_primary);
      return {
        question_id: row.question_id,
        value: toValue(row.given_value, row.options_json),
        is_correct: row.is_correct,
        correct_value: toValue(primary?.accepted_value ?? null, row.options_json),
      };
    }),
  };
}

module.exports = { loadAnswerKeys, loadResult };
