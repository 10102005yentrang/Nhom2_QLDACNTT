// Middleware lỗi cuối cùng: luôn trả JSON { error: { code, message } },
// riêng VALIDATION_ERROR có thêm fields.
// Lỗi 5xx không lộ chi tiết SQL/kết nối ra client; chi tiết chỉ ghi log server.
const HttpError = require('../utils/http-error');
const { isUnavailableError } = require('../config/db');

// Không log nguyên err: lỗi của mysql2 có err.sql là câu lệnh đã ghép tham số, chứa
// giá trị băm mật khẩu và bài làm của học sinh.
function logError(req, err) {
  console.error(
    `[${req.method} ${req.originalUrl}]`,
    err?.code ?? err?.name,
    err?.sqlMessage ?? err?.message,
    err?.stack,
  );
}

// Lỗi 4xx do Express và body-parser tạo ra (không phải HttpError của app).
function isClientError(err) {
  return err?.status >= 400 && err.status < 500;
}

// eslint-disable-next-line no-unused-vars -- Express nhận diện middleware lỗi qua 4 tham số
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Lỗi máy chủ';
  let fields;

  if (err instanceof HttpError) {
    ({ status, code, message, fields } = err);
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Body quá lớn';
  } else if (err instanceof URIError && isClientError(err)) {
    // Tham số đường dẫn hỏng mã hóa, vd. /api/units/%zz/lessons; mọi tham số đều là ID.
    status = 400;
    code = 'INVALID_ID';
    message = 'ID trên đường dẫn phải là số nguyên dương';
  } else if (isClientError(err)) {
    // Còn lại là body không đọc được: sai cú pháp, charset hoặc kiểu nén lạ, bị ngắt giữa chừng.
    status = 400;
    code = 'INVALID_JSON';
    message = 'Body JSON không hợp lệ';
  } else if (isUnavailableError(err)) {
    status = 503;
    code = 'DB_UNAVAILABLE';
    message = 'Không kết nối được cơ sở dữ liệu';
  }

  // Chỉ lỗi 429 có retryAfter (số giây phải chờ).
  if (err instanceof HttpError && err.retryAfter) res.set('Retry-After', String(err.retryAfter));

  if (status >= 500) {
    logError(req, err);
  }

  // JSON bỏ qua khóa có giá trị undefined, nên lỗi khác không có fields.
  return res.status(status).json({ error: { code, message, fields } });
}

module.exports = errorHandler;
