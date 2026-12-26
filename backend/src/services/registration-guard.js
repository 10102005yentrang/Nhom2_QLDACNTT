// Chặn tạo tài khoản hàng loạt từ một mạng. Mỗi lần đăng ký tốn một lần băm mật khẩu (khoảng 32 MB
// và một nhân CPU) và một dòng trong DB.
const { createFailureCounter } = require('../utils/failure-counter');
const { networkOf, tooManyAttempts } = require('./password-guard');

const MINUTE = 60 * 1000;

// Cả lớp có thể cùng đăng ký từ một IP của trường: ngưỡng cao hơn hẳn một lớp, và chờ ngắn.
const byIp = createFailureCounter({
  limit: 100, windowMs: 15 * MINUTE, blockMs: 5 * MINUTE, maxKeys: 10_000,
});

// Gọi sau khi dữ liệu đã hợp lệ. Trùng tên vẫn tính, vì cũng tốn công băm và cho biết tên đã có.
function guardRegistration(ip) {
  const network = networkOf(ip);
  const waitMs = byIp.blockedFor(network);
  if (waitMs > 0) throw tooManyAttempts(waitMs, 'Mạng này vừa đăng ký quá nhiều tài khoản');
  byIp.add(network);
}

module.exports = { guardRegistration };
