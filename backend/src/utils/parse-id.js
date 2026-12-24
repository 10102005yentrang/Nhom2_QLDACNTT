// Đọc ID trên đường dẫn: số nguyên dương (khóa BIGINT UNSIGNED AUTO_INCREMENT).
const HttpError = require('./http-error');
const { readPositiveInt } = require('./validation');

function parseId(raw) {
  const id = readPositiveInt(raw);
  if (id === null) {
    throw new HttpError(400, 'INVALID_ID', 'ID trên đường dẫn phải là số nguyên dương');
  }
  return id;
}

module.exports = parseId;
