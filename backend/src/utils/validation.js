// Báo lỗi VALIDATION_ERROR theo từng ô, và đọc số trên đường dẫn hay query string.
const HttpError = require('./http-error');

// fields: { ten_truong: 'thông báo' }; rỗng nghĩa là không có lỗi.
function assertNoErrors(fields) {
  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Thông tin chưa hợp lệ', fields);
  }
}

// Số nguyên dương viết bằng chữ số, hoặc null. raw là mảng khi tham số bị lặp.
function readPositiveInt(raw) {
  const value = typeof raw === 'string' && /^\d{1,16}$/.test(raw) ? Number(raw) : 0;
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

module.exports = { assertNoErrors, readPositiveInt };
