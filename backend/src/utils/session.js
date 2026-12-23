// Phiên đăng nhập: cookie e6_session chứa JWT ký HS256, không cần bảng riêng trong DB.
const jwt = require('jsonwebtoken');
const config = require('../config/env');

const COOKIE_NAME = 'e6_session';
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // tính từ lúc đăng nhập, không gia hạn

// Đặt và xóa cookie phải cùng thuộc tính thì trình duyệt mới xóa đúng cookie.
const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  path: '/',
  secure: config.isProduction,
};

function startSession(res, studentId) {
  const token = jwt.sign({}, config.sessionSecret, {
    algorithm: 'HS256',
    subject: String(studentId),
    expiresIn: MAX_AGE_SECONDS,
  });
  res.cookie(COOKIE_NAME, token, { ...COOKIE_OPTIONS, maxAge: MAX_AGE_SECONDS * 1000 });
}

function endSession(res) {
  res.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);
}

// Trả student_id trong cookie, hoặc null khi không có cookie, sai chữ ký hay hết hạn.
function readSession(req) {
  try {
    // Cố định thuật toán để không nhận token tự khai "none" hay thuật toán khác.
    const payload = jwt.verify(req.cookies[COOKIE_NAME], config.sessionSecret, {
      algorithms: ['HS256'],
    });
    const studentId = Number(payload.sub);
    return Number.isSafeInteger(studentId) && studentId > 0 ? studentId : null;
  } catch {
    return null;
  }
}

module.exports = { startSession, endSession, readSession };
