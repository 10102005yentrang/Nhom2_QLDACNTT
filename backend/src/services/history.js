// Lịch sử làm bài tự chấm (API 13, 14). Chỉ đọc. Không xét quyền Unit: bài đã làm thì xem lại
// được, kể cả khi hoạt động đã gỡ xuất bản.
const { pool } = require('../config/db');
const HttpError = require('../utils/http-error');
const { assertNoErrors, readPositiveInt } = require('../utils/validation');
const { loadDraft } = require('./curriculum');
const { loadResult } = require('./attempt-result');

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;

// Trả { data, meta }.
async function listAttempts(studentId, query) {
  const { page, pageSize, activityId } = readQuery(query);
  const where = `t.student_id = ? AND t.status = 'SUBMITTED'${activityId ? ' AND t.activity_id = ?' : ''}`;
  const params = activityId ? [studentId, activityId] : [studentId];

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM attempt t WHERE ${where}`, params);
  const [rows] = await pool.query(
    `SELECT t.attempt_id, t.activity_id, a.code AS activity_code, a.instruction,
            u.unit_id, u.unit_type, u.number AS unit_number, u.title AS unit_title,
            l.lesson_id, l.lesson_type, l.title AS lesson_title,
            t.score, t.max_score, t.submitted_at
       FROM attempt t
       JOIN activity a ON a.activity_id = t.activity_id
       JOIN lesson l ON l.lesson_id = a.lesson_id
       JOIN unit u ON u.unit_id = l.unit_id
      WHERE ${where}
      ORDER BY t.submitted_at DESC, t.attempt_id DESC
      LIMIT ? OFFSET ?`,
    [...params, pageSize, (page - 1) * pageSize],
  );
  return {
    data: rows.map((row) => ({ ...row, score: Number(row.score), max_score: Number(row.max_score) })),
    meta: { page, page_size: pageSize, total },
  };
}

async function getAttempt(studentId, attemptId) {
  const [[attempt]] = await pool.query(
    'SELECT activity_id, status FROM attempt WHERE attempt_id = ? AND student_id = ?',
    [attemptId, studentId],
  );
  // Lượt của người khác trả giống hệt lượt không tồn tại.
  if (!attempt) throw new HttpError(404, 'ATTEMPT_NOT_FOUND', 'Không tìm thấy lượt làm bài này');
  return attempt.status === 'DRAFT'
    ? loadDraft(pool, attemptId, attempt.activity_id)
    : loadResult(pool, attemptId);
}

function readQuery(query) {
  const fields = {};
  const read = (name, fallback) => {
    if (query[name] === undefined) return fallback;
    const value = readPositiveInt(query[name]);
    if (value === null) fields[name] = 'Phải là số nguyên dương';
    return value;
  };
  const page = read('page', 1);
  const pageSize = read('page_size', DEFAULT_PAGE_SIZE);
  if (pageSize > MAX_PAGE_SIZE) fields.page_size = `Tối đa ${MAX_PAGE_SIZE} dòng mỗi trang`;
  const activityId = read('activity_id', null);
  assertNoErrors(fields);
  return { page, pageSize, activityId };
}

module.exports = { listAttempts, getAttempt };
