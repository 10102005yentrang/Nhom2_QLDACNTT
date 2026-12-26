// Chống dò mật khẩu, dùng cho đăng nhập và đổi mật khẩu.
// Đếm lần sai theo (IP + tài khoản) và theo IP. Không khóa tài khoản: người lạ ở IP khác cố
// tình nhập sai không làm chủ tài khoản bị chặn.
const { createHash } = require('node:crypto');
const net = require('node:net');
const HttpError = require('../utils/http-error');
const { createFailureCounter } = require('../utils/failure-counter');

const MINUTE = 60 * 1000;
const MAX_KEYS = 10_000; // mỗi bộ đếm, khoảng vài MB

const byAccount = createFailureCounter({
  limit: 10, windowMs: 15 * MINUTE, blockMs: 5 * MINUTE, maxKeys: MAX_KEYS,
});
// Cả lớp có thể dùng chung một IP của trường, nên ngưỡng theo IP cao hơn nhiều.
const byIp = createFailureCounter({
  limit: 100, windowMs: 15 * MINUTE, blockMs: 15 * MINUTE, maxKeys: MAX_KEYS,
});

// verify trả kết quả khi đúng mật khẩu, giá trị rỗng (null, false) khi sai.
async function guardPassword(ip, username, verify) {
  const network = networkOf(ip);
  // Băm để khóa có độ dài cố định và tên đăng nhập không nằm lại trong bộ nhớ.
  const account = createHash('sha256').update(`${network}\n${username}`).digest('base64');

  const waitMs = Math.max(byAccount.blockedFor(account), byIp.blockedFor(network));
  if (waitMs > 0) throw tooManyAttempts(waitMs);

  // Tính là sai trước khi kiểm tra: băm mật khẩu mất thời gian, đếm sau thì nhiều request gửi
  // cùng lúc sẽ thử được quá ngưỡng.
  const undo = [byAccount.add(account), byIp.add(network)];
  let result;
  try {
    result = await verify();
  } catch (err) {
    undo.forEach((run) => run()); // lỗi máy chủ, không phải nhập sai
    throw err;
  }
  if (result) {
    undo.forEach((run) => run());
    byAccount.clear(account);
  }
  return result;
}

// Nhà mạng thường cấp cho một nhà cả dải /64 địa chỉ IPv6, nên đếm theo dải, không theo địa chỉ.
function networkOf(ip) {
  const address = String(ip ?? '').replace(/^::ffff:(?=\d+\.)/i, '').replace(/%.*$/, '');
  if (!net.isIPv6(address)) return net.isIPv4(address) ? address : 'unknown';
  const [head, tail] = address.split('::');
  const groups = head === '' ? [] : head.split(':');
  // "::" thay cho các nhóm 0 ở giữa; phần sau nó chỉ cần khi nằm trong 4 nhóm đầu.
  if (tail !== undefined) {
    const right = tail === '' ? [] : tail.split(':');
    while (groups.length + right.length < 8) groups.push('0');
    groups.push(...right);
  }
  return groups.slice(0, 4).map((group) => parseInt(group, 16).toString(16)).join(':');
}

function tooManyAttempts(waitMs, reason = 'Đã nhập sai mật khẩu nhiều lần') {
  const seconds = Math.ceil(waitMs / 1000);
  const wait = seconds >= 60 ? `${Math.ceil(seconds / 60)} phút` : `${seconds} giây`;
  const err = new HttpError(429, 'TOO_MANY_ATTEMPTS', `${reason}. Em thử lại sau ${wait} nhé`);
  err.retryAfter = seconds;
  return err;
}

module.exports = { guardPassword, networkOf, tooManyAttempts };
