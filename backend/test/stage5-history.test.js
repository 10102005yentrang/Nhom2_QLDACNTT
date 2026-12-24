// Đợt 2: API 13 lịch sử làm bài và API 14 chi tiết một lượt (contract mục 6; B8, B9).
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError, assertNoLeak } = require('./helpers/expect');
const { answersFor, open, save, complete } = require('./helpers/flow');
const { createExtras } = require('./helpers/extra');

const t = useTestServer();
const x = createExtras(t);
beforeEach(() => t.db.clearData());

const at = (minute) => new Date(Date.UTC(2026, 11, 23, 9, minute));
async function setup() {
  return { ...(await t.make.simpleUnit({ code: 'U01', number: 1 })), client: await t.newStudent() };
}
const submitted = (client, activity, options = {}) =>
  t.make.attempt(client.student, activity, { answers: ['A'], submitted: true, score: 100, submitted_at: at(0), ...options });
async function list(client, query = '') {
  const res = await client.get(`/api/attempts${query}`);
  return { data: expectData(res, 200, { meta: true }), meta: res.body.meta, res };
}
const ids = async (client, query) => (await list(client, query)).data.map((item) => item.attempt_id);
const detail = async (client, id) => expectData(await client.get(`/api/attempts/${id}`));

describe('API 13: lịch sử', () => {
  it('đủ trường, không thừa, không có bài làm hay đáp án', async () => {
    const s = await setup();
    const id = await submitted(s.client, s.activity, { score: 33.33, submitted_at: at(30) });
    const { data, meta, res } = await list(s.client);
    assert.deepEqual(data, [{
      attempt_id: id, activity_id: s.activity.activity_id, activity_code: s.activity.code,
      unit_id: s.unit.unit_id, lesson_id: s.lesson.lesson_id, score: 33.33, max_score: 100, submitted_at: '2026-12-23T09:30:00.000Z',
      instruction: s.activity.instruction, lesson_title: s.lesson.title, lesson_type: 'GS',
      unit_title: s.unit.title, unit_number: 1, unit_type: 'UNIT',
    }]);
    assert.deepEqual(meta, { page: 1, page_size: 20, total: 1 });
    assertNoLeak(res);
  });

  it('chưa nộp bài nào trả mảng rỗng; lượt nháp không tính', async () => {
    const s = await setup();
    await open(s.client, s.activity);
    assert.deepEqual(await list(s.client).then(({ data, meta }) => [data, meta]), [[], { page: 1, page_size: 20, total: 0 }]);
  });

  it('mới nhất trước; cùng giây thì lượt có id lớn hơn trước', async () => {
    const s = await setup();
    const made = [];
    for (const minute of [10, 30, 20, 30]) made.push(await submitted(s.client, s.activity, { submitted_at: at(minute) }));
    assert.deepEqual(await ids(s.client), [made[3], made[1], made[2], made[0]]);
  });

  it('phân trang không trùng, không sót; trang vượt quá trả mảng rỗng, meta đúng total', async () => {
    const s = await setup();
    const made = [];
    for (let n = 0; n < 23; n += 1) made.unshift(await submitted(s.client, s.activity, { submitted_at: at(5) }));
    const first = await list(s.client);
    assert.deepEqual([first.data.length, first.meta], [20, { page: 1, page_size: 20, total: 23 }]);
    const pages = [];
    for (const page of [1, 2, 3]) pages.push(...(await ids(s.client, `?page=${page}&page_size=10`)));
    assert.deepEqual(pages, made);
    const beyond = await list(s.client, '?page=4&page_size=10');
    assert.deepEqual([beyond.data, beyond.meta], [[], { page: 4, page_size: 10, total: 23 }]);
    assert.equal((await ids(s.client, '?page_size=50')).length, 23);
  });

  it('lọc theo activity_id; hoạt động chưa làm hoặc không có thì rỗng', async () => {
    const s = await setup();
    const other = await t.make.activity(s.lesson, { questions: [t.make.choiceQuestion('A')] });
    const mine = await submitted(s.client, other);
    await submitted(s.client, s.activity);
    const { data, meta } = await list(s.client, `?activity_id=${other.activity_id}`);
    assert.deepEqual([data.map((item) => item.attempt_id), meta.total], [[mine], 1]);
    assert.deepEqual(await ids(s.client, '?activity_id=999999999'), []);
  });

  it('vẫn hiện lượt của hoạt động, Unit đã gỡ xuất bản hoặc đang khóa', async () => {
    const p = await t.make.program();
    const client = await t.newStudent();
    const made = [];
    for (const code of ['U01', 'U02', 'U03']) made.unshift(await submitted(client, p[code].activity, { answers: ['B'], score: 0 }));
    await x.setPublished(p.U01.activity, false);
    await t.db.query('UPDATE unit SET is_published = FALSE WHERE unit_id = ?', [p.U03.unit.unit_id]);
    assert.deepEqual(await ids(client), made);
  });

  it('tham số sai trả VALIDATION_ERROR đúng ô', async () => {
    const s = await setup();
    const bad = ['0', '-1', '1.5', 'abc', '', '%20', '1e1', '99999999999999999999'];
    for (const name of ['page', 'page_size', 'activity_id']) {
      for (const value of bad) expectError(await s.client.get(`/api/attempts?${name}=${value}`), 400, 'VALIDATION_ERROR', [name]);
      expectError(await s.client.get(`/api/attempts?${name}=1&${name}=2`), 400, 'VALIDATION_ERROR', [name]);
    }
    expectError(await s.client.get('/api/attempts?page_size=51'), 400, 'VALIDATION_ERROR', ['page_size']);
    expectError(await s.client.get('/api/attempts?page=0&page_size=99&activity_id=x'), 400, 'VALIDATION_ERROR', ['page', 'page_size', 'activity_id']);
  });

  it('chỉ thấy lượt của mình, kể cả khi gửi student_id; chưa đăng nhập 401', async () => {
    const s = await setup();
    const other = await t.newStudent();
    await submitted(s.client, s.activity);
    assert.deepEqual(await ids(other, `?student_id=${s.client.student.student_id}`), []);
    assert.deepEqual(await ids(other, `?activity_id=${s.activity.activity_id}`), []);
    expectError(await t.client().get('/api/attempts?page=0'), 401, 'UNAUTHENTICATED');
  });
});

describe('API 14: chi tiết một lượt', () => {
  it('lượt đã nộp: cùng dạng API 11, trừ ba trường tiến độ', async () => {
    const s = await setup();
    const activity = await t.make.activity(s.lesson, {
      questions: [t.make.choiceQuestion('A'), t.make.textQuestion('cat'), x.multiChoice(['A', 'C']), x.multiField({ F01: 'is', F02: 'are' }), t.make.choiceQuestion('C')],
    });
    const result = await complete(s.client, activity, ['A', ' CAT', ['C', 'A'], { F01: 'is', F02: 'is' }]);
    const { activity: _a, lesson_progress: _l, unlocked_unit_id: _u, ...expected } = result;
    assert.deepEqual(await detail(s.client, result.attempt_id), expected);
  });

  it('xem lại lượt cũ sau khi đã làm lại', async () => {
    const s = await setup();
    const first = await complete(s.client, s.activity, ['B']);
    await complete(s.client, s.activity, ['A']);
    const old = await detail(s.client, first.attempt_id);
    assert.deepEqual([old.score, old.results], [0, first.results]);
  });

  it('lượt nháp: cùng dạng API 9, không có đáp án đúng', async () => {
    const s = await setup();
    const activity = await t.make.activity(s.lesson, { questions: [t.make.choiceQuestion('A'), x.multiField({ F01: 'is', F02: 'are' })] });
    const id = await open(s.client, activity);
    await save(s.client, id, activity, ['B', { F01: 'x' }]);
    const res = await s.client.get(`/api/attempts/${id}`);
    assertNoLeak(res);
    assert.deepEqual(expectData(res), { attempt_id: id, activity_id: activity.activity_id, status: 'DRAFT', answers: answersFor(activity, ['B', { F01: 'x' }]) });
  });

  it('vẫn xem được khi hoạt động gỡ xuất bản, Unit khóa hoặc gỡ', async () => {
    const p = await t.make.program();
    const client = await t.newStudent();
    const made = [];
    for (const code of ['U01', 'U02', 'U03']) made.push(await submitted(client, p[code].activity, { answers: ['B'], score: 0 }));
    await x.setPublished(p.U01.activity, false);
    await t.db.query('UPDATE unit SET is_published = FALSE WHERE unit_id = ?', [p.U03.unit.unit_id]);
    for (const id of made) assert.deepEqual([(await detail(client, id)).status, (await detail(client, id)).results[0].value], ['SUBMITTED', 'B']);
  });

  it('chỉ đọc: không đổi lượt, tiến độ hay vị trí học', async () => {
    const s = await setup();
    const id = await submitted(s.client, s.activity);
    await detail(s.client, id);
    await list(s.client);
    assert.deepEqual([await t.db.count('lesson_progress'), await t.db.count('attempt')], [0, 1]);
  });

  it('của người khác giống hệt không tồn tại: 404; chưa đăng nhập 401; ID sai 400', async () => {
    const s = await setup();
    const other = await t.newStudent();
    for (const id of [await open(s.client, s.activity), await submitted(s.client, s.activity)]) {
      const theirs = expectError(await other.get(`/api/attempts/${id}`), 404, 'ATTEMPT_NOT_FOUND');
      assert.deepEqual(theirs, expectError(await other.get('/api/attempts/999999999'), 404, 'ATTEMPT_NOT_FOUND'));
    }
    expectError(await t.client().get('/api/attempts/abc'), 401, 'UNAUTHENTICATED');
    for (const id of ['abc', '0', '-1', '1.5', '%zz']) expectError(await other.get(`/api/attempts/${id}`), 400, 'INVALID_ID');
  });
});
