// Băm và kiểm tra mật khẩu bằng scrypt có sẵn trong Node.js.
// Chuỗi lưu trong DB: $scrypt$N=32768,r=8,p=3$<salt base64>$<khóa base64>
// Tham số nằm trong chuỗi, nên sau này tăng tham số thì mật khẩu cũ vẫn kiểm tra được.
const crypto = require('node:crypto');
const { promisify } = require('node:util');

const scrypt = promisify(crypto.scrypt);

// Một trong các mức OWASP khuyến nghị (khoảng 32 MB bộ nhớ mỗi lần băm).
const PARAMS = { N: 2 ** 15, r: 8, p: 3 };
const SALT_BYTES = 16;
const KEY_BYTES = 32;
const HASH_PATTERN = /^\$scrypt\$N=(\d+),r=(\d+),p=(\d+)\$([A-Za-z0-9+/=]+)\$([A-Za-z0-9+/=]+)$/;

function deriveKey(password, salt, keyBytes, { N, r, p }) {
  // Cùng một mật khẩu có dấu có thể được gõ ra hai dạng Unicode khác nhau tùy bàn phím.
  const normalized = password.normalize('NFC');
  // scrypt cần hơn 128*N*r byte một chút; maxmem mặc định (32 MB) không đủ.
  return scrypt(normalized, salt, keyBytes, { N, r, p, maxmem: 2 * 128 * N * r });
}

function format(salt, key) {
  const { N, r, p } = PARAMS;
  return `$scrypt$N=${N},r=${r},p=${p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(SALT_BYTES);
  return format(salt, await deriveKey(password, salt, KEY_BYTES, PARAMS));
}

async function verifyPassword(password, stored) {
  const match = HASH_PATTERN.exec(stored);
  if (!match) return false;
  const [N, r, p] = match.slice(1, 4).map(Number);
  const salt = Buffer.from(match[4], 'base64');
  const expected = Buffer.from(match[5], 'base64');
  const actual = await deriveKey(password, salt, expected.length, { N, r, p });
  return crypto.timingSafeEqual(actual, expected);
}

// Chuỗi băm không ứng với mật khẩu nào. Dùng khi username không tồn tại, để thời gian
// trả lời giống như khi sai mật khẩu.
const DUMMY_HASH = format(crypto.randomBytes(SALT_BYTES), crypto.randomBytes(KEY_BYTES));

module.exports = { hashPassword, verifyPassword, DUMMY_HASH };
