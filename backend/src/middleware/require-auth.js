// Chặn request chưa đăng nhập; gắn học sinh vào req.student.
// Route luôn lấy student_id từ đây, không nhận từ request.
const HttpError = require('../utils/http-error');
const { readSession, isCurrentPassword } = require('../utils/session');
const { findStudent, unauthenticated } = require('../services/account');

// Các tab của một trình duyệt dùng chung cookie. Tab đang mở của em A mà tab khác đã đăng nhập
// em B thì request của A sẽ chạy bằng phiên của B. Vì vậy frontend gửi kèm X-Student-Id là học
// sinh mà tab đang hiện; khác học sinh của phiên thì từ chối. Header chỉ để so, không cấp quyền.
function assertSameStudent(req, studentId) {
  const expected = req.get('X-Student-Id');
  if (expected !== undefined && expected !== String(studentId)) {
    throw new HttpError(409, 'ACCOUNT_CHANGED', 'Máy này vừa đăng nhập tài khoản khác');
  }
}

async function loadStudent(req) {
  const session = readSession(req);
  if (!session) throw unauthenticated();
  // Cookie còn hạn nhưng tài khoản có thể không còn (vd. DB dev được tạo lại), hoặc đã đổi mật khẩu.
  const account = await findStudent(session.studentId);
  if (!account || !isCurrentPassword(session, account.passwordHash)) throw unauthenticated();
  return account.student;
}

async function requireAuth(req, res, next) {
  const student = await loadStudent(req);
  assertSameStudent(req, student.student_id);
  req.student = student;
  next();
}

// Chỉ cho GET /api/auth/me: tab dùng nó để hỏi ai đang đăng nhập nên không xét X-Student-Id.
async function requireSession(req, res, next) {
  req.student = await loadStudent(req);
  next();
}

module.exports = requireAuth;
module.exports.requireSession = requireSession;
module.exports.assertSameStudent = assertSameStudent;
