// Tiến độ chung của học sinh và vị trí để tiếp tục học (API 12). Chỉ đọc.
const { pool } = require('../config/db');
const { percentOf } = require('../rules/progress');
const { loadCurriculum } = require('./curriculum');

async function getProgress(studentId) {
  const units = await loadCurriculum(pool, studentId);
  // Gồm cả Unit đang khóa và Review; phần "Sắp có" thì chưa tính.
  const published = units.filter((unit) => unit.is_published);

  // Tính theo số hoạt động, không lấy trung bình phần trăm của các Unit.
  const sum = (key) => published.reduce((total, unit) => total + unit.progress[key], 0);
  const done = sum('done_activities');
  const total = sum('total_activities');

  return {
    program: { done_activities: done, total_activities: total, percent: percentOf(done, total) },
    units: published.map((unit) => ({ unit_id: unit.unit_id, ...unit.progress })),
    resume: await findResume(studentId, units),
  };
}

// Hoạt động học gần nhất mà học sinh vẫn vào được, hoặc null.
// Mỗi Lesson lưu một vị trí; vị trí đã bị gỡ hay Unit đã khóa thì lùi về Lesson học trước đó.
async function findResume(studentId, units) {
  // updated_at chỉ chính xác đến giây; trùng giây thì hoạt động có lượt làm mới hơn đứng trước.
  const [positions] = await pool.query(
    `SELECT p.last_activity_id
       FROM lesson_progress p
      WHERE p.student_id = ?
      ORDER BY p.updated_at DESC,
               (SELECT MAX(t.attempt_id) FROM attempt t
                 WHERE t.student_id = p.student_id AND t.activity_id = p.last_activity_id) DESC`,
    [studentId],
  );

  const reachable = new Map();
  for (const unit of units.filter((item) => item.access === 'OPEN')) {
    for (const lesson of unit.lessons) {
      for (const activity of lesson.activities.filter((item) => item.published)) {
        reachable.set(activity.activity_id, {
          unit_id: unit.unit_id,
          lesson_id: lesson.lesson_id,
          activity_id: activity.activity_id,
          has_draft: activity.draft_id !== null,
        });
      }
    }
  }

  const latest = positions.find((row) => reachable.has(row.last_activity_id));
  return latest ? reachable.get(latest.last_activity_id) : null;
}

module.exports = { getProgress };
