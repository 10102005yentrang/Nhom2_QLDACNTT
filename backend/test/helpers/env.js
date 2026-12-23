// Ép biến môi trường cho test. Phải được require TRƯỚC mọi file trong src:
// dotenv không ghi đè biến đã có, nên giá trị đặt ở đây luôn thắng.
const { randomBytes } = require('node:crypto');

const TEST_DB = 'english6_test';

process.env.DB_NAME = TEST_DB;
process.env.NODE_ENV = 'development';
// Khóa riêng cho mỗi lần chạy: test không cần biết khóa thật của máy.
process.env.SESSION_SECRET = `test-${randomBytes(32).toString('hex')}`;

module.exports = { TEST_DB, SESSION_SECRET: process.env.SESSION_SECRET };
