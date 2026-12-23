// Chặn request chưa đăng nhập; gắn học sinh vào req.student.
// Route luôn lấy student_id từ đây, không nhận từ request.
const HttpError = require('../utils/http-error');
const { readSession } = require('../utils/session');
const { findStudent } = require('../services/account');

async function requireAuth(req, res, next) {
  const studentId = readSession(req);
  // Cookie còn hạn nhưng tài khoản có thể không còn (vd. DB dev được tạo lại).
  const student = studentId === null ? null : await findStudent(studentId);
  if (!student) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'Em cần đăng nhập để tiếp tục');
  }
  req.student = student;
  next();
}

module.exports = requireAuth;
