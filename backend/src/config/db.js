// Pool kết nối MySQL dùng chung cho toàn app.
// Dùng mysql2 (không dùng gói "mysql" cũ): MySQL 8.4 mặc định xác thực
// bằng caching_sha2_password, gói cũ không đăng nhập được.
const mysql = require('mysql2/promise');
const config = require('./env');

const pool = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.name,
  charset: 'utf8mb4_0900_ai_ci', // khớp collation của database english6
  timezone: 'Z', // DB lưu UTC; DATETIME đọc/ghi theo UTC
  waitForConnections: true,
  connectionLimit: config.db.connectionLimit,
  queueLimit: 0,
  connectTimeout: 10000,
  enableKeepAlive: true,
  allowPublicKeyRetrieval: config.db.allowPublicKeyRetrieval, // xem src/config/env.js
  // BIGINT UNSIGNED: trả về number khi còn an toàn, chuỗi khi vượt 2^53.
  supportBigNumbers: true,
  // BOOLEAN trong MySQL là TINYINT(1): đổi sang true/false cho JSON.
  typeCast(field, next) {
    if (field.type === 'TINY' && field.length === 1) {
      const value = field.string();
      return value === null ? null : value === '1';
    }
    return next();
  },
});

// Chạy promise với giới hạn thời gian (dùng cho health check).
function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`DB không phản hồi sau ${ms} ms`);
      err.code = 'DB_TIMEOUT';
      reject(err);
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function ping(timeoutMs = 3000) {
  await withTimeout(pool.query('SELECT 1'), timeoutMs);
}

// Chạy work(connection) trong một transaction: xong thì commit, ném lỗi thì rollback.
// Trong work chỉ dùng connection được đưa vào: gọi pool sẽ nằm ngoài transaction, và khi
// nhiều request cùng giữ connection mà chờ thêm connection nữa thì pool bị kẹt.
async function withTransaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    connection.release();
    return result;
  } catch (err) {
    try {
      await connection.rollback();
      connection.release();
    } catch {
      // Không chắc transaction đã đóng, nên bỏ hẳn kết nối thay vì trả lại pool.
      connection.destroy();
    }
    throw err;
  }
}

// Lỗi cho biết DB không dùng được (khác lỗi SQL của truy vấn).
const UNAVAILABLE_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ENOTFOUND',
  'EAI_AGAIN',
  'ETIMEDOUT',
  'EHOSTUNREACH',
  'PROTOCOL_CONNECTION_LOST',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
  'ER_CON_COUNT_ERROR',
  'PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED',
  'DB_TIMEOUT',
]);

function isUnavailableError(err) {
  return Boolean(err && UNAVAILABLE_CODES.has(err.code));
}

module.exports = { pool, ping, withTransaction, isUnavailableError };
