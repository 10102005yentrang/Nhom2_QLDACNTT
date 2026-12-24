// Phần chung của mọi thao tác ghi bài làm (API 9, 10, 11, 15, 16, 18).
//
// Mỗi thao tác là một transaction bắt đầu bằng việc khóa dòng student, nên các request của
// cùng một học sinh chạy lần lượt. Nhờ vậy không có hai lượt nháp cho một hoạt động, không
// nộp trùng, và tiến độ không bị ghi đè. Bên trong chỉ dùng db (connection của transaction).
const { withTransaction } = require('../config/db');
const HttpError = require('../utils/http-error');
const { findNewlyOpened } = require('../rules/access');
const { lockStudent } = require('./account');
const { loadCurriculum, findActivity, assertUnitOpen } = require('./curriculum');

function withStudentLock(studentId, work) {
  return withTransaction(async (db) => {
    // Phải là câu lệnh đầu tiên: ảnh chụp dữ liệu của REPEATABLE READ được tạo ở lần SELECT
    // thường đầu tiên. SELECT trước khi có khóa sẽ thấy dữ liệu cũ của request vừa chạy xong.
    await lockStudent(db, studentId);
    return work(db);
  });
}

const WRONG_MODE_MESSAGES = {
  AUTO: 'Hoạt động này không làm theo kiểu tự chấm',
  SELF: 'Hoạt động này không phải bài tự đánh giá',
  NONE: 'Hoạt động này không dùng nút xác nhận đã học',
};

// Hoạt động học sinh được làm và đúng loại, trả { unit, lesson, activity }.
function findOpenActivity(units, activityId, gradingMode) {
  const found = findActivity(units, activityId);
  assertUnitOpen(found.unit);
  if (found.activity.grading_mode !== gradingMode) {
    throw new HttpError(409, 'WRONG_GRADING_MODE', WRONG_MODE_MESSAGES[gradingMode]);
  }
  return found;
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

// Gọi sau khi đã ghi bài làm: lưu tiến độ và vị trí học, trả phần kết quả chung của API 11,
// 15, 16. before: chương trình trước khi ghi, để biết Unit nào vừa mở.
async function recordOutcome(db, studentId, activityId, before) {
  const after = await loadCurriculum(db, studentId);
  await saveLessonProgress(db, studentId, findActivity(after, activityId).lesson, activityId);
  return toOutcome(after, activityId, findNewlyOpened(before, after));
}

function toOutcome(units, activityId, unlockedUnitId) {
  const { lesson, activity } = findActivity(units, activityId);
  return {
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

module.exports = { withStudentLock, findOpenActivity, saveLessonProgress, recordOutcome, toOutcome };
