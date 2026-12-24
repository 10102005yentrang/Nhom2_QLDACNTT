// Đợt 2: API 20 đổi mật khẩu (contract mục 3; B11).
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError, expectNoContent } = require('./helpers/expect');
const { urls } = require('./helpers/extra');

const t = useTestServer();
beforeEach(() => t.db.clearData());

const NEXT = 'DOIMK mat khau moi';
const change = (client, current_password, new_password) => client.put(urls.password, { current_password, new_password });
const login = ({ student }, password) => t.client().post('/api/auth/login', { username: student.username, password });
const hashOf = async ({ student }) =>
  (await t.db.one('SELECT password_hash FROM student WHERE student_id = ?', [student.student_id])).password_hash;

it('đổi xong: 204, vào được bằng mật khẩu mới, mật khẩu cũ hết dùng, phiên hiện tại còn', async () => {
  const [client, other] = [await t.newStudent(), await t.newStudent()];
  const [mine, theirs] = [await hashOf(client), await hashOf(other)];
  expectNoContent(await change(client, client.student.password, NEXT));
  expectError(await login(client, client.student.password), 401, 'INVALID_CREDENTIALS');
  expectData(await login(client, NEXT));
  assert.equal(expectData(await client.get('/api/auth/me')).student_id, client.student.student_id);
  assert.notEqual(await hashOf(client), mine);
  assert.equal(await hashOf(other), theirs, 'không được đổi mật khẩu của người khác');
});

it('giữ nguyên khoảng trắng và dấu như lúc đăng ký', async () => {
  const client = await t.newStudent();
  expectNoContent(await change(client, client.student.password, '  Mật khẩu  '));
  expectError(await login(client, 'Mật khẩu'), 401, 'INVALID_CREDENTIALS');
  expectData(await login(client, '  Mật khẩu  '.normalize('NFD')));
});

it('sai mật khẩu hiện tại: 400 WRONG_PASSWORD, không đổi gì, vẫn còn phiên', async () => {
  const client = await t.newStudent();
  const before = await hashOf(client);
  for (const wrong of ['sai-mat-khau', `${client.student.password} `]) {
    expectError(await change(client, wrong, NEXT), 400, 'WRONG_PASSWORD');
  }
  assert.equal(await hashOf(client), before);
  expectData(await client.get('/api/auth/me'));
});

describe('dữ liệu sai', () => {
  it('new_password theo quy tắc đăng ký: 6 đến 128 ký tự', async () => {
    const client = await t.newStudent();
    for (const value of [undefined, null, 5, ['matkhau1'], '', '12345', 'x'.repeat(129)]) {
      expectError(await change(client, client.student.password, value), 400, 'VALIDATION_ERROR', ['new_password']);
    }
    expectNoContent(await change(client, client.student.password, 'x'.repeat(128)));
    expectNoContent(await change(client, 'x'.repeat(128), '123456'));
  });

  it('thiếu hoặc sai kiểu current_password; sai cả hai ô thì báo cả hai', async () => {
    const client = await t.newStudent();
    for (const value of [undefined, null, '', 5, {}]) expectError(await change(client, value, NEXT), 400, 'VALIDATION_ERROR', ['current_password']);
    for (const json of [{}, []]) expectError(await client.put(urls.password, json), 400, 'VALIDATION_ERROR', ['current_password', 'new_password']);
  });

  it('mật khẩu mới trùng mật khẩu cũ', async () => {
    const client = await t.newStudent();
    const { password } = client.student;
    expectError(await change(client, password, password), 400, 'VALIDATION_ERROR', ['new_password']);
  });
});

it('chưa đăng nhập 401, bỏ qua username và student_id trong body', async () => {
  const [client, victim] = [await t.newStudent(), await t.newStudent()];
  expectError(await t.client().put(urls.password, { username: victim.student.username, current_password: victim.student.password, new_password: NEXT }), 401, 'UNAUTHENTICATED');
  const before = await hashOf(victim);
  expectNoContent(await client.put(urls.password, { student_id: victim.student.student_id, username: victim.student.username, current_password: client.student.password, new_password: NEXT }));
  assert.equal(await hashOf(victim), before);
});

it('hai request đổi cùng lúc: đúng một cái thành công', async () => {
  const client = await t.newStudent();
  const options = ['DOIMK lua chon 1', 'DOIMK lua chon 2'];
  const results = await Promise.all(options.map((value) => change(client, client.student.password, value)));
  assert.deepEqual(results.map((res) => res.status).sort(), [204, 400]);
  expectError(results.find((res) => res.status === 400), 400, 'WRONG_PASSWORD');
  expectData(await login(client, options[results.findIndex((res) => res.status === 204)]));
});

it('không ghi mật khẩu vào log hay response', async () => {
  const client = await t.newStudent();
  await change(client, 'DOIMK sai', 'DOIMK moi 1');
  await change(client, client.student.password, 'DOIMK moi 2');
  const everything = [...t.logs, ...t.journal.map((res) => res.text)].join('\n');
  assert.doesNotMatch(everything, /DOIMK|password_hash|scrypt/i);
});
