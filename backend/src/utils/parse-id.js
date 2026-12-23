// Đọc ID trên đường dẫn: số nguyên dương (khóa BIGINT UNSIGNED AUTO_INCREMENT).
const HttpError = require('./http-error');

function parseId(raw) {
  const id = /^\d{1,16}$/.test(raw) ? Number(raw) : 0;
  if (!Number.isSafeInteger(id) || id === 0) {
    throw new HttpError(400, 'INVALID_ID', 'ID trên đường dẫn phải là số nguyên dương');
  }
  return id;
}

module.exports = parseId;
