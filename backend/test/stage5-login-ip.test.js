// Đợt 2: chống dò mật khẩu theo IP, IP thật sau proxy, và ở API đổi mật khẩu (B3, B11).
const { describe, it, afterEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectNoContent } = require('./helpers/expect');
const { spawnServer } = require('./helpers/process');
const { urls } = require('./helpers/extra');
const { WRONG, newIp, createLoginTools, expectBlocked, untilBlocked } = require('./helpers/login');

const t = useTestServer();
const { send, login } = createLoginTools(t);
afterEach(() => mock.timers.reset());

const IP_LIMIT = 100;
const IP_WAIT_SECONDS = 900;
// Sai count lần, mỗi lần một tên khác nhau, gửi từng đợt 20 request.
async function guessNames(ip, prefix, count) {
  const results = [];
  for (let from = 0; from < count; from += 20) {
    const size = Math.min(20, count - from);
    results.push(...await Promise.all(Array.from({ length: size }, (_, n) => login(`${prefix}_${from + n}`, WRONG, { ip }))));
  }
  return results;
}

describe('dò nhiều tài khoản từ một IP', () => {
  it('cả lớp dùng chung mạng gõ sai vài lần thì chưa sao; dò hàng loạt thì chặn cả IP', async () => {
    const client = await t.newStudent();
    const { student } = client;
    const [ip, elsewhere] = [newIp(), newIp()];
    const results = await guessNames(ip, 'do_ten', IP_LIMIT + 10);
    assert.equal(results.filter((res) => res.status === 401).length, IP_LIMIT);
    for (const res of results.filter((item) => item.status !== 401)) {
      const seconds = expectBlocked(res);
      assert.ok(seconds > IP_WAIT_SECONDS - 60 && seconds <= IP_WAIT_SECONDS, `chờ ${seconds} giây`);
    }
    expectBlocked(await login(student.username, student.password, { ip }));
    expectData(await login(student.username, student.password, { ip: elsewhere }));
    // Chỉ chặn đăng nhập: em đã vào rồi thì vẫn học tiếp được.
    expectData(await send('GET', '/api/auth/me', undefined, { ip, session: client.session }));
  });
});

describe('cửa sổ 15 phút theo IP', () => {
  it('lần sai đã quá 15 phút thì không cộng dồn', async () => {
    const ip = newIp();
    const start = Date.now();
    mock.timers.enable({ apis: ['Date'], now: start });
    const statuses = async (prefix, count) => new Set((await guessNames(ip, prefix, count)).map((res) => res.status));
    assert.deepEqual(await statuses('cu', IP_LIMIT - 1), new Set([401]));
    mock.timers.setTime(start + (IP_WAIT_SECONDS + 1) * 1000);
    assert.deepEqual(await statuses('moi', 20), new Set([401]));
  });
});

describe('IP thật sau proxy', () => {
  it('mặc định không tin X-Forwarded-For', async () => {
    const { student } = await t.newStudent();
    const ip = newIp();
    const forged = (n) => ({ ip, headers: { 'x-forwarded-for': `203.0.113.${n + 1}`, 'x-real-ip': `203.0.113.${n + 1}`, forwarded: `for=203.0.113.${n + 1}` } });
    const { failures } = await untilBlocked((n) => login(student.username, WRONG, forged(n)));
    assert.equal(failures, 10);
    expectBlocked(await login(student.username, student.password, forged(200)));
  });

  it('TRUST_PROXY=1: lấy IP do proxy ghi (cuối danh sách), không lấy phần client tự ghi', async () => {
    const { student } = await t.newStudent();
    const server = await spawnServer({ TRUST_PROXY: '1' });
    try {
      assert.equal(await server.settled(), 'ready', server.output);
      const via = (real, forged) => ({ baseUrl: server.baseUrl, headers: { 'x-forwarded-for': `${forged}, ${real}` } });
      await untilBlocked((n) => login(student.username, WRONG, via('203.0.113.9', `198.51.100.${n + 1}`)));
      expectBlocked(await login(student.username, student.password, via('203.0.113.9', '198.51.100.200')));
      expectData(await login(student.username, student.password, via('203.0.113.10', '203.0.113.9')));
    } finally {
      await server.stop();
    }
  });
});

describe('API 20: đoán mật khẩu hiện tại', () => {
  it('sai nhiều lần thì 429 theo tài khoản và IP, không đổi mật khẩu, không mất phiên', async () => {
    const [client, other] = [await t.newStudent(), await t.newStudent()];
    const [ip, elsewhere] = [newIp(), newIp()];
    const change = (who, current_password, from) =>
      send('PUT', urls.password, { current_password, new_password: 'mat khau moi' }, { ip: from, session: who.session });
    const { failures } = await untilBlocked(() => change(client, WRONG, ip), 400, 'WRONG_PASSWORD');
    assert.equal(failures, 10);
    expectBlocked(await change(client, client.student.password, ip));
    expectData(await send('GET', '/api/auth/me', undefined, { ip, session: client.session }));
    expectNoContent(await change(other, other.student.password, ip));
    expectNoContent(await change(client, client.student.password, elsewhere));
  });
});
