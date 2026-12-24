// Máy dùng chung: header X-Student-Id cho biết trang đang mở là của học sinh nào (C1).
// Khác học sinh của phiên thì 409 ACCOUNT_CHANGED và không đọc, không ghi gì.
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError, expectNoContent } = require('./helpers/expect');
const { open, openRaw, saveRaw, answersFor, attemptState } = require('./helpers/flow');
const { createExtras, viewActivity } = require('./helpers/extra');
const { WRONG } = require('./helpers/login');
const { sign, decode } = require('./helpers/jwt');

const t = useTestServer();
const x = createExtras(t);
beforeEach(() => t.db.clearData());

const as = (id) => ({ headers: { 'x-student-id': String(id) } });
const idOf = (client) => client.student.student_id;
function expectChanged(res) {
  expectError(res, 409, 'ACCOUNT_CHANGED');
  assert.equal(res.sessionCookie, null, 'không được đổi hay xóa phiên đang có');
}

// Toàn bộ dữ liệu trong DB, để chắc chắn request bị từ chối không ghi gì.
async function snapshot() {
  const tables = await t.db.query("SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE' ORDER BY 1");
  assert.ok(tables.length > 5);
  const all = {};
  for (const { name } of tables) all[name] = await t.db.query('SELECT * FROM ?? ORDER BY 1', [name]);
  return all;
}

// old: em mở trang trước. now: em đang có phiên trên trình duyệt, có sẵn một bài làm dở.
async function setup() {
  const unit = await t.make.unit({ code: 'U01', number: 1 });
  const lesson = await t.make.lesson(unit);
  const [fresh, started] = [await t.make.activity(lesson, { questions: [t.make.choiceQuestion('A')] }), await t.make.activity(lesson, { questions: [t.make.choiceQuestion('A')] })];
  const self = await x.self(lesson, { checklist: ['C01'] });
  const none = await x.none(lesson);
  await x.vocabulary(unit);
  const canDo = await x.canDo(unit);
  const [old, now] = [await t.newStudent(), await t.newStudent()];
  return { unit, lesson, fresh, started, self, none, canDo, old, now, attemptId: await open(now, started) };
}

// [API, đường dẫn, body, mã khi thành công, có ghi DB]
const apis = [
  ['GET /api/units', () => '/api/units'],
  ['GET /api/units/:id/lessons', (s) => `/api/units/${s.unit.unit_id}/lessons`],
  ['GET /api/units/:id/can-do', (s) => `/api/units/${s.unit.unit_id}/can-do`],
  ['GET /api/lessons/:id', (s) => `/api/lessons/${s.lesson.lesson_id}`],
  ['GET /api/activities/:id', (s) => `/api/activities/${s.started.activity_id}`],
  ['GET /api/attempts', () => '/api/attempts'],
  ['GET /api/attempts/:id', (s) => `/api/attempts/${s.attemptId}`],
  ['GET /api/progress', () => '/api/progress'],
  ['GET /api/vocabulary', (s) => `/api/vocabulary?unit_id=${s.unit.unit_id}`],
  ['POST /api/activities/:id/attempts', (s) => `/api/activities/${s.fresh.activity_id}/attempts`, () => undefined, 201],
  ['PUT /api/attempts/:id/answers', (s) => `/api/attempts/${s.attemptId}/answers`, (s) => ({ answers: answersFor(s.started, ['B']) })],
  ['POST /api/attempts/:id/submit', (s) => `/api/attempts/${s.attemptId}/submit`, (s) => ({ answers: answersFor(s.started, ['A']) })],
  ['PUT /api/activities/:id/self-assessment', (s) => `/api/activities/${s.self.activity_id}/self-assessment`, () => ({ text_answer: 'Bài thử', checklist: ['C01'], confirmed: true })],
  ['POST /api/activities/:id/confirm', (s) => `/api/activities/${s.none.activity_id}/confirm`, () => undefined],
  ['PUT /api/can-do/:id', (s) => `/api/can-do/${s.canDo.can_do_id}`, () => ({ checked: true })],
  ['PUT /api/auth/password', () => '/api/auth/password', (s) => ({ current_password: s.now.student.password, new_password: 'mat khau moi 9' }), 204],
];

describe('mọi API cần đăng nhập', () => {
  for (const [name, url, body = () => undefined, status = 200] of apis) {
    const method = name.split(' ')[0];
    it(`${name}: khác học sinh thì 409 và DB giữ nguyên; đúng học sinh thì chạy như thường`, async () => {
      const s = await setup();
      const before = await snapshot();
      const send = (id) => s.now.request(method, url(s), { json: body(s), ...as(id) });
      const refused = await send(idOf(s.old));
      expectChanged(refused);
      for (const { student } of [s.old, s.now]) {
        for (const text of [student.username, student.full_name]) assert.ok(!refused.text.includes(text), 'không cho biết ai đang đăng nhập');
      }
      assert.deepEqual(await snapshot(), before);
      const accepted = await send(idOf(s.now));
      assert.equal(accepted.status, status, accepted.text);
      if (method !== 'GET') assert.notDeepEqual(await snapshot(), before, 'request này phải là request có ghi');
    });
  }

  // API thêm sau này mà quên kiểm thì ca này trượt.
  it('danh sách trên đủ mọi route cần đăng nhập', () => {
    const dir = path.resolve(__dirname, '../src/routes');
    const mounts = [...fs.readFileSync(path.join(dir, 'index.js'), 'utf8').matchAll(/router\.use\('(\/[^']+)', (\w+)\)/g)];
    const files = Object.fromEntries([...fs.readFileSync(path.join(dir, 'index.js'), 'utf8').matchAll(/const (\w+) = require\('\.\/([\w-]+)'\)/g)].map((found) => [found[1], found[2]]));
    const found = mounts.flatMap(([, prefix, name]) =>
      [...fs.readFileSync(path.join(dir, `${files[name]}.js`), 'utf8').matchAll(/router\.(get|post|put|patch|delete)\(\s*'([^']+)'/g)]
        .map(([, method, route]) => `${method.toUpperCase()} /api${prefix}${route === '/' ? '' : route}`));
    const special = ['GET /api/auth/me', 'GET /api/health', 'POST /api/auth/login', 'POST /api/auth/logout', 'POST /api/auth/register'];
    assert.deepEqual(found.sort(), [...apis.map(([name]) => name), ...special].sort());
  });
});

describe('giá trị header', () => {
  it('sai dạng thì coi là khác, cả khi đọc lẫn khi ghi', async () => {
    const s = await setup();
    const id = idOf(s.now);
    const before = await snapshot();
    for (const value of ['', 'abc', 'null', 'undefined', '0', `-${id}`, `+${id}`, `0${id}`, `${id}.0`, `${id}e0`, `${id}abc`, `${id}, ${id}`, `${id}, ${idOf(s.old)}`, '9'.repeat(30), s.now.student.username]) {
      const label = JSON.stringify(value);
      for (const res of [await s.now.get('/api/units', as(value)), await s.now.put(`/api/attempts/${s.attemptId}/answers`, { answers: answersFor(s.started, ['B']) }, as(value))]) {
        assert.equal(res.status, 409, `${label}: ${res.status}`);
        expectChanged(res);
      }
    }
    assert.deepEqual(await snapshot(), before);
  });

  it('không có header thì như cũ; chỉ khi có header khác mới bị từ chối', async () => {
    const s = await setup();
    for (const [name, url] of apis.filter(([name]) => name.startsWith('GET'))) {
      const plain = await s.now.get(url(s));
      assert.equal(plain.status, 200, name);
      assert.deepEqual((await s.now.get(url(s), as(idOf(s.now)))).body, plain.body, name);
      expectChanged(await s.now.get(url(s), as(idOf(s.old))));
    }
    assert.equal((await saveRaw(s.now, s.attemptId, answersFor(s.started, ['B']))).status, 200);
  });

  it('được kiểm trước mọi xử lý khác: ID sai, không tìm thấy, bài khóa, body sai đều trả 409', async () => {
    const s = await setup();
    const locked = await t.make.simpleUnit({ code: 'U02', number: 2 });
    const header = as(idOf(s.old));
    for (const url of ['/api/lessons/abc', '/api/lessons/999999', `/api/units/${locked.unit.unit_id}/lessons`, '/api/attempts?page=0', '/api/vocabulary']) {
      assert.ok((await s.now.get(url)).status >= 400, url);
      expectChanged(await s.now.get(url, header));
    }
    expectChanged(await s.now.put(`/api/attempts/${s.attemptId}/answers`, { answers: 'sai' }, header));
    expectChanged(await s.now.put(`/api/can-do/${s.canDo.can_do_id}`, {}, header));
  });

  it('đổi mật khẩu từ trang của em khác: không thử mật khẩu, không tính vào số lần sai', async () => {
    const s = await setup();
    for (let count = 0; count < 15; count += 1) {
      expectChanged(await s.now.put('/api/auth/password', { current_password: WRONG, new_password: 'mat khau moi 9' }, as(idOf(s.old))));
    }
    expectNoContent(await s.now.put('/api/auth/password', { current_password: s.now.student.password, new_password: 'mat khau moi 9' }, as(idOf(s.now))));
  });
});

describe('API tài khoản', () => {
  it('GET /auth/me bỏ qua header và trả học sinh của phiên', async () => {
    const s = await setup();
    const { student_id, username, full_name } = s.now.student;
    expectChanged(await s.now.get('/api/units', as(idOf(s.old))));
    for (const value of [idOf(s.old), idOf(s.now), 'abc', '']) {
      assert.deepEqual(expectData(await s.now.get('/api/auth/me', as(value))), { student_id, username, full_name });
    }
  });

  it('đăng xuất từ trang của em khác: 409, phiên hiện tại còn nguyên', async () => {
    const s = await setup();
    const session = s.now.session;
    for (const value of [idOf(s.old), 'abc']) expectChanged(await s.now.post('/api/auth/logout', undefined, as(value)));
    assert.equal(s.now.session, session);
    expectData(await s.now.get('/api/units'));
    expectNoContent(await s.now.post('/api/auth/logout', undefined, as(idOf(s.now))));
    assert.equal(s.now.session, null);
    // Không còn phiên thì đăng xuất vẫn 204 như cũ, dù trang gửi header nào.
    expectNoContent(await s.now.post('/api/auth/logout', undefined, as(idOf(s.old))));
  });

  it('không có phiên hoặc phiên hết hạn vẫn là 401, không phải 409', async () => {
    const s = await setup();
    expectChanged(await s.now.get('/api/units', as(idOf(s.old))));
    const { payload } = decode(s.now.session);
    const past = Math.floor(Date.now() / 1000) - 60;
    for (const session of [null, 'hong', sign({ ...payload, iat: past - 60, exp: past }, t.secret)]) {
      const browser = t.client();
      browser.session = session;
      for (const value of [idOf(s.old), idOf(s.now), 'abc']) {
        expectError(await browser.get('/api/units', as(value)), 401, 'UNAUTHENTICATED');
        expectError(await browser.get('/api/auth/me', as(value)), 401, 'UNAUTHENTICATED');
        expectError(await saveRaw(browser, s.attemptId, []), 401, 'UNAUTHENTICATED');
      }
    }
  });
});

it('hai em một máy: trang cũ của em trước không ghi được vào tài khoản em sau (C6-01)', async () => {
  const s = await setup();
  const browser = t.client();
  const login = ({ student }) => browser.post('/api/auth/login', { username: student.username, password: student.password }, as(idOf(s.old)));
  expectData(await login(s.old));
  const mine = await open(browser, s.fresh);
  expectData(await browser.put(`/api/attempts/${mine}/answers`, { answers: answersFor(s.fresh, ['A']) }, as(idOf(s.old))));
  const kept = await attemptState(t.db, mine);
  expectData(await login(s.now)); // cửa sổ thứ hai: đăng nhập không bị header cũ cản

  const stale = as(idOf(s.old));
  expectChanged(await browser.put(`/api/attempts/${mine}/answers`, { answers: answersFor(s.fresh, ['B']) }, stale));
  expectChanged(await browser.post(`/api/activities/${s.fresh.activity_id}/attempts`, undefined, stale));
  expectChanged(await browser.post(`/api/attempts/${mine}/submit`, undefined, stale));
  assert.deepEqual(await attemptState(t.db, mine), kept);
  assert.equal(await t.db.count('attempt', { student_id: idOf(s.now), activity_id: s.fresh.activity_id }), 0);
  assert.equal(expectData(await browser.get('/api/auth/me', stale)).student_id, idOf(s.now));

  assert.deepEqual((await viewActivity(s.old, s.fresh)).draft, { attempt_id: mine, answers: answersFor(s.fresh, ['A']) });
  assert.equal(expectData(await openRaw(s.old, s.fresh)).attempt_id, mine);
});
