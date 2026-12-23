// Cấu hình khởi động: SESSION_SECRET (DECISIONS Q4), Secure khi deploy, mất DB.
const { SESSION_SECRET } = require('./helpers/env');
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { useTestServer } = require('./helpers/server');
const { spawnServer } = require('./helpers/process');
const { Client } = require('./helpers/client');
const { expectError, expectNoContent } = require('./helpers/expect');

// Không cần DB: trỏ vào cổng không có MySQL.
const NO_DB = { DB_HOST: '127.0.0.1', DB_PORT: '1' };

async function withServer(env, work) {
  const server = await spawnServer(env);
  try {
    await work(server, await server.settled());
  } finally {
    await server.stop();
  }
}

const refusesToStart = (env) =>
  withServer({ ...NO_DB, ...env }, async (server, state) => {
    assert.equal(state, 'exited', `phải dừng ngay khi khởi động:\n${server.output}`);
    assert.notEqual(server.exitCode, 0);
    assert.match(server.output, /SESSION_SECRET/, 'thông báo phải nêu tên biến');
    const value = env.SESSION_SECRET?.trim();
    if (value) assert.ok(!server.output.includes(value), 'không in giá trị khóa ra log');
  });

const starts = (env) =>
  withServer({ ...NO_DB, ...env }, async (server, state) => assert.equal(state, 'ready', server.output));

// Giá trị mẫu trong .env.example. Image loại .env.* nên phải ghi lại ở đây;
// khi chạy ngoài Docker thì đọc thêm từ file để phát hiện mẫu đã đổi.
function sampleSecrets() {
  const samples = new Set(['replace_with_random_session_secret']);
  for (const file of ['../.env.example', '../../.env.example']) {
    const full = path.resolve(__dirname, file);
    if (!fs.existsSync(full)) continue;
    const value = /^SESSION_SECRET=(.*)$/m.exec(fs.readFileSync(full, 'utf8'))?.[1].trim();
    if (value) samples.add(value);
  }
  return [...samples];
}

describe('SESSION_SECRET', () => {
  for (const NODE_ENV of ['development', 'production']) {
    it(`${NODE_ENV}: thiếu, rỗng hoặc toàn khoảng trắng thì không chạy`, async () => {
      for (const SESSION_SECRET of [undefined, '', '   ']) await refusesToStart({ NODE_ENV, SESSION_SECRET });
    });
  }

  it('production: từ chối giá trị dưới 32 ký tự, nhận 32 ký tự', async () => {
    await refusesToStart({ NODE_ENV: 'production', SESSION_SECRET: SESSION_SECRET.slice(-31) });
    await starts({ NODE_ENV: 'production', SESSION_SECRET: SESSION_SECRET.slice(-32) });
  });

  it('production: từ chối giá trị mẫu trong .env.example', async () => {
    for (const sample of sampleSecrets()) await refusesToStart({ NODE_ENV: 'production', SESSION_SECRET: sample });
  });

  it('development: chạy được với khóa hợp lệ', () => starts({ NODE_ENV: 'development' }));
});

describe('mất kết nối MySQL', () => {
  it('trả 503 DB_UNAVAILABLE, đăng xuất vẫn được', () =>
    withServer(NO_DB, async (server, state) => {
      assert.equal(state, 'ready', server.output);
      const client = new Client(server.baseUrl);
      const body = { full_name: 'Bạn Thử', username: 'mat_db', password: 'mat-khau-thu' };
      expectError(await client.post('/api/auth/login', body), 503, 'DB_UNAVAILABLE');
      expectError(await client.post('/api/auth/register', body), 503, 'DB_UNAVAILABLE');
      expectNoContent(await client.post('/api/auth/logout'));
    }));
});

describe('production', () => {
  useTestServer(); // dựng database english6_test cho tiến trình con dùng

  it('cookie phiên có Secure, xóa cookie cũng đúng thuộc tính', () =>
    withServer({ NODE_ENV: 'production' }, async (server, state) => {
      assert.equal(state, 'ready', server.output);
      const client = new Client(server.baseUrl);
      const res = await client.post('/api/auth/register', { full_name: 'Bạn Thử', username: 'san_xuat', password: 'mat-khau-thu' });
      assert.equal(res.status, 201, res.text);
      const { attributes } = res.sessionCookie;
      assert.equal(attributes.secure, true);
      assert.equal(attributes.httponly, true);
      assert.equal(String(attributes.samesite).toLowerCase(), 'lax');
      assert.equal(attributes.path, '/');
      const out = await client.post('/api/auth/logout');
      expectNoContent(out);
      assert.equal(client.session, null);
    }));
});
