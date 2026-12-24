// Mục tiêu "Now I can" (API 17, 18). Học sinh tự đánh dấu, không ảnh hưởng tiến độ.
const { pool } = require('../config/db');
const HttpError = require('../utils/http-error');
const { assertNoErrors } = require('../utils/validation');
const { loadCurriculum, findUnit, assertUnitOpen } = require('./curriculum');
const { withStudentLock } = require('./student-work');

async function listCanDo(studentId, unitId) {
  assertUnitOpen(findUnit(await loadCurriculum(pool, studentId), unitId));
  const [rows] = await pool.query(
    `SELECT c.can_do_id, c.sort_order, c.statement, s.can_do_id IS NOT NULL AS checked
       FROM can_do_item c
       LEFT JOIN student_can_do s ON s.can_do_id = c.can_do_id AND s.student_id = ?
      WHERE c.unit_id = ?
      ORDER BY c.sort_order`,
    [studentId, unitId],
  );
  return rows.map((row) => ({ ...row, checked: Boolean(row.checked) }));
}

function setCanDo(studentId, canDoId, body) {
  return withStudentLock(studentId, async (db) => {
    const [[item]] = await db.query(
      'SELECT can_do_id, unit_id, sort_order, statement FROM can_do_item WHERE can_do_id = ?',
      [canDoId],
    );
    if (!item) throw new HttpError(404, 'CAN_DO_NOT_FOUND', 'Không tìm thấy mục này');
    assertUnitOpen(findUnit(await loadCurriculum(db, studentId), item.unit_id));

    const checked = body?.checked;
    assertNoErrors(typeof checked === 'boolean' ? {} : { checked: 'Phải là true hoặc false' });
    if (checked) {
      // Đã đánh dấu rồi thì giữ nguyên ngày đánh dấu đầu tiên.
      await db.query(
        `INSERT INTO student_can_do (student_id, can_do_id, checked_at) VALUES (?, ?, UTC_TIMESTAMP())
         ON DUPLICATE KEY UPDATE can_do_id = VALUES(can_do_id)`,
        [studentId, canDoId],
      );
    } else {
      await db.query('DELETE FROM student_can_do WHERE student_id = ? AND can_do_id = ?', [studentId, canDoId]);
    }
    return { can_do_id: item.can_do_id, sort_order: item.sort_order, statement: item.statement, checked };
  });
}

module.exports = { listCanDo, setCanDo };
