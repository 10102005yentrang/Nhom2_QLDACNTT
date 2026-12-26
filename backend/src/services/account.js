// Tài khoản học sinh: đăng ký, đăng nhập, đọc thông tin.
// Hàm trả { student, passwordHash }: student gửi được cho học sinh, passwordHash chỉ để gắn phiên
// với mật khẩu (utils/session.js).
const { pool } = require('../config/db');
const HttpError = require('../utils/http-error');
const { hashPassword, verifyPassword, DUMMY_HASH } = require('../utils/password');
const { countChars } = require('../utils/text');
const { assertNoErrors } = require('../utils/validation');
const { guardPassword } = require('./password-guard');
const { guardRegistration } = require('./registration-guard');

// Chỉ nhận chữ không dấu: collation của DB coi "hau" và "hậu" là trùng nhau.
const USERNAME_PATTERN = /^[a-z0-9_.]{3,32}$/;

// Ký tự điều khiển (xuống dòng, NUL...) hoặc surrogate lẻ không lưu được đúng vào utf8mb4.
const BAD_NAME_CHARS = /[\p{Cc}\p{Cs}]/u;
// Ít nhất một ký tự nhìn thấy được: không chỉ gồm khoảng trắng, dấu rời hay ký tự tàng hình
// (vd. zero-width space, Hangul filler, ô Braille trống U+2800).
const VISIBLE_CHAR = /[^\p{C}\p{Z}\p{M}\p{Default_Ignorable_Code_Point}\u2800]/u;

function normalizeUsername(value) {
  return value.trim().toLowerCase();
}

// Trả thông báo lỗi, hoặc null khi mật khẩu dùng được.
function checkNewPassword(password) {
  const length = countChars(password.normalize('NFC'));
  return length < 6 || length > 128 ? 'Mật khẩu cần 6–128 ký tự' : null;
}

// Phải kiểm tra typeof trước khi đưa giá trị vào "?": mysql2 bung object thành SQL.
function validateRegister(body) {
  const fields = {};
  const fullName = typeof body?.full_name === 'string' ? body.full_name.trim() : '';
  const username = typeof body?.username === 'string' ? normalizeUsername(body.username) : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  const nameLength = countChars(fullName);
  if (nameLength < 1 || nameLength > 150) {
    fields.full_name = 'Họ tên cần 1–150 ký tự';
  } else if (BAD_NAME_CHARS.test(fullName) || !VISIBLE_CHAR.test(fullName)) {
    fields.full_name = 'Họ tên có ký tự không hợp lệ';
  }
  const usernameLength = countChars(username);
  if (usernameLength < 3 || usernameLength > 32) {
    fields.username = 'Tên đăng nhập cần 3–32 ký tự';
  } else if (!USERNAME_PATTERN.test(username)) {
    fields.username = 'Tên đăng nhập chỉ gồm chữ không dấu, số, dấu _ và dấu chấm';
  }
  const passwordError = checkNewPassword(password);
  if (passwordError) fields.password = passwordError;

  assertNoErrors(fields);
  return { fullName, username, password };
}

function validateLogin(body) {
  const fields = {};
  if (typeof body?.username !== 'string') fields.username = 'Em chưa nhập tên đăng nhập';
  if (typeof body?.password !== 'string') fields.password = 'Em chưa nhập mật khẩu';
  assertNoErrors(fields);
  return { username: normalizeUsername(body.username), password: body.password };
}

// ip: địa chỉ của học sinh, dùng để chặn tạo tài khoản hàng loạt.
async function register(body, ip) {
  const { fullName, username, password } = validateRegister(body);
  guardRegistration(ip);
  const passwordHash = await hashPassword(password);
  try {
    const [result] = await pool.query(
      'INSERT INTO student (username, password_hash, full_name) VALUES (?, ?, ?)',
      [username, passwordHash, fullName],
    );
    return { student: { student_id: result.insertId, username, full_name: fullName }, passwordHash };
  } catch (err) {
    // Để UNIQUE của DB quyết định; SELECT trước vẫn lọt khi hai request đến cùng lúc.
    if (err.code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, 'USERNAME_TAKEN', 'Tên đăng nhập đã có người dùng');
    }
    throw err;
  }
}

// ip: địa chỉ của học sinh, dùng để chống dò mật khẩu.
async function login(body, ip) {
  const { username, password } = validateLogin(body);
  const account = await guardPassword(ip, username, () => checkLogin(username, password));
  if (!account) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Tên đăng nhập hoặc mật khẩu không đúng');
  }
  return account;
}

// Trả null khi sai tên hay sai mật khẩu.
async function checkLogin(username, password) {
  let row = null;
  if (USERNAME_PATTERN.test(username)) {
    const [rows] = await pool.query(
      'SELECT student_id, username, full_name, password_hash FROM student WHERE username = ?',
      [username],
    );
    row = rows[0] ?? null;
  }

  // Luôn băm, kể cả khi không có tài khoản, để không lộ tên nào đã tồn tại.
  const isMatch = await verifyPassword(password, row ? row.password_hash : DUMMY_HASH);
  if (!row || !isMatch) {
    if (row) {
      // Chỉ để theo dõi; việc chặn nằm ở password-guard và không khóa tài khoản (TBD-04).
      await pool.query(
        'UPDATE student SET failed_login_count = failed_login_count + 1 WHERE student_id = ?',
        [row.student_id],
      );
    }
    return null;
  }

  await pool.query(
    'UPDATE student SET failed_login_count = 0, last_login_at = UTC_TIMESTAMP() WHERE student_id = ?',
    [row.student_id],
  );
  return toAccount(row);
}

function validatePasswordChange(body) {
  const fields = {};
  const current = typeof body?.current_password === 'string' ? body.current_password : '';
  const next = typeof body?.new_password === 'string' ? body.new_password : '';
  if (current === '') fields.current_password = 'Em chưa nhập mật khẩu hiện tại';
  const nextError = checkNewPassword(next);
  if (nextError) {
    fields.new_password = nextError;
  } else if (current.normalize('NFC') === next.normalize('NFC')) {
    fields.new_password = 'Mật khẩu mới phải khác mật khẩu hiện tại';
  }
  assertNoErrors(fields);
  return { current, next };
}

// Trả giá trị băm mới. Mọi phiên đang có hết dùng được, kể cả phiên đang gọi: nơi gọi phải cấp
// cookie mới cho máy này.
async function changePassword(student, body, ip) {
  const { current, next } = validatePasswordChange(body);
  const newHash = await guardPassword(ip, student.username, async () => {
    const [[row]] = await pool.query(
      'SELECT password_hash FROM student WHERE student_id = ?',
      [student.student_id],
    );
    if (!row) throw unauthenticated();
    if (!await verifyPassword(current, row.password_hash)) return null;
    const passwordHash = await hashPassword(next);
    // Hai request đổi cùng lúc: chỉ request còn thấy đúng mật khẩu cũ mới ghi được.
    const [result] = await pool.query(
      'UPDATE student SET password_hash = ? WHERE student_id = ? AND password_hash = ?',
      [passwordHash, student.student_id, row.password_hash],
    );
    return result.affectedRows === 1 ? passwordHash : null;
  });
  // Không dùng 401: frontend sẽ hiểu là hết phiên.
  if (!newHash) throw new HttpError(400, 'WRONG_PASSWORD', 'Mật khẩu hiện tại không đúng');
  return newHash;
}

// Dùng chung cho mọi trường hợp cookie không còn ứng với một tài khoản.
function unauthenticated() {
  return new HttpError(401, 'UNAUTHENTICATED', 'Em cần đăng nhập để tiếp tục');
}

// Khóa dòng student đến hết transaction. Tài khoản bị xóa giữa chừng thì coi như hết phiên.
async function lockStudent(db, studentId) {
  const [rows] = await db.query(
    'SELECT student_id FROM student WHERE student_id = ? FOR UPDATE',
    [studentId],
  );
  if (rows.length === 0) throw unauthenticated();
}

async function findStudent(studentId) {
  const [rows] = await pool.query(
    'SELECT student_id, username, full_name, password_hash FROM student WHERE student_id = ?',
    [studentId],
  );
  return rows[0] ? toAccount(rows[0]) : null;
}

function toAccount({ student_id, username, full_name, password_hash }) {
  return { student: { student_id, username, full_name }, passwordHash: password_hash };
}

module.exports = {
  register, login, changePassword, findStudent, lockStudent, unauthenticated,
};
