// Lỗi tìm thấy khi kiểm thử bảo mật ngày 26/12/2026: phiên cũ còn dùng được, đăng ký hàng loạt,
// request ghi từ trang web khác, thiếu header bảo vệ.
const { describe, it, afterEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError, expectNoContent } = require('./helpers/expect');
const { newIp, createLoginTools, expectBlocked } = require('./helpers/login');
const { urls } = require('./helpers/extra');
const jwt = require('./helpers/jwt');

const t = useTestServer();
const { send } = createLoginTools(t);
afterEach(() => mock.timers.reset());

// Người khác chép được cookie từ máy của học sinh.
function thiefOf(client) {
  const thief = t.client();
  thief.session = client.session;
  return thief;
}

describe('phiên hết dùng được ngay', () => {
  it('đăng xuất: cookie chép ra từ trước cũng hết dùng, phiên ở máy khác vẫn còn', async () => {
    const client = await t.newStudent();
    const [thief, phone] = [thiefOf(client), await t.loginAgain(client)];
    expectData(await thief.get('/api/auth/me'));
    expectNoContent(await client.post('/api/auth/logout'));
    expectError(await thief.get('/api/auth/me'), 401, 'UNAUTHENTICATED');
    expectError(await thief.get('/api/progress'), 401, 'UNAUTHENTICATED');
    expectData(await phone.get('/api/auth/me'));
    expectData(await (await t.loginAgain(client)).get('/api/auth/me'));
  });

  it('đổi mật khẩu: máy khác và cookie cũ phải đăng nhập lại, máy đang đổi học tiếp được', async () => {
    const [client, bystander] = [await t.newStudent(), await t.newStudent()];
    const [thief, phone] = [thiefOf(client), await t.loginAgain(client)];
    const next = 'mat khau vua doi';
    const res = await client.put(urls.password, { current_password: client.student.password, new_password: next });
    expectNoContent(res);
    assert.ok(res.sessionCookie, 'máy đang đổi phải nhận cookie mới');
    for (const old of [thief, phone]) expectError(await old.get('/api/auth/me'), 401, 'UNAUTHENTICATED');
    assert.equal(expectData(await client.get('/api/auth/me')).student_id, client.student.student_id);
    expectData(await bystander.get('/api/auth/me'));
  });

  it('đổi mật khẩu không thành công thì mọi phiên giữ nguyên', async () => {
    const client = await t.newStudent();
    const phone = await t.loginAgain(client);
    const res = await client.put(urls.password, { current_password: 'sai-mat-khau', new_password: 'mat khau khac' });
    expectError(res, 400, 'WRONG_PASSWORD');
    assert.equal(res.sessionCookie, null);
    for (const each of [client, phone]) expectData(await each.get('/api/auth/me'));
  });

  it('cookie đúng chữ ký nhưng không gắn với mật khẩu, kể cả cookie của bản cũ, thì không nhận', async () => {
    const client = await t.newStudent();
    const { payload } = jwt.decode(client.session);
    const other = jwt.decode((await t.newStudent()).session).payload;
    for (const changed of [{ mark: undefined }, { jti: undefined }, { mark: '' }, { mark: other.mark }, { mark: [payload.mark] }]) {
      const old = t.client();
      old.session = jwt.sign({ ...payload, ...changed }, t.secret);
      expectError(await old.get('/api/auth/me'), 401, 'UNAUTHENTICATED');
    }
  });
});

describe('đăng ký hàng loạt', () => {
  const LIMIT = 100;
  const WAIT_SECONDS = 300;
  const register = (n, ip) => send('POST', '/api/auth/register', { full_name: 'Nguyễn Minh Anh', username: `hang_loat_${n}`, password: 'mat khau dai' }, { ip });

  it('một mạng tạo tối đa 100 tài khoản rồi phải chờ 5 phút, mạng khác không bị ảnh hưởng', async () => {
    const [ip, elsewhere] = [newIp(), newIp()];
    const start = Date.now();
    mock.timers.enable({ apis: ['Date'], now: start });
    // Dữ liệu sai thì chưa tạo gì nên không tính.
    expectError(await send('POST', '/api/auth/register', {}, { ip }), 400, 'VALIDATION_ERROR');
    const results = await Promise.all(Array.from({ length: LIMIT + 5 }, (_, n) => register(n, ip)));
    assert.equal(results.filter((res) => res.status === 201).length, LIMIT);
    for (const res of results.filter((item) => item.status !== 201)) {
      const seconds = expectBlocked(res);
      assert.ok(seconds > WAIT_SECONDS - 60 && seconds <= WAIT_SECONDS, `chờ ${seconds} giây`);
      assert.doesNotMatch(res.text, /mật khẩu/i, 'không được báo là nhập sai mật khẩu');
    }
    assert.equal((await register('mang_khac', elsewhere)).status, 201);
    // Vẫn đăng nhập được trong lúc chờ.
    expectData(await send('POST', '/api/auth/login', { username: 'hang_loat_0', password: 'mat khau dai' }, { ip }));
    mock.timers.setTime(start + (WAIT_SECONDS + 1) * 1000);
    assert.equal((await register('sau_khi_cho', ip)).status, 201);
  });
});

describe('request từ trang web khác', () => {
  const from = (site) => ({ headers: { 'sec-fetch-site': site } });

  it('trang khác không đăng xuất được học sinh, cũng không gọi được API ghi nào', async () => {
    const client = await t.newStudent();
    for (const res of [
      await client.post('/api/auth/logout', undefined, from('cross-site')),
      await client.request('POST', '/api/auth/logout', { raw: 'a=1', type: 'application/x-www-form-urlencoded', ...from('cross-site') }),
      await client.put(urls.password, { current_password: client.student.password, new_password: 'mat khau khac' }, from('cross-site')),
      await client.post('/api/auth/login', { username: client.student.username, password: client.student.password }, from('cross-site')),
    ]) {
      expectError(res, 403, 'CROSS_SITE_REQUEST');
      assert.deepEqual(res.setCookies, []);
    }
    expectData(await client.get('/api/auth/me'));
  });

  it('giao diện của mình, mở liên kết từ trang khác, và app Android vẫn chạy', async () => {
    const client = await t.newStudent();
    expectData(await client.get('/api/auth/me', from('cross-site')));
    for (const site of ['same-origin', 'same-site', 'none']) {
      const other = await t.loginAgain(client);
      expectNoContent(await other.post('/api/auth/logout', undefined, from(site)));
    }
    expectNoContent(await client.post('/api/auth/logout')); // app Android không gửi header này
  });
});

it('mọi response, kể cả lỗi, đều có header bảo vệ', async () => {
  const client = await t.newStudent();
  for (const res of [
    await client.get('/api/auth/me'),
    await t.client().get('/api/auth/me'),
    await t.client().get('/khong-co'),
    await t.client().request('POST', '/api/auth/login', { raw: '{"hong' }),
    await client.post('/api/auth/logout', undefined, { headers: { 'sec-fetch-site': 'cross-site' } }),
  ]) {
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff', `${res.method} ${res.path}`);
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('referrer-policy'), 'same-origin');
  }
});
