// API 1: POST /api/auth/register (contract mục 1 và 3).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError } = require('./helpers/expect');

const t = useTestServer();
const URL = '/api/auth/register';
const LIMIT = 100 * 1024;

let seq = 0;
const valid = (overrides = {}) => ({
  full_name: 'Học Sinh Thử',
  username: `dk_${(seq += 1)}`,
  password: 'mat-khau-thu',
  ...overrides,
});
const register = (json) => t.client().post(URL, json);
const findStudent = (username) => t.db.one('SELECT * FROM student WHERE username = ?', [username]);

describe('đăng ký hợp lệ', () => {
  it('trả 201, đúng ba trường, và đăng nhập luôn', async () => {
    const client = t.client();
    const body = valid({ username: 'hocsinh01' });
    const res = await client.post(URL, body);
    const data = expectData(res, 201);
    assert.ok(Number.isInteger(data.student_id) && data.student_id > 0);
    assert.deepEqual(data, { student_id: data.student_id, username: 'hocsinh01', full_name: 'Học Sinh Thử' });
    assert.ok(res.sessionCookie, 'phải kèm cookie phiên');
    assert.deepEqual(expectData(await client.get('/api/auth/me')), data);
  });

  it('bỏ khoảng trắng hai đầu, đổi username thành chữ thường, giữ dấu trong họ tên', async () => {
    const data = expectData(await register(valid({ username: ' \t HocSinh.Dau_1 \n', full_name: '  Nguyễn Thị Ánh  ' })), 201);
    assert.equal(data.username, 'hocsinh.dau_1');
    assert.equal(data.full_name, 'Nguyễn Thị Ánh');
    const row = await findStudent('hocsinh.dau_1');
    assert.equal(row.username, 'hocsinh.dau_1');
    assert.equal(row.full_name, 'Nguyễn Thị Ánh');
  });

  it('giữ nguyên khoảng trắng trong mật khẩu', async () => {
    const body = valid({ password: '  mat khau  ' });
    expectData(await register(body), 201);
    const login = (password) => t.client().post('/api/auth/login', { username: body.username, password });
    expectError(await login('mat khau'), 401, 'INVALID_CREDENTIALS');
    expectData(await login('  mat khau  '), 200);
  });

  for (const [name, overrides] of [
    ['username 3 ký tự', { username: 'a_1' }],
    ['username 32 ký tự', { username: 'b'.repeat(32) }],
    ['username 32 ký tự sau khi trim', { username: `  ${'c'.repeat(32)}  ` }],
    ['username chỉ có dấu chấm và gạch dưới', { username: '._.' }],
    ['full_name 1 ký tự', { full_name: 'Ý' }],
    ['full_name 150 ký tự có dấu', { full_name: 'ế'.repeat(150) }],
    ['full_name 150 ký tự sau khi trim', { full_name: `  ${'a'.repeat(150)}  ` }],
    ['full_name 150 emoji (đếm theo ký tự Unicode)', { full_name: '😀'.repeat(150) }],
    ['full_name có emoji ghép bằng ký tự nối', { full_name: '👩\u200d🎓 An' }],
    ['full_name có dấu nháy', { full_name: "An 'Bé' O\"Neil" }],
    ['password 6 ký tự', { password: '123456' }],
    ['password 128 ký tự', { password: 'x'.repeat(128) }],
    ['password toàn khoảng trắng', { password: '      ' }],
    ['password có dấu', { password: 'mật khẩu có dấu' }],
  ]) {
    it(`nhận ${name}`, async () => {
      const body = valid(overrides);
      const data = expectData(await register(body), 201);
      assert.equal(data.full_name, body.full_name.trim());
      expectData(await t.client().post('/api/auth/login', { username: data.username, password: body.password }));
    });
  }

  it('bỏ qua trường thừa trong body', async () => {
    const body = valid({ student_id: 999999, failed_login_count: 7, password_hash: 'x', last_login_at: '2020-01-01' });
    const data = expectData(await register(body), 201);
    assert.notEqual(data.student_id, 999999);
    const row = await findStudent(body.username);
    assert.equal(row.student_id, data.student_id);
    assert.equal(row.failed_login_count, 0);
    assert.equal(row.last_login_at, null, 'đăng ký không ghi last_login_at (Q29)');
    assert.notEqual(row.password_hash, 'x');
  });
});

describe('đăng ký sai dữ liệu', () => {
  async function rejects(body, fields) {
    const before = await t.db.count('student');
    const res = await register(body);
    expectError(res, 400, 'VALIDATION_ERROR', fields);
    assert.equal(res.sessionCookie, null, 'không được cấp phiên');
    assert.equal(await t.db.count('student'), before, 'không được tạo tài khoản');
  }

  for (const [name, field, value] of [
    ['username 2 ký tự', 'username', 'ab'],
    ['username 2 ký tự sau khi trim', 'username', '  ab  '],
    ['username 33 ký tự', 'username', 'a'.repeat(33)],
    ['username rỗng', 'username', ''],
    ['username toàn khoảng trắng', 'username', '     '],
    ['username có dấu', 'username', 'hậu01'],
    ['username có dấu dạng NFD', 'username', 'hậu01'.normalize('NFD')],
    ['username có chữ đ', 'username', 'đat01'],
    ['username có khoảng trắng giữa', 'username', 'hoc sinh'],
    ['username có xuống dòng giữa', 'username', 'hoc\nsinh'],
    ['username có gạch ngang', 'username', 'hoc-sinh'],
    ['username có @', 'username', 'hs@lop6'],
    ['username chữ toàn chiều rộng', 'username', 'ａｂｃｄ'],
    ['username có emoji', 'username', 'abc😀'],
    ['username có ký tự NUL', 'username', 'abc\u0000d'],
    ['full_name rỗng', 'full_name', ''],
    ['full_name toàn khoảng trắng', 'full_name', '   '],
    ['full_name 151 ký tự', 'full_name', 'a'.repeat(151)],
    ['full_name 151 emoji', 'full_name', '😀'.repeat(151)],
    ['full_name có ký tự NUL', 'full_name', 'An\u0000Bình'],
    ['full_name có xuống dòng giữa', 'full_name', 'An\nBình'],
    ['full_name có tab giữa', 'full_name', 'An\tBình'],
    ['full_name có ký tự điều khiển DEL', 'full_name', 'An\u007fBình'],
    ['full_name có ký tự điều khiển C1', 'full_name', 'An\u0085Bình'],
    ['full_name có surrogate đầu lẻ', 'full_name', 'An\ud83d'],
    ['full_name có surrogate cuối lẻ', 'full_name', '\ude00An'],
    ['full_name chỉ có khoảng trắng độ rộng 0', 'full_name', '\u200b'],
    ['full_name chỉ gồm các ký tự vô hình', 'full_name', '\u200b \u200d\u2060\ufeff\u00ad'],
    ['password 5 ký tự', 'password', '12345'],
    ['password 129 ký tự', 'password', 'x'.repeat(129)],
    ['password rỗng', 'password', ''],
  ]) {
    it(`từ chối ${name}`, () => rejects(valid({ [field]: value }), [field]));
  }

  for (const field of ['full_name', 'username', 'password']) {
    it(`thiếu ${field} thì chỉ báo ô ${field}`, () => rejects(valid({ [field]: undefined }), [field]));

    it(`${field} sai kiểu dữ liệu`, async () => {
      for (const value of [123456, 0, true, null, ['abcdef'], [], { a: 1 }, { length: 10 }]) {
        await rejects(valid({ [field]: value }), [field]);
      }
    });
  }

  it('sai nhiều ô thì báo đủ các ô', async () => {
    await rejects({}, ['full_name', 'username', 'password']);
    await rejects({ full_name: 'Tên đúng', username: 'x', password: 'y' }, ['username', 'password']);
  });

  it('body là mảng JSON', () => rejects([], ['full_name', 'username', 'password']));
});

describe('body không đọc được', () => {
  const send = (raw, type) => t.client().request('POST', URL, { raw, type });

  it('JSON hỏng trả INVALID_JSON, không trả thông báo của thư viện', async () => {
    for (const raw of ['{"username":', '{username: "abc"}', 'xin chao', '{"a":1}}']) {
      const error = expectError(await send(raw), 400, 'INVALID_JSON');
      assert.doesNotMatch(error.message, /unexpected|token|position|SyntaxError/i);
    }
  });

  // Contract không nói rõ mã nào khi body thiếu hoặc không phải object; chỉ bắt buộc 400.
  it('không có body, sai Content-Type hoặc JSON không phải object trả 400', async () => {
    const responses = [
      await t.client().request('POST', URL),
      await send('', 'application/json'),
      await send(JSON.stringify(valid()), 'text/plain'),
      await send('full_name=An&username=an123&password=123456', 'application/x-www-form-urlencoded'),
      await send('null'),
      await send('"abc"'),
      await send('123'),
    ];
    for (const res of responses) {
      const code = res.body?.error?.code;
      assert.ok(['VALIDATION_ERROR', 'INVALID_JSON'].includes(code), `${res.status} ${res.text}`);
      expectError(res, 400, code);
    }
  });

  // DECISIONS Q32.
  it('charset không hỗ trợ hoặc nội dung nén hỏng trả INVALID_JSON', async () => {
    const raw = JSON.stringify(valid());
    for (const options of [
      { type: 'application/json; charset=latin1' },
      { headers: { 'content-encoding': 'compress' } },
      { headers: { 'content-encoding': 'gzip' } },
    ]) {
      const res = await t.client().request('POST', URL, { raw, ...options });
      expectError(res, 400, 'INVALID_JSON');
    }
  });

  it('đúng 100 KB còn đọc được, quá 100 KB trả PAYLOAD_TOO_LARGE', async () => {
    const bodyOfSize = (size) => {
      const empty = JSON.stringify(valid({ username: 'qua_lon', note: '' }));
      return JSON.stringify(valid({ username: 'qua_lon', note: 'x'.repeat(size - Buffer.byteLength(empty)) }));
    };
    seq = 1000; // giữ độ dài body không đổi giữa hai lần gọi valid()
    const over = bodyOfSize(LIMIT + 1);
    assert.equal(Buffer.byteLength(over), LIMIT + 1);
    expectError(await send(over), 413, 'PAYLOAD_TOO_LARGE');
    assert.equal(await findStudent('qua_lon'), null);
    const exact = bodyOfSize(LIMIT);
    assert.equal(Buffer.byteLength(exact), LIMIT);
    expectData(await send(exact), 201);
  });
});

describe('username trùng', () => {
  it('trả 409, không cấp phiên, không sửa tài khoản cũ', async () => {
    const first = valid({ username: 'trung_ten' });
    expectData(await register(first), 201);
    const original = await findStudent('trung_ten');
    for (const username of ['trung_ten', 'TRUNG_TEN', 'Trung_Ten', '  trung_ten  ']) {
      const res = await register(valid({ username, full_name: 'Người Khác', password: 'mat-khau-khac' }));
      expectError(res, 409, 'USERNAME_TAKEN');
      assert.equal(res.sessionCookie, null);
    }
    assert.equal(await t.db.count('student', { username: 'trung_ten' }), 1);
    assert.deepEqual(await findStudent('trung_ten'), original);
  });

  it('tên có dấu gần giống bị từ chối vì sai dạng, không phải vì trùng', async () => {
    expectData(await register(valid({ username: 'hau' })), 201);
    expectError(await register(valid({ username: 'hậu' })), 400, 'VALIDATION_ERROR', ['username']);
  });

  it('nhiều request đồng thời cùng username chỉ tạo một tài khoản', async () => {
    for (let round = 0; round < 3; round += 1) {
      const name = `dong_thoi_${round}`;
      const variants = [name, name.toUpperCase(), ` ${name}`, name, name, name];
      const results = await Promise.all(variants.map((username) => register(valid({ username }))));
      const created = results.filter((res) => res.status === 201);
      assert.equal(created.length, 1, results.map((res) => res.status).join(', '));
      for (const res of results) {
        if (res !== created[0]) {
          expectError(res, 409, 'USERNAME_TAKEN');
          assert.equal(res.sessionCookie, null);
        }
      }
      assert.equal(await t.db.count('student', { username: name }), 1);
    }
  });
});

describe('lưu mật khẩu', () => {
  it('chỉ lưu dạng băm có salt riêng', async () => {
    const password = 'cung-mot-mat-khau';
    const rows = [];
    for (const username of ['bam_1', 'bam_2']) {
      expectData(await register(valid({ username, password })), 201);
      rows.push(await findStudent(username));
    }
    assert.notEqual(rows[0].password_hash, rows[1].password_hash);
    const digests = ['md5', 'sha1', 'sha256', 'sha512'].flatMap((name) =>
      ['hex', 'base64', 'base64url'].map((format) => createHash(name).update(password).digest(format))
    );
    for (const row of rows) {
      const stored = JSON.stringify(row);
      for (const secret of [password, Buffer.from(password).toString('base64'), Buffer.from(password).toString('hex'), ...digests]) {
        assert.ok(!stored.includes(secret), 'mật khẩu lưu ở dạng đọc được hoặc băm không salt');
      }
    }
  });
});

describe('không lộ dữ liệu', () => {
  it('không response nào của file này chứa password_hash hay giá trị băm', async () => {
    const hashes = (await t.db.query('SELECT password_hash FROM student')).map((row) => row.password_hash);
    assert.ok(hashes.length > 0 && t.journal.length > 0);
    for (const res of t.journal) {
      const everything = res.text + JSON.stringify([...res.headers]);
      assert.doesNotMatch(everything, /password_hash|scrypt/i);
      for (const hash of hashes) assert.ok(!everything.includes(hash), `${res.method} ${res.path}`);
    }
  });

  it('mọi response /api đều có Cache-Control: no-store', () => {
    for (const res of t.journal) {
      assert.match(res.headers.get('cache-control') ?? '', /no-store/, `${res.method} ${res.path} -> ${res.status}`);
    }
  });
});
