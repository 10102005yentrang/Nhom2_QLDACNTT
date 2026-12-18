// Lỗi có mã HTTP; middleware lỗi chuyển thành JSON { error: { code, message } }.
class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}

module.exports = HttpError;
