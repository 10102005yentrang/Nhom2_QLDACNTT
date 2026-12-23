// Lỗi có mã HTTP; middleware lỗi chuyển thành JSON { error: { code, message } }.
// fields (chỉ VALIDATION_ERROR dùng): lỗi từng ô, dạng { ten_truong: 'thông báo' }.
class HttpError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

module.exports = HttpError;
