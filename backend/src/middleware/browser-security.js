// Bảo vệ học sinh khỏi trang web khác, dựa vào trình duyệt.
const HttpError = require('../utils/http-error');

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Máy chủ phục vụ giao diện phải đặt cùng các header này (frontend/vite.config.ts).
function securityHeaders(req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff', // không đoán kiểu file: file âm thanh không thành mã chạy
    'X-Frame-Options': 'DENY', // không cho trang khác nhúng vào khung để lừa bấm
    'Referrer-Policy': 'same-origin', // không gửi địa chỉ trang đang học cho trang khác
  });
  next();
}

// SameSite=Lax không cho trang khác gửi cookie đi, nhưng trình duyệt vẫn nhận lệnh xóa cookie trong
// câu trả lời, nên một form ở trang lạ đăng xuất được học sinh. Sec-Fetch-Site do trình duyệt tự ghi,
// trang web không sửa được. App Android và công cụ dòng lệnh không gửi header này.
function rejectCrossSiteWrites(req, res, next) {
  if (!READ_METHODS.has(req.method) && req.get('Sec-Fetch-Site') === 'cross-site') {
    throw new HttpError(403, 'CROSS_SITE_REQUEST', 'Yêu cầu này đến từ một trang web khác');
  }
  next();
}

module.exports = { securityHeaders, rejectCrossSiteWrites };
