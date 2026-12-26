// Phiên đăng nhập: cookie e6_session chứa JWT ký HS256, không cần bảng riêng trong DB.
const { createHmac, randomUUID, timingSafeEqual } = require('node:crypto');
const jwt = require('jsonwebtoken');
const config = require('../config/env');

const COOKIE_NAME = 'e6_session';
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // tính từ lúc đăng nhập, không gia hạn
const MAX_ENDED = 50_000; // khoảng 10 MB

// Đặt và xóa cookie phải cùng thuộc tính thì trình duyệt mới xóa đúng cookie.
const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  path: '/',
  secure: config.isProduction,
};

// Mã các phiên đã đăng xuất -> lúc hết hạn (ms), phiên đăng xuất trước đứng trước. Chỉ nằm trong
// bộ nhớ: khởi động lại server thì cookie đã đăng xuất mà bị chép ra từ trước dùng lại được đến
// khi hết hạn. Đổi mật khẩu thì không phụ thuộc danh sách này.
const ended = new Map();

// Dấu của mật khẩu lúc đăng nhập. Đổi mật khẩu là dấu đổi theo, nên mọi cookie cũ hết dùng được.
// Có khóa bí mật nên không suy ngược ra giá trị băm trong DB.
function passwordMark(studentId, passwordHash) {
  return createHmac('sha256', config.sessionSecret).update(`${studentId}\n${passwordHash}`).digest('base64url');
}

function startSession(res, studentId, passwordHash) {
  const token = jwt.sign({ mark: passwordMark(studentId, passwordHash) }, config.sessionSecret, {
    algorithm: 'HS256',
    subject: String(studentId),
    jwtid: randomUUID(),
    expiresIn: MAX_AGE_SECONDS,
  });
  res.cookie(COOKIE_NAME, token, { ...COOKIE_OPTIONS, maxAge: MAX_AGE_SECONDS * 1000 });
}

// session: kết quả của readSession, có thể null.
function endSession(res, session) {
  if (session) {
    for (const [id, expiresAt] of ended) {
      if (expiresAt > Date.now() && ended.size < MAX_ENDED) break;
      ended.delete(id);
    }
    ended.set(session.id, session.expiresAt);
  }
  res.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);
}

// Trả { id, studentId, mark, expiresAt }, hoặc null khi không có cookie, sai chữ ký, hết hạn hay
// đã đăng xuất. Nơi gọi còn phải so mark với mật khẩu trong DB bằng isCurrentPassword.
function readSession(req) {
  let payload;
  try {
    // Cố định thuật toán để không nhận token tự khai "none" hay thuật toán khác.
    payload = jwt.verify(req.cookies[COOKIE_NAME], config.sessionSecret, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
  const studentId = Number(payload.sub);
  if (!Number.isSafeInteger(studentId) || studentId <= 0) return null;
  if (typeof payload.jti !== 'string' || typeof payload.mark !== 'string' || ended.has(payload.jti)) return null;
  return { id: payload.jti, studentId, mark: payload.mark, expiresAt: payload.exp * 1000 };
}

function isCurrentPassword(session, passwordHash) {
  const [mine, current] = [session.mark, passwordMark(session.studentId, passwordHash)].map((text) => Buffer.from(text));
  return mine.length === current.length && timingSafeEqual(mine, current);
}

module.exports = { startSession, endSession, readSession, isCurrentPassword };
