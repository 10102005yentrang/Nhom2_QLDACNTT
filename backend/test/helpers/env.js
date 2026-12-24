// Ép biến môi trường cho test. Phải được require TRƯỚC mọi file trong src:
// dotenv không ghi đè biến đã có, nên giá trị đặt ở đây luôn thắng.
const { randomBytes } = require('node:crypto');
const path = require('node:path');

// Mỗi file test dùng một database riêng để chạy song song được (DECISIONS Q49):
// stage2-access.test.js -> english6_test_stage2_access
const TEST_DB_PATTERN = /^english6_test_[a-z0-9_]{1,50}$/;
const slug = path
  .basename(process.argv[1] ?? 'adhoc')
  .replace(/(\.test)?\.[cm]?js$/, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '_')
  .slice(0, 50);
const TEST_DB = `english6_test_${slug}`;

function assertTestDbName(name) {
  if (name !== TEST_DB || !TEST_DB_PATTERN.test(name)) {
    throw new Error(`Từ chối chạy test trên database "${name}": chỉ được dùng "${TEST_DB}".`);
  }
}
assertTestDbName(TEST_DB);

process.env.DB_NAME = TEST_DB;
process.env.NODE_ENV = 'development';
// Khóa riêng cho mỗi lần chạy: test không cần biết khóa thật của máy.
process.env.SESSION_SECRET = `test-${randomBytes(32).toString('hex')}`;
// Container đặt TRUST_PROXY=1 (compose.yaml). Test gọi thẳng backend, không qua proxy; ca nào cần
// giá trị khác thì tự chạy server riêng.
process.env.TRUST_PROXY = '0';
// Backend có thể đang chạy với database thử (compose.trial.yaml); test dùng database riêng.
process.env.TRIAL_MEDIA_DIR = '';

module.exports = { TEST_DB, assertTestDbName, SESSION_SECRET: process.env.SESSION_SECRET };
