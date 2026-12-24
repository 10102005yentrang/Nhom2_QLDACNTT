// Đợt 2: API 17, 18 mục "Now I can" (contract mục 6; B12).
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError, assertNoLeak } = require('./helpers/expect');
const { createExtras, urls } = require('./helpers/extra');

const t = useTestServer();
const x = createExtras(t);
beforeEach(() => t.db.clearData());

async function setup() {
  const unit = await t.make.unit({ code: 'U01', number: 1 });
  const second = await x.canDo(unit, { sort_order: 2, statement: 'Em kể tên được các phòng.' });
  const first = await x.canDo(unit, { sort_order: 1, statement: 'Em chào hỏi được bạn mới.' });
  return { unit, first, second, client: await t.newStudent() };
}
const view = ({ can_do_id, sort_order, statement }, checked) => ({ can_do_id, sort_order, statement, checked });
const list = async (client, unit) => expectData(await client.get(urls.canDo(unit)));
const put = (client, item, checked) => client.put(urls.canDoItem(item), { checked });

it('trả mục của Unit theo sort_order, đúng trường; Unit chưa có mục trả mảng rỗng', async () => {
  const s = await setup();
  const other = await t.make.unit({ code: 'R1', unit_type: 'REVIEW', number: 9 });
  await x.canDo(other);
  const res = await s.client.get(urls.canDo(s.unit));
  assertNoLeak(res);
  assert.deepEqual(expectData(res), [view(s.first, false), view(s.second, false)]);
  await t.db.query('DELETE FROM can_do_item WHERE unit_id = ?', [s.unit.unit_id]);
  assert.deepEqual(await list(s.client, s.unit), []);
});

it('đánh dấu rồi bỏ đánh dấu: trả lại mục đó, gọi lại không đổi, bỏ thì xóa dòng', async () => {
  const s = await setup();
  for (const [checked, count] of [[true, 1], [true, 1], [false, 0], [false, 0]]) {
    assert.deepEqual(expectData(await put(s.client, s.second, checked)), view(s.second, checked));
    assert.deepEqual(await list(s.client, s.unit), [view(s.first, false), view(s.second, checked)]);
    assert.equal(await t.db.count('student_can_do'), count);
  }
});

it('hai tài khoản tách biệt, bỏ qua student_id gửi lên', async () => {
  const s = await setup();
  const other = await t.newStudent();
  expectData(await s.client.put(urls.canDoItem(s.first), { checked: true, student_id: other.student.student_id }));
  assert.deepEqual((await list(other, s.unit)).map((item) => item.checked), [false, false]);
  expectData(await put(other, s.first, false));
  assert.deepEqual((await list(s.client, s.unit)).map((item) => item.checked), [true, false]);
});

it('checked phải là boolean', async () => {
  const s = await setup();
  for (const json of [{}, { checked: null }, { checked: 'true' }, { checked: 1 }, { checked: [] }, []]) {
    expectError(await s.client.put(urls.canDoItem(s.first), json), 400, 'VALIDATION_ERROR', ['checked']);
  }
  assert.equal(await t.db.count('student_can_do'), 0);
});

it('không ảnh hưởng tiến độ và không mở Unit sau', async () => {
  const p = await t.make.program();
  const client = await t.newStudent();
  const before = [expectData(await client.get('/api/progress')), expectData(await client.get('/api/units'))];
  expectData(await put(client, await x.canDo(p.U01.unit), true));
  assert.deepEqual([expectData(await client.get('/api/progress')), expectData(await client.get('/api/units'))], before);
});

describe('quyền', () => {
  it('GET: 401, 400, 404, 403', async () => {
    const p = await t.make.program({ U03: { is_published: false } });
    const client = await t.newStudent();
    expectError(await t.client().get('/api/units/abc/can-do'), 401, 'UNAUTHENTICATED');
    for (const id of ['abc', '0', '1.5']) expectError(await client.get(`/api/units/${id}/can-do`), 400, 'INVALID_ID');
    expectError(await client.get('/api/units/999999999/can-do'), 404, 'UNIT_NOT_FOUND');
    expectError(await client.get(urls.canDo(p.U02.unit)), 403, 'UNIT_LOCKED');
    expectError(await client.get(urls.canDo(p.U03.unit)), 403, 'UNIT_NOT_PUBLISHED');
  });

  it('PUT: 401, 400, 404, 403, không ghi gì', async () => {
    const p = await t.make.program({ U03: { is_published: false } });
    const client = await t.newStudent();
    expectError(await t.client().put('/api/can-do/abc', { checked: true }), 401, 'UNAUTHENTICATED');
    for (const id of ['abc', '0', '1.5']) expectError(await client.put(`/api/can-do/${id}`, { checked: true }), 400, 'INVALID_ID');
    expectError(await client.put('/api/can-do/999999999', { checked: true }), 404, 'CAN_DO_NOT_FOUND');
    expectError(await put(client, await x.canDo(p.U02.unit), true), 403, 'UNIT_LOCKED');
    expectError(await put(client, await x.canDo(p.U03.unit), true), 403, 'UNIT_NOT_PUBLISHED');
    assert.equal(await t.db.count('student_can_do'), 0);
  });
});

it('đánh dấu nhiều lần cùng lúc: đều thành công, chỉ một dòng', async () => {
  const s = await setup();
  const results = await Promise.all(Array.from({ length: 12 }, () => put(s.client, s.first, true)));
  for (const res of results) assert.equal(expectData(res).checked, true);
  assert.equal(await t.db.count('student_can_do'), 1);
  const mixed = await Promise.all(Array.from({ length: 12 }, (_, n) => put(s.client, s.first, n % 2 === 0)));
  for (const res of mixed) expectData(res);
  assert.ok((await t.db.count('student_can_do')) <= 1);
});
