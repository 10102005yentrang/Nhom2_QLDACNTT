// Đọc cấu hình từ biến môi trường.
// - Local: nạp file backend/.env (dùng chung với docker-compose.yml).
// - Railway/production: không có file .env, biến lấy từ môi trường của dịch vụ.
// Biến đã có sẵn trong môi trường thì không bị .env ghi đè.
const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

function readInt(name, fallback, { min = 1, max = Number.MAX_SAFE_INTEGER } = {}) {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`Biến môi trường ${name}="${raw}" không hợp lệ (cần số nguyên ${min}..${max}).`);
  }
  return value;
}

function readString(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') {
    if (fallback === undefined) {
      throw new Error(`Thiếu biến môi trường ${name}. Xem backend/.env.example.`);
    }
    return fallback;
  }
  return raw.trim();
}

function readBool(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') return fallback;
  const value = raw.trim().toLowerCase();
  if (value === 'true' || value === '1') return true;
  if (value === 'false' || value === '0') return false;
  throw new Error(`Biến môi trường ${name}="${raw}" không hợp lệ (cần true hoặc false).`);
}

function readList(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') return fallback;
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

const dbHost = readString('DB_HOST', '127.0.0.1');
const isLoopbackHost = ['127.0.0.1', 'localhost', '::1'].includes(dbHost);

const env = readString('NODE_ENV', 'development');

// Khóa ký cookie phiên. Bắt buộc ở mọi môi trường: có giá trị mặc định trong code thì
// ai đọc repo cũng tự ký được phiên của học sinh khác.
const sessionSecret = readString('SESSION_SECRET');
if (env === 'production' && (sessionSecret.length < 32 || sessionSecret.startsWith('replace_with_'))) {
  throw new Error('SESSION_SECRET ở production phải là chuỗi ngẫu nhiên từ 32 ký tự, không dùng giá trị mẫu.');
}

const config = {
  env,
  port: readInt('PORT', 4000, { max: 65535 }),
  // Origin của frontend được gọi API trực tiếp (không qua proxy của Vite).
  corsOrigins: readList('CORS_ORIGIN', ['http://localhost:5173', 'http://127.0.0.1:5173']),
  sessionSecret,
  // Số proxy của mình đứng trước backend. 0: không tin X-Forwarded-For, vì ai cũng tự ghi được.
  trustProxy: readInt('TRUST_PROXY', 0, { min: 0, max: 10 }),
  db: {
    host: dbHost,
    port: readInt('DB_PORT', 3306, { max: 65535 }),
    name: readString('DB_NAME', 'english6'),
    user: readString('DB_USER'),
    // Mật khẩu không trim và được phép rỗng (MySQL local không đặt mật khẩu).
    password: process.env.DB_PASSWORD ?? '',
    connectionLimit: readInt('DB_CONNECTION_LIMIT', 10, { max: 100 }),
    // MySQL 8.4 (caching_sha2_password) cần RSA public key của server để gửi mật khẩu
    // khi kết nối không có TLS; mysql2 mặc định chặn việc lấy key này. Mặc định chỉ
    // cho phép khi DB ở chính máy này (127.0.0.1/localhost). DB ở máy khác
    // (vd. Railway private network) thì đặt DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true có chủ đích.
    allowPublicKeyRetrieval: readBool('DB_ALLOW_PUBLIC_KEY_RETRIEVAL', isLoopbackHost),
  },
};

// Hình và audio chưa duyệt, chỉ để xem thử (compose.trial.yaml). Database khác thì không phục vụ.
config.trialMediaDir = readString('TRIAL_MEDIA_DIR', '');
if (config.trialMediaDir && (config.db.name !== 'english6_trial' || env === 'production')) {
  throw new Error('TRIAL_MEDIA_DIR chỉ dùng được với database english6_trial, không dùng ở production.');
}

config.isProduction = config.env === 'production';

module.exports = config;
