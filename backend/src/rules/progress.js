// Công thức tiến độ (BR-04, BR-05, BR-06; contract mục 7). PM chưa duyệt TBD-03:
// đổi công thức thì chỉ sửa file này.

function percentOf(part, total) {
  return total > 0 ? Math.round((10000 * part) / total) / 100 : 0;
}

// Tiến độ và điểm của một hoạt động.
// attempts: mọi lượt của học sinh, { attempt_id, status, submitted_at, score, answered, total }
//   total là số câu đã lưu trong lượt. Khi nộp mọi câu đều được lưu, kể cả câu trống, nên
//   thêm câu hỏi sau này không làm lượt cũ thành "thiếu câu".
// selfStatus: status trong self_assessment, hoặc null.
function activityProgress({ gradingMode, questionCount, attempts, selfStatus }) {
  if (gradingMode !== 'AUTO') {
    const status = { DONE: 'DONE', DRAFT: 'IN_PROGRESS' }[selfStatus] ?? 'NOT_STARTED';
    return { status, percent: status === 'DONE' ? 100 : 0, latest_score: null, best_score: null };
  }

  const submitted = attempts.filter((item) => item.status === 'SUBMITTED').sort(byNewest);
  const draft = attempts.find((item) => item.status === 'DRAFT');
  const scores = submitted.map((item) => item.score).filter((score) => score !== null);
  const result = {
    latest_score: submitted[0]?.score ?? null,
    best_score: scores.length > 0 ? Math.max(...scores) : null,
  };

  // Chỉ cần một lượt đã nộp đủ câu là DONE mãi, kể cả khi đang làm lại.
  if (submitted.some((item) => item.total > 0 && item.answered === item.total)) {
    return { status: 'DONE', percent: 100, ...result };
  }
  if (draft) {
    // Nháp đủ câu là 100% nhưng chưa nộp thì vẫn chưa DONE.
    return { status: 'IN_PROGRESS', percent: percentOf(draft.answered, questionCount), ...result };
  }
  if (submitted.length > 0) {
    return { status: 'IN_PROGRESS', percent: percentOf(submitted[0].answered, submitted[0].total), ...result };
  }
  return { status: 'NOT_STARTED', percent: 0, ...result };
}

// submitted_at chỉ chính xác đến giây; trùng giây thì lượt có id lớn hơn là mới hơn.
function byNewest(a, b) {
  return b.submitted_at - a.submitted_at || b.attempt_id - a.attempt_id;
}

// Tiến độ của Lesson, Unit hoặc cả chương trình.
// activities: các hoạt động đã xuất bản trong phạm vi đó, { required, status }.
function groupProgress(activities) {
  const required = activities.filter((item) => item.required);
  const total = required.length;
  const done = required.filter((item) => item.status === 'DONE').length;

  let status = 'NOT_STARTED';
  if (total > 0 && done === total) {
    status = 'DONE';
  } else if (activities.some((item) => item.status !== 'NOT_STARTED')) {
    // Tính cả hoạt động không bắt buộc: học sinh đã bắt đầu học.
    status = 'IN_PROGRESS';
  }
  return { status, done_activities: done, total_activities: total, percent: percentOf(done, total) };
}

module.exports = { percentOf, activityProgress, groupProgress };
