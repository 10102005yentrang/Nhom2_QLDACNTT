// Điều kiện mở Unit và Review (BR-01, BR-07; contract mục 7). PM chưa duyệt TBD-01:
// đổi quy tắc thì chỉ sửa file này.

// units: mọi dòng của bảng unit, mỗi phần tử có
//   { unit_id, unit_type, number, sort_order, is_published, is_done }
// Trả Map unit_id -> 'OPEN' | 'LOCKED' | 'COMING_SOON'.
function computeAccess(units) {
  // REVIEW không nằm trong chuỗi mở tuần tự, nên không chặn UNIT đứng sau nó.
  const chain = units
    .filter((unit) => unit.unit_type === 'UNIT')
    .sort((a, b) => a.sort_order - b.sort_order);

  const access = new Map();
  for (const unit of units) {
    if (!unit.is_published) {
      access.set(unit.unit_id, 'COMING_SOON');
    } else {
      const isOpen = unit.unit_type === 'REVIEW' ? isReviewOpen(unit, chain) : isUnitOpen(unit, chain);
      access.set(unit.unit_id, isOpen ? 'OPEN' : 'LOCKED');
    }
  }
  return access;
}

// UNIT đầu tiên luôn mở; UNIT khác mở khi UNIT liền trước đã DONE. Không xét điểm.
function isUnitOpen(unit, chain) {
  const index = chain.indexOf(unit);
  return index === 0 || chain[index - 1].is_done;
}

// Review n mở khi ba UNIT số 3n-2, 3n-1, 3n đều tồn tại và đã DONE.
function isReviewOpen(review, chain) {
  const last = review.number * 3;
  return [last - 2, last - 1, last].every((number) => {
    const unit = chain.find((item) => item.number === number);
    return unit !== undefined && unit.is_done;
  });
}

// Unit vừa chuyển từ LOCKED sang OPEN, hoặc null. Mở cùng lúc UNIT và REVIEW thì báo UNIT.
// before, after: danh sách Unit có access, theo sort_order, trước và sau khi nộp bài.
function findNewlyOpened(before, after) {
  const wasLocked = new Set(
    before.filter((unit) => unit.access === 'LOCKED').map((unit) => unit.unit_id),
  );
  const opened = after.filter((unit) => unit.access === 'OPEN' && wasLocked.has(unit.unit_id));
  const next = opened.find((unit) => unit.unit_type === 'UNIT') ?? opened[0];
  return next?.unit_id ?? null;
}

module.exports = { computeAccess, findNewlyOpened };
