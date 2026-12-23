// Chặn request chưa đăng nhập; gắn học sinh vào req.student.
// Route luôn lấy student_id từ đây, không nhận từ request.
const { readSession } = require('../utils/session');
const { findStudent, unauthenticated } = require('../services/account');

async function requireAuth(req, res, next) {
  const studentId = readSession(req);
  // Cookie còn hạn nhưng tài khoản có thể không còn (vd. DB dev được tạo lại).
  const student = studentId === null ? null : await findStudent(studentId);
  if (!student) throw unauthenticated();
  req.student = student;
  next();
}

module.exports = requireAuth;
