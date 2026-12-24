// Đợt 2: chống dò mật khẩu của một tài khoản (B3).
// Ngưỡng đã chốt (B17): 10 lần sai liên tiếp thì chờ 5 phút. Hết hạn chặn được thử bằng cách chỉnh
// Date.now(), nên code phải tính hạn theo Date.now(), không dùng setTimeout.
const { describe, it, afterEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError } = require('./helpers/expect');
const { WRONG, newIp, createLoginTools, expectBlocked, untilBlocked } = require('./helpers/login');

const t = useTestServer();
const { send, login } = createLoginTools(t);
afterEach(() => mock.timers.reset());

const LIMIT = 10;
const WAIT_SECONDS = 300;

describe('dò mật khẩu một tài khoản', () => {
  it('sai nhiều lần thì bị chặn, kể cả khi sau đó nhập đúng; người ở IP khác vẫn vào được', async () => {
    const { student } = await t.newStudent();
    const other = await t.newStudent();
    const [attacker, owner] = [newIp(), newIp()];
    const { failures, seconds } = await untilBlocked(() => login(student.username, WRONG, { ip: attacker }));
    assert.equal(failures, LIMIT);
    assert.ok(seconds > WAIT_SECONDS - 30 && seconds <= WAIT_SECONDS, `chờ ${seconds} giây`);
    expectBlocked(await login(student.username, student.password, { ip: attacker }));
    expectData(await login(student.username, student.password, { ip: owner }));
    expectData(await login(other.student.username, other.student.password, { ip: attacker }));
    expectBlocked(await login(student.username, student.password, { ip: attacker }));
  });

  it('hết thời gian chờ thì đăng nhập lại được', async () => {
    const { student } = await t.newStudent();
    const ip = newIp();
    const start = Date.now();
    mock.timers.enable({ apis: ['Date'], now: start });
    const { seconds } = await untilBlocked(() => login(student.username, WRONG, { ip }));
    mock.timers.setTime(start + (seconds - 2) * 1000);
    expectBlocked(await login(student.username, student.password, { ip }));
    mock.timers.setTime(start + (seconds + 1) * 1000);
    expectData(await login(student.username, student.password, { ip }));
  });

  it('tên không tồn tại bị chặn giống hệt, để không lộ tên nào có thật', async () => {
    const { student } = await t.newStudent();
    const [one, two] = [newIp(), newIp()];
    const real = await untilBlocked(() => login(student.username, WRONG, { ip: one }));
    const fake = await untilBlocked(() => login('ten_khong_co', WRONG, { ip: two }));
    assert.equal(fake.failures, real.failures);
    const shape = ({ res }) => JSON.stringify(res.body).replace(/\d+/g, '#');
    assert.equal(shape(fake), shape(real));
    assert.deepEqual([...fake.res.headers.keys()].sort(), [...real.res.headers.keys()].sort());
  });

  it('đổi hoa thường hoặc thêm khoảng trắng vào tên không né được', async () => {
    const { student } = await t.newStudent();
    const ip = newIp();
    const spellings = [student.username, student.username.toUpperCase(), ` ${student.username} `];
    const { failures } = await untilBlocked((n) => login(spellings[n % 3], WRONG, { ip }));
    assert.equal(failures, LIMIT);
    for (const name of spellings) expectBlocked(await login(name, student.password, { ip }));
  });

  it('đăng nhập đúng thì đếm lại từ đầu', async () => {
    const { student } = await t.newStudent();
    const ip = newIp();
    for (let round = 0; round < 2; round += 1) {
      for (let n = 0; n < LIMIT - 1; n += 1) expectError(await login(student.username, WRONG, { ip }), 401, 'INVALID_CREDENTIALS');
      expectData(await login(student.username, student.password, { ip }));
    }
  });

  it('chỉ cộng các lần sai trong 15 phút', async () => {
    const { student } = await t.newStudent();
    const ip = newIp();
    const start = Date.now();
    mock.timers.enable({ apis: ['Date'], now: start });
    for (const minute of [0, 15.1]) {
      mock.timers.setTime(start + minute * 60_000);
      for (let n = 0; n < LIMIT - 1; n += 1) expectError(await login(student.username, WRONG, { ip }), 401, 'INVALID_CREDENTIALS');
    }
    expectError(await login(student.username, WRONG, { ip }), 401, 'INVALID_CREDENTIALS');
    expectBlocked(await login(student.username, WRONG, { ip }));
  });

  it('gửi hàng loạt cùng lúc không thử được quá ngưỡng', async () => {
    const { student } = await t.newStudent();
    const ip = newIp();
    const results = await Promise.all(Array.from({ length: 40 }, () => login(student.username, WRONG, { ip })));
    const tried = results.filter((res) => res.status === 401).length;
    assert.equal(tried, LIMIT, 'phải đếm trước khi băm mật khẩu');
    for (const res of results.filter((item) => item.status !== 401)) expectBlocked(res);
  });

  it('body sai dạng không tính là một lần đoán', async () => {
    const { student } = await t.newStudent();
    const ip = newIp();
    for (let n = 0; n < 30; n += 1) expectError(await send('POST', '/api/auth/login', { username: student.username }, { ip }), 400, 'VALIDATION_ERROR', ['password']);
    expectData(await login(student.username, student.password, { ip }));
  });
});
