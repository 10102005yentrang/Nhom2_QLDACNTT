// Middleware lỗi cuối cùng: luôn trả JSON { error: { code, message } }.
// Lỗi 5xx không lộ chi tiết SQL/kết nối ra client; chi tiết chỉ ghi log server.
const HttpError = require('../utils/http-error');
const { isUnavailableError } = require('../config/db');

// eslint-disable-next-line no-unused-vars -- Express nhận diện middleware lỗi qua 4 tham số
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Lỗi máy chủ';

  if (err instanceof HttpError) {
    ({ status, code, message } = err);
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    code = 'INVALID_JSON';
    message = 'Body JSON không hợp lệ';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Body quá lớn';
  } else if (isUnavailableError(err)) {
    status = 503;
    code = 'DB_UNAVAILABLE';
    message = 'Không kết nối được cơ sở dữ liệu';
  }

  if (status >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  return res.status(status).json({ error: { code, message } });
}

module.exports = errorHandler;
