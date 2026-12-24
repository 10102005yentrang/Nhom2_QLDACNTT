// Bài tự đánh giá SELF (API 15) và xác nhận đã học NONE (API 16), cùng lưu ở self_assessment.
// Mỗi học sinh có một dòng cho mỗi hoạt động, chỉ giữ trạng thái hiện tại.
const { pool } = require('../config/db');
const { toChecklist, tickedIds, requiresText } = require('../utils/activity-content');
const { splitWords, isBlank, countChars } = require('../utils/text');
const { assertNoErrors } = require('../utils/validation');
const { loadCurriculum } = require('./curriculum');
const { withStudentLock, findOpenActivity, recordOutcome } = require('./student-work');

const MAX_TEXT_LENGTH = 5000;

function saveSelfAssessment(studentId, activityId, body) {
  return withStudentLock(studentId, async (db) => {
    const before = await loadCurriculum(db, studentId);
    findOpenActivity(before, activityId, 'SELF');
    const content = await loadContent(db, activityId);
    const checklist = toChecklist(content.checklist);
    const saved = await loadRow(db, studentId, activityId);

    const { text, ticked, confirmed } = readBody(body, {
      checklist, needsText: requiresText(content), wasConfirmed: saved?.confirmed === true,
    });
    // DONE là bền: sửa bài hay bỏ đánh dấu sau đó không khóa lại Unit sau.
    const isDone = saved?.status === 'DONE' || (confirmed && ticked.length === checklist.length);
    await writeRow(db, studentId, activityId, saved, {
      text_answer: text,
      word_count: splitWords(text ?? '').length,
      checklist_json: JSON.stringify(ticked),
      confirmed,
      status: isDone ? 'DONE' : 'DRAFT',
    });

    const outcome = await recordOutcome(db, studentId, activityId, before);
    return { ...toSelf(await loadRow(db, studentId, activityId), checklist), ...outcome };
  });
}

function confirmStudied(studentId, activityId) {
  return withStudentLock(studentId, async (db) => {
    const before = await loadCurriculum(db, studentId);
    const { activity } = findOpenActivity(before, activityId, 'NONE');
    if (activity.status !== 'DONE') {
      const saved = await loadRow(db, studentId, activityId);
      await writeRow(db, studentId, activityId, saved, { confirmed: true, status: 'DONE' });
    }
    return recordOutcome(db, studentId, activityId, before);
  });
}

// self_assessment của API 8, hoặc null khi chưa làm.
async function getSelfAssessment(studentId, activityId, contentJson) {
  const row = await loadRow(pool, studentId, activityId);
  return row ? toSelf(row, toChecklist(contentJson.checklist)) : null;
}

// PUT gửi trạng thái đầy đủ, nên thiếu trường là lỗi: coi như trống thì sẽ xóa mất bài đã lưu.
function readBody(body, { checklist, needsText, wasConfirmed }) {
  const fields = {};
  const { text_answer: text, checklist: ids, confirmed } = body ?? {};

  if (typeof confirmed !== 'boolean') fields.confirmed = 'Trạng thái xác nhận phải là true hoặc false';
  if (text !== null && !(typeof text === 'string' && text.isWellFormed())) {
    fields.text_answer = 'Bài viết không hợp lệ';
  } else if (text !== null && countChars(text) > MAX_TEXT_LENGTH) {
    fields.text_answer = `Bài viết dài tối đa ${MAX_TEXT_LENGTH} ký tự`;
  } else if (needsText && (confirmed === true || wasConfirmed) && isBlank(text ?? '')) {
    fields.text_answer = 'Em cần viết bài trước khi xác nhận';
  }
  const known = new Set(checklist.map((item) => item.id));
  if (!Array.isArray(ids) || new Set(ids).size !== ids.length || !ids.every((id) => known.has(id))) {
    fields.checklist = 'Danh sách mục đã làm không hợp lệ';
  }
  assertNoErrors(fields);
  // Đã xác nhận thì không quay lại được.
  return { text, ticked: tickedIds(checklist, ids), confirmed: confirmed || wasConfirmed };
}

// Bài mẫu và nhãn của checklist chỉ hiện sau khi xác nhận (SD-03). sample luôn null: bài mẫu
// nằm ở file riêng của bộ nhập, chưa có trong database.
function toSelf(row, checklist) {
  return {
    status: row.status,
    text_answer: row.text_answer,
    word_count: row.word_count ?? 0,
    checklist: tickedIds(checklist, row.checklist_json),
    confirmed: row.confirmed,
    post_submit: row.confirmed ? { sample: null, checklist } : null,
  };
}

async function loadContent(db, activityId) {
  const [[row]] = await db.query('SELECT content_json FROM activity WHERE activity_id = ?', [activityId]);
  return row.content_json;
}

async function loadRow(db, studentId, activityId) {
  const [rows] = await db.query(
    `SELECT self_id, status, text_answer, word_count, checklist_json, confirmed
       FROM self_assessment
      WHERE student_id = ? AND activity_id = ?`,
    [studentId, activityId],
  );
  return rows[0] ?? null;
}

// values: tên cột -> giá trị; tên cột do code ở trên đặt, không lấy từ request.
async function writeRow(db, studentId, activityId, saved, values) {
  if (saved) {
    await db.query(
      'UPDATE self_assessment SET ?, updated_at = UTC_TIMESTAMP() WHERE self_id = ?',
      [values, saved.self_id],
    );
  } else {
    await db.query(
      'INSERT INTO self_assessment SET ?, updated_at = UTC_TIMESTAMP()',
      [{ student_id: studentId, activity_id: activityId, ...values }],
    );
  }
}

module.exports = { saveSelfAssessment, confirmStudied, getSelfAssessment };
