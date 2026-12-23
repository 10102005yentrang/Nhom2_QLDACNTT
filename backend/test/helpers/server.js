// Mở app thật trong tiến trình test, ở cổng ngẫu nhiên, trên database riêng của file test.
// Dùng ở đầu file test: const t = useTestServer();
const { SESSION_SECRET } = require('./env'); // phải đứng trước mọi require vào src
const { before, after } = require('node:test');
const { inspect } = require('node:util');
const database = require('./database');
const { Client, journal } = require('./client');
const { createFactory } = require('./factory');

// Ghi lại log của app để kiểm tra không lộ mật khẩu, cookie. TEST_LOGS=1 để vẫn in ra.
function captureConsole() {
  const lines = [];
  const original = {};
  for (const level of ['log', 'info', 'warn', 'error', 'debug']) {
    original[level] = console[level];
    console[level] = (...args) => {
      lines.push(args.map((arg) => (typeof arg === 'string' ? arg : inspect(arg, { depth: 6 }))).join(' '));
      if (process.env.TEST_LOGS === '1') original[level](...args);
    };
  }
  return { lines, restore: () => Object.assign(console, original) };
}

function useTestServer() {
  const context = { db: database, make: createFactory(database), journal, secret: SESSION_SECRET, logs: [] };
  let server = null;
  let output = null;
  let userSeq = 0;

  before(async () => {
    await database.open();
    await database.loadSchema();
    output = captureConsole();
    context.logs = output.lines;
    const app = require('../../src/app');
    server = await new Promise((resolve, reject) => {
      const listening = app.listen(0, '127.0.0.1', (err) => (err ? reject(err) : resolve(listening)));
    });
    context.baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    if (output) output.restore();
    // Chỉ chạy khi có kết nối treo làm tiến trình không tự thoát được.
    setTimeout(() => process.exit(1), 30_000).unref();
    if (server) {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      await require('../../src/config/db').pool.end();
    }
    await database.close();
  });

  // Trình duyệt mới, chưa đăng nhập.
  context.client = () => new Client(context.baseUrl);

  // Học sinh mới đăng ký qua API; client trả về đã đăng nhập.
  context.newStudent = async (overrides = {}) => {
    userSeq += 1;
    const account = {
      full_name: `Học Sinh Thử ${userSeq}`,
      username: `hs_${userSeq}_${Date.now().toString(36)}`,
      password: `mat khau thu ${userSeq}`,
      ...overrides,
    };
    const client = context.client();
    const res = await client.post('/api/auth/register', account);
    if (res.status !== 201) throw new Error(`Không tạo được học sinh thử: ${res.status} ${res.text}`);
    client.student = { ...account, ...res.body.data };
    return client;
  };

  // Đăng nhập lại từ trình duyệt khác bằng đúng tài khoản đó.
  context.loginAgain = async ({ student }) => {
    const client = context.client();
    const res = await client.post('/api/auth/login', { username: student.username, password: student.password });
    if (res.status !== 200) throw new Error(`Không đăng nhập lại được: ${res.status} ${res.text}`);
    client.student = student;
    return client;
  };

  return context;
}

module.exports = { useTestServer };
