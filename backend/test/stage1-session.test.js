// API 2, 3, 4: đăng nhập, đăng xuất, học sinh hiện tại, và cookie phiên.
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError, expectNoContent } = require('./helpers/expect');
const { COOKIE_NAME } = require('./helpers/client');
const jwt = require('./helpers/jwt');

const t = useTestServer();
const WEEK = 7 * 24 * 60 * 60;

const login = (username, password) => t.client().post('/api/auth/login', { username, password });
const studentRow = (id) => t.db.one('SELECT * FROM student WHERE student_id = ?', [id]);
const publicProfile = ({ student_id, username, full_name }) => ({ student_id, username, full_name });

// Gọi /me với đúng một cookie phiên cho trước.
function me(token) {
  const client = t.client();
  client.session = token;
  return client.get('/api/auth/me');
}

describe('đăng nhập', () => {
  it('trả 200 cùng dạng với đăng ký, kèm cookie dùng được', async () => {
    const { student } = await t.newStudent();
    const client = t.client();
    const res = await client.post('/api/auth/login', { username: student.username, password: student.password });
    assert.deepEqual(expectData(res), publicProfile(student));
    assert.ok(res.sessionCookie);
    assert.deepEqual(expectData(await client.get('/api/auth/me')), publicProfile(student));
  });

  it('nhận username viết hoa và có khoảng trắng hai đầu', async () => {
    const { student } = await t.newStudent({ username: 'viet_hoa' });
    for (const username of ['VIET_HOA', '  Viet_Hoa  ']) {
      assert.equal(expectData(await login(username, student.password)).username, 'viet_hoa');
    }
  });

  it('sai mật khẩu, tên lạ và tên sai dạng trả lỗi giống hệt nhau', async () => {
    const { student } = await t.newStudent({ username: 'ten_co_that' });
    const wrongPassword = await login(student.username, 'sai-mat-khau');
    const others = [
      await login('ten_khong_co', 'sai-mat-khau'),
      await login('ten_khong_co', student.password),
      await login('ab', 'sai-mat-khau'),
      await login('', 'sai-mat-khau'), // chuỗi rỗng vẫn là 401 (Q30)
      await login(student.username, ''),
      await login('', ''),
      await login('tên có dấu', 'sai-mat-khau'),
      await login('x'.repeat(500), 'sai-mat-khau'),
      await login("' OR 1=1 -- ", 'sai-mat-khau'),
      await login(student.username, `${student.password} `),
      await login(student.username, student.password.toUpperCase()),
      await login(student.username, 'x'.repeat(5000)),
    ];
    expectError(wrongPassword, 401, 'INVALID_CREDENTIALS');
    for (const res of [wrongPassword, ...others]) {
      assert.equal(res.status, wrongPassword.status);
      assert.equal(res.text, wrongPassword.text);
      assert.deepEqual(res.setCookies, [], 'đăng nhập sai không cấp phiên');
      assert.deepEqual([...res.headers.keys()].sort(), [...wrongPassword.headers.keys()].sort());
    }
  });

  it('username có dấu không vào được tài khoản không dấu', async () => {
    const { student } = await t.newStudent({ username: 'bao' });
    for (const username of ['bảo', 'bão', 'bảo'.normalize('NFD'), 'ｂao']) {
      expectError(await login(username, student.password), 401, 'INVALID_CREDENTIALS');
    }
  });

  it('thiếu trường hoặc không phải chuỗi trả VALIDATION_ERROR kèm fields', async () => {
    const { student } = await t.newStudent();
    const good = { username: student.username, password: student.password };
    const post = (json) => t.client().post('/api/auth/login', json);
    expectError(await post({}), 400, 'VALIDATION_ERROR', ['username', 'password']);
    for (const field of ['username', 'password']) {
      for (const value of [undefined, null, 123456, true, [good[field]], { [field]: 1 }, { username: good[field] }]) {
        const res = await post({ ...good, [field]: value });
        expectError(res, 400, 'VALIDATION_ERROR', [field]);
        assert.deepEqual(res.setCookies, []);
      }
    }
    assert.equal((await studentRow(student.student_id)).failed_login_count, 0, 'body sai dạng không phải lần đoán mật khẩu');
  });

  it('không có body hoặc JSON hỏng trả 400', async () => {
    const empty = await t.client().request('POST', '/api/auth/login');
    assert.equal(empty.status, 400, empty.text);
    // Mật khẩu nằm trong JSON hỏng: ca kiểm tra log ở cuối file dùng lại chuỗi này.
    const broken = await t.client().request('POST', '/api/auth/login', { raw: '{"username":"abc","password":"LOGCHECK-broken-json' });
    const error = expectError(broken, 400, 'INVALID_JSON');
    assert.doesNotMatch(error.message, /LOGCHECK/);
  });

  it('nhận mật khẩu có dấu dù bàn phím gửi dạng NFC hay NFD', async () => {
    const password = 'mật khẩu của Ánh';
    const [nfc, nfd] = [password.normalize('NFC'), password.normalize('NFD')];
    assert.notEqual(nfc, nfd);
    const first = await t.newStudent({ password: nfc });
    expectData(await login(first.student.username, nfd));
    const second = await t.newStudent({ password: nfd });
    expectData(await login(second.student.username, nfc));
    expectError(await login(first.student.username, 'mat khau cua Anh'), 401, 'INVALID_CREDENTIALS');
  });

  it('đếm số lần sai, đăng nhập đúng đưa về 0 và ghi last_login_at', async () => {
    const { student } = await t.newStudent();
    const bystander = await t.newStudent();
    const id = student.student_id;
    for (let n = 1; n <= 3; n += 1) {
      await login(student.username, 'sai-mat-khau');
      assert.equal((await studentRow(id)).failed_login_count, n);
    }
    assert.equal((await studentRow(bystander.student.student_id)).failed_login_count, 0);
    await t.db.query('UPDATE student SET last_login_at = NULL WHERE student_id = ?', [id]);

    expectData(await login(student.username, student.password));
    const row = await studentRow(id);
    assert.equal(row.failed_login_count, 0);
    assert.ok(Math.abs(row.last_login_at.getTime() - Date.now()) < 60_000, `last_login_at phải là giờ UTC hiện tại: ${row.last_login_at}`);
  });

  it('các lần sai đồng thời đều được đếm, và chưa khóa tài khoản', async () => {
    const { student } = await t.newStudent();
    await Promise.all(Array.from({ length: 8 }, () => login(student.username, 'sai-mat-khau')));
    assert.equal((await studentRow(student.student_id)).failed_login_count, 8);
    expectData(await login(student.username, student.password));
  });
});

describe('thuộc tính cookie phiên', () => {
  it('đăng ký và đăng nhập đặt cookie đúng contract', async () => {
    const body = { full_name: 'Bạn Cookie', username: 'ban_cookie', password: 'mat-khau-cookie' };
    const registered = await t.client().post('/api/auth/register', body);
    const loggedIn = await login(body.username, body.password);
    for (const res of [registered, loggedIn]) {
      assert.equal(res.setCookies.length, 1, 'chỉ đặt một cookie');
      const { name, value, attributes } = res.sessionCookie;
      assert.equal(name, COOKIE_NAME);
      assert.ok(value.length > 20);
      assert.equal(attributes.httponly, true);
      assert.equal(String(attributes.samesite).toLowerCase(), 'lax');
      assert.equal(attributes.path, '/');
      assert.equal(attributes.secure, undefined, 'development chạy HTTP nên không Secure');
      assert.equal(attributes.domain, undefined);
      if (attributes['max-age'] !== undefined) assert.equal(Number(attributes['max-age']), WEEK);
      const expires = Date.parse(attributes.expires);
      assert.ok(attributes['max-age'] !== undefined || !Number.isNaN(expires), 'cookie phải có hạn');
      if (!Number.isNaN(expires)) assert.ok(Math.abs(expires - Date.now() - WEEK * 1000) < 60_000);
    }
  });

  it('nội dung cookie có hạn 7 ngày và không chứa mật khẩu hay giá trị băm', async () => {
    const client = await t.newStudent({ password: 'mat-khau-trong-cookie' });
    const { payload } = jwt.decode(client.session);
    assert.ok(Math.abs(payload.exp - Date.now() / 1000 - WEEK) < 60, `exp = ${payload.exp}`);
    const text = JSON.stringify(payload);
    const { password_hash: hash } = await studentRow(client.student.student_id);
    assert.ok(!text.includes('mat-khau-trong-cookie') && !text.includes(hash));
    assert.doesNotMatch(text, /password|hash/i);
  });

  it('GET /me không gia hạn phiên', async () => {
    const client = await t.newStudent();
    assert.deepEqual((await client.get('/api/auth/me')).setCookies, []);
  });
});

describe('đăng xuất', () => {
  it('trả 204, xóa cookie, sau đó không đọc được dữ liệu', async () => {
    const client = await t.newStudent();
    expectData(await client.get('/api/auth/me'));
    const res = await client.post('/api/auth/logout');
    expectNoContent(res);
    assert.ok(res.sessionCookie, 'phải gửi lệnh xóa cookie');
    assert.equal(res.sessionCookie.attributes.path, '/', 'khác Path thì trình duyệt không xóa');
    assert.equal(client.session, null, 'cookie phải hết hạn');
    expectError(await client.get('/api/auth/me'), 401, 'UNAUTHENTICATED');
  });

  it('chưa đăng nhập, gọi hai lần hoặc cookie hỏng vẫn trả 204', async () => {
    const client = await t.newStudent();
    expectNoContent(await client.post('/api/auth/logout'));
    expectNoContent(await client.post('/api/auth/logout'));
    expectNoContent(await t.client().post('/api/auth/logout'));
    const broken = t.client();
    broken.session = 'khong.phai.token';
    expectNoContent(await broken.post('/api/auth/logout'));
  });

  it('không ảnh hưởng học sinh khác, đăng nhập lại được', async () => {
    const [a, b] = [await t.newStudent(), await t.newStudent()];
    await a.post('/api/auth/logout');
    assert.equal(expectData(await b.get('/api/auth/me')).student_id, b.student.student_id);
    const again = await t.loginAgain(a);
    assert.equal(expectData(await again.get('/api/auth/me')).student_id, a.student.student_id);
  });
});

describe('GET /api/auth/me', () => {
  it('mỗi học sinh chỉ thấy tài khoản của mình', async () => {
    const [a, b] = [await t.newStudent({ full_name: 'Bạn A' }), await t.newStudent({ full_name: 'Bạn B' })];
    assert.deepEqual(expectData(await a.get('/api/auth/me')), publicProfile(a.student));
    assert.deepEqual(expectData(await b.get('/api/auth/me')), publicProfile(b.student));
    // student_id gửi lên không có tác dụng (contract mục 1).
    assert.equal(expectData(await a.get(`/api/auth/me?student_id=${b.student.student_id}`)).student_id, a.student.student_id);
  });

  it('đăng nhập tài khoản khác trên cùng trình duyệt thì chuyển sang tài khoản đó', async () => {
    const [a, b] = [await t.newStudent(), await t.newStudent()];
    expectData(await a.post('/api/auth/login', { username: b.student.username, password: b.student.password }));
    assert.equal(expectData(await a.get('/api/auth/me')).student_id, b.student.student_id);
  });

  it('vẫn nhận phiên khi trình duyệt gửi kèm cookie khác', async () => {
    const client = await t.newStudent();
    client.cookies = new Map([['theme', 'toi%'], [COOKIE_NAME, client.session], ['x', '1']]);
    expectData(await client.get('/api/auth/me'));
  });

  it('không có cookie trả 401', async () => {
    const res = await t.client().get('/api/auth/me');
    expectError(res, 401, 'UNAUTHENTICATED');
  });

  it('cookie không phải token trả 401, không gây lỗi server', async () => {
    for (const value of [
      '', 'abc', 'a.b.c', '..', '...', '%', '%E0%A4%A', 'null', 'undefined', '1', '"abc"',
      'j%3A%7B%22student_id%22%3A1%7D', 's%3Aabc.def', 'x'.repeat(6000),
      `${jwt.encode('[]')}.${jwt.encode('[]')}.x`, `${jwt.encode({ alg: 'HS256' })}.khongphaijson.x`,
    ]) {
      expectError(await me(value), 401, 'UNAUTHENTICATED');
    }
  });
});

describe('cookie giả mạo và hết hạn', () => {
  let client;
  let token;
  let decoded;
  before(async () => {
    client = await t.newStudent();
    token = client.session;
    decoded = jwt.decode(token);
  });

  // Ca đối chứng: nếu trượt thì các ca bên dưới không còn chứng minh được gì.
  it('đối chứng: ký lại đúng nội dung bằng đúng khóa thì vào được', async () => {
    assert.equal(decoded.header.alg, 'HS256');
    expectData(await me(jwt.sign(decoded.payload, t.secret)));
  });

  it('sửa nội dung, chữ ký hoặc phần đầu', async () => {
    const other = await t.newStudent();
    const theirs = jwt.decode(other.session);
    const [head, payload, signature] = decoded.parts;
    const flip = (text) => (text[0] === 'A' ? 'B' : 'A') + text.slice(1);
    for (const forged of [
      `${head}.${theirs.parts[1]}.${signature}`,
      `${head}.${jwt.encode({ ...decoded.payload, exp: decoded.payload.exp + 1000 })}.${signature}`,
      `${head}.${payload}.${flip(signature)}`,
      `${head}.${payload}.${signature.slice(0, -4)}`,
      `${head}.${payload}.`,
      `${head}.${payload}`,
      `${jwt.encode({ alg: 'HS512', typ: 'JWT' })}.${payload}.${signature}`,
    ]) {
      expectError(await me(forged), 401, 'UNAUTHENTICATED');
    }
    expectData(await me(token));
  });

  it('ký bằng khóa khác', async () => {
    for (const secret of ['khoa-khac', '', 'secret', 'changeme', `${t.secret}x`, t.secret.slice(0, -1)]) {
      expectError(await me(jwt.sign(decoded.payload, secret)), 401, 'UNAUTHENTICATED');
    }
  });

  it('alg none', async () => {
    for (const alg of ['none', 'None', 'NONE', 'nOnE']) {
      expectError(await me(jwt.unsigned(decoded.payload, alg)), 401, 'UNAUTHENTICATED');
      expectError(await me(jwt.unsigned(decoded.payload, alg) + decoded.parts[2]), 401, 'UNAUTHENTICATED');
      expectError(await me(jwt.sign(decoded.payload, t.secret, { alg, typ: 'JWT' })), 401, 'UNAUTHENTICATED');
    }
  });

  it('hết hạn', async () => {
    const now = Math.floor(Date.now() / 1000);
    for (const exp of [now - 1, now - WEEK, 0]) {
      const expired = jwt.sign({ ...decoded.payload, iat: exp - WEEK, exp }, t.secret);
      expectError(await me(expired), 401, 'UNAUTHENTICATED');
    }
  });

  it('chữ ký đúng nhưng nội dung không phải phiên hợp lệ', async () => {
    const { iat, exp } = decoded.payload;
    const claims = Object.keys(decoded.payload).filter((key) => !['iat', 'exp'].includes(key));
    const payloads = [{ iat, exp }];
    for (const value of ['abc', -1, 0, null, { a: 1 }, [], '1 OR 1=1', 999999999]) {
      payloads.push({ iat, exp, ...Object.fromEntries(claims.map((key) => [key, value])) });
    }
    for (const payload of payloads) expectError(await me(jwt.sign(payload, t.secret)), 401, 'UNAUTHENTICATED');
  });

  it('tài khoản đã bị xóa, kể cả khi username được đăng ký lại', async () => {
    const gone = await t.newStudent();
    expectData(await gone.get('/api/auth/me'));
    await t.db.query('DELETE FROM student WHERE student_id = ?', [gone.student.student_id]);
    expectError(await gone.get('/api/auth/me'), 401, 'UNAUTHENTICATED');
    await t.newStudent({ username: gone.student.username });
    expectError(await gone.get('/api/auth/me'), 401, 'UNAUTHENTICATED');
  });
});

describe('lỗi chung', () => {
  it('đường dẫn không tồn tại trả 404 NOT_FOUND', async () => {
    const client = await t.newStudent();
    expectError(await client.get('/api/khong-co'), 404, 'NOT_FOUND');
    expectError(await client.get('/api/auth/login'), 404, 'NOT_FOUND');
  });

  it('lỗi SQL trả 500 INTERNAL_ERROR, không lộ chi tiết', async () => {
    const client = await t.newStudent();
    const logStart = t.logs.length;
    await t.db.query('RENAME TABLE student TO student_tam');
    try {
      for (const res of [
        await login('ten_nao_do', 'LOGCHECK-500-login'),
        await t.client().post('/api/auth/register', { full_name: 'Lỗi', username: 'loi_500', password: 'LOGCHECK-500-register' }),
        await client.get('/api/auth/me'),
      ]) {
        expectError(res, 500, 'INTERNAL_ERROR');
        assert.doesNotMatch(res.text, /student|SELECT|INSERT|ER_|sql|\/app\/|english6/i);
      }
    } finally {
      await t.db.query('RENAME TABLE student_tam TO student');
    }
    // DECISIONS Q33: log đủ để tìm lỗi nhưng không có câu SQL đã ghép tham số.
    const logs = t.logs.slice(logStart).join('\n');
    assert.match(logs, /ER_NO_SUCH_TABLE/, 'log phải có mã lỗi để tìm nguyên nhân');
    assert.doesNotMatch(logs, /scrypt|INSERT INTO|SELECT |ten_nao_do|loi_500|LOGCHECK/);
  });

  it('GET /api/health vẫn gọi được khi chưa đăng nhập', async () => {
    assert.equal((await t.client().get('/api/health')).status, 200);
  });
});

// Đứng cuối file: xét mọi response và log của các ca ở trên.
describe('không lộ dữ liệu', () => {
  it('không response nào chứa password_hash hay giá trị băm', async () => {
    const hashes = (await t.db.query('SELECT password_hash FROM student')).map((row) => row.password_hash);
    for (const res of t.journal) {
      const everything = res.text + JSON.stringify([...res.headers]);
      assert.doesNotMatch(everything, /password_hash|failed_login_count|scrypt/i);
      for (const hash of hashes) assert.ok(!everything.includes(hash), `${res.method} ${res.path}`);
    }
  });

  it('log của server không chứa mật khẩu hay cookie', () => {
    const logs = t.logs.join('\n');
    assert.ok(!logs.includes('LOGCHECK'), 'mật khẩu xuất hiện trong log');
    const tokens = t.journal.map((res) => res.sessionCookie?.value).filter(Boolean);
    assert.ok(tokens.length > 0);
    for (const value of tokens) assert.ok(!logs.includes(value), 'cookie phiên xuất hiện trong log');
  });

  it('mọi response /api đều có Cache-Control: no-store', () => {
    for (const res of t.journal) {
      assert.match(res.headers.get('cache-control') ?? '', /no-store/, `${res.method} ${res.path} -> ${res.status}`);
    }
  });
});
