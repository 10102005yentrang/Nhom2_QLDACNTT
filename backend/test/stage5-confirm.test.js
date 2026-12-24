// Đợt 2: API 16 xác nhận đã học, và mở Unit sau khi hoạt động cuối là SELF hoặc NONE (B13, Q12, Q25).
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError, assertNoLeak } = require('./helpers/expect');
const { complete } = require('./helpers/flow');
const { createExtras, putSelf, saveSelf, confirmRaw, confirm, viewActivity, accessOf } = require('./helpers/extra');

const t = useTestServer();
const x = createExtras(t);
beforeEach(() => t.db.clearData());

async function setup() {
  const unit = await t.make.unit({ code: 'U01', number: 1 });
  const lesson = await t.make.lesson(unit);
  return { unit, lesson, activity: await x.none(lesson), client: await t.newStudent() };
}
const DONE = { status: 'DONE', percent: 100, latest_score: null, best_score: null };

describe('API 16: xác nhận đã học', () => {
  it('trả tiến độ mới, lưu self_assessment, gọi lại không đổi gì', async () => {
    const s = await setup();
    const second = await t.make.simpleUnit({ code: 'U02', number: 2 });
    const res = await confirmRaw(s.client, s.activity);
    assertNoLeak(res);
    const first = expectData(res);
    assert.deepEqual(first, {
      activity: DONE,
      lesson_progress: { status: 'DONE', done_activities: 1, total_activities: 1, percent: 100 },
      unlocked_unit_id: second.unit.unit_id,
    });
    const row = () => t.db.one('SELECT student_id, activity_id, confirmed, status, text_answer FROM self_assessment');
    const saved = await row();
    assert.deepEqual({ ...saved }, { student_id: s.client.student.student_id, activity_id: s.activity.activity_id, confirmed: 1, status: 'DONE', text_answer: null });
    assert.deepEqual(await confirm(s.client, s.activity), { ...first, unlocked_unit_id: null });
    assert.deepEqual(await row(), saved);
    assert.equal(await t.db.count('self_assessment'), 1);
    const view = await viewActivity(s.client, s.activity);
    assert.deepEqual([view.status, view.percent, view.self_assessment], ['DONE', 100, null]);
  });

  it('cập nhật vị trí tiếp tục học', async () => {
    const s = await setup();
    await confirm(s.client, s.activity);
    assert.equal(expectData(await s.client.get('/api/progress')).resume?.activity_id, s.activity.activity_id);
  });

  it('chỉ tính cho học sinh trong phiên, bỏ qua body', async () => {
    const s = await setup();
    const other = await t.newStudent();
    expectData(await s.client.post(`/api/activities/${s.activity.activity_id}/confirm`, { student_id: other.student.student_id, confirmed: false }));
    assert.equal((await viewActivity(other, s.activity)).status, 'NOT_STARTED');
    assert.equal((await viewActivity(s.client, s.activity)).status, 'DONE');
  });

  it('lỗi theo đúng thứ tự: 401, 400, 404, 403, 409; không ghi gì', async () => {
    const p = await t.make.program({ U03: { is_published: false } });
    const client = await t.newStudent();
    const post = (id, who = client) => who.post(`/api/activities/${id}/confirm`);
    expectError(await post('abc', t.client()), 401, 'UNAUTHENTICATED');
    for (const id of ['abc', '0', '-1', '1.5', '%zz']) expectError(await post(id), 400, 'INVALID_ID');
    expectError(await post(999999999), 404, 'ACTIVITY_NOT_FOUND');
    expectError(await post((await x.none(p.U01.lesson, { published: false })).activity_id), 404, 'ACTIVITY_NOT_FOUND');
    for (const [code, error] of [['U02', 'UNIT_LOCKED'], ['U03', 'UNIT_NOT_PUBLISHED']]) {
      expectError(await post((await x.none(p[code].lesson)).activity_id), 403, error);
      expectError(await post(p[code].activity.activity_id), 403, error);
    }
    expectError(await post(p.U01.activity.activity_id), 409, 'WRONG_GRADING_MODE');
    expectError(await post((await x.self(p.U01.lesson)).activity_id), 409, 'WRONG_GRADING_MODE');
    assert.deepEqual([await t.db.count('self_assessment'), await t.db.count('lesson_progress')], [0, 0]);
  });

  it('bấm nhiều lần cùng lúc: một dòng, chỉ một request báo vừa mở Unit', async () => {
    const s = await setup();
    const second = await t.make.simpleUnit({ code: 'U02', number: 2 });
    const data = (await Promise.all(Array.from({ length: 10 }, () => confirmRaw(s.client, s.activity)))).map((res) => expectData(res));
    assert.deepEqual(data.map((item) => item.unlocked_unit_id).filter((id) => id !== null), [second.unit.unit_id]);
    for (const item of data) assert.equal(item.lesson_progress.status, 'DONE');
    assert.equal(await t.db.count('self_assessment'), 1);
  });
});

describe('mở Unit sau khi hoạt động cuối là SELF hoặc NONE', () => {
  // Unit 1 có đủ ba loại; mỗi thứ tự làm bài đều phải mở Unit 2 đúng ở bước cuối.
  for (const order of [['AUTO', 'NONE', 'SELF'], ['SELF', 'AUTO', 'NONE'], ['NONE', 'SELF', 'AUTO']]) {
    it(`làm theo thứ tự ${order.join(', ')}`, async () => {
      const p = await t.make.program();
      const [self, none] = [await x.self(p.U01.lesson, { checklist: ['C01'] }), await x.none(p.U01.lesson)];
      const client = await t.newStudent();
      const steps = {
        AUTO: () => complete(client, p.U01.activity, ['B']),
        SELF: () => saveSelf(client, self, { text_answer: null, checklist: ['C01'], confirmed: true }),
        NONE: () => confirm(client, none),
      };
      for (const [index, mode] of order.entries()) {
        assert.equal((await accessOf(client)).U02, 'LOCKED');
        const isLast = index === order.length - 1;
        const data = await steps[mode]();
        assert.equal(data.unlocked_unit_id, isLast ? p.U02.unit.unit_id : null);
        assert.deepEqual([data.lesson_progress.done_activities, data.lesson_progress.status], [index + 1, isLast ? 'DONE' : 'IN_PROGRESS']);
      }
      assert.deepEqual(await accessOf(client), { U01: 'OPEN', U02: 'OPEN', U03: 'LOCKED', R1: 'LOCKED', U04: 'LOCKED' });
      assert.equal(expectData(await client.get(`/api/lessons/${p.U02.lesson.lesson_id}`)).lesson_id, p.U02.lesson.lesson_id);
    });
  }

  it('SELF chưa xác nhận hoặc thiếu mục thì chưa mở; đủ mục thì mở', async () => {
    const unit = await t.make.unit({ code: 'U01', number: 1 });
    const self = await x.self(await t.make.lesson(unit), { checklist: ['C01', 'C02'] });
    const second = await t.make.simpleUnit({ code: 'U02', number: 2 });
    const client = await t.newStudent();
    const step = (checklist, confirmed) => saveSelf(client, self, { text_answer: 'Bài', checklist, confirmed });
    for (const [checklist, confirmed] of [[['C01', 'C02'], false], [['C01'], true]]) {
      assert.equal((await step(checklist, confirmed)).unlocked_unit_id, null);
      assert.equal((await accessOf(client)).U02, 'LOCKED');
    }
    assert.equal((await step(['C01', 'C02'], true)).unlocked_unit_id, second.unit.unit_id);
    assert.equal((await accessOf(client)).U02, 'OPEN');
  });

  it('SELF và NONE không bắt buộc thì không mở gì', async () => {
    const p = await t.make.program();
    const client = await t.newStudent();
    const self = await saveSelf(client, await x.self(p.U01.lesson, { required: false }), { text_answer: 'Bài', checklist: [], confirmed: true });
    const none = await confirm(client, await x.none(p.U01.lesson, { required: false }));
    for (const data of [self, none]) assert.deepEqual([data.activity.status, data.unlocked_unit_id, data.lesson_progress.done_activities], ['DONE', null, 0]);
    assert.equal((await accessOf(client)).U02, 'LOCKED');
  });

  it('xong NONE cuối của Unit 3 mở cả Unit 4 và Ôn tập 1, báo Unit 4', async () => {
    const p = await t.make.program();
    const none = await x.none(p.U03.lesson);
    const client = await t.newStudent();
    for (const code of ['U01', 'U02', 'U03']) await complete(client, p[code].activity);
    assert.equal((await confirm(client, none)).unlocked_unit_id, p.U04.unit.unit_id);
    const access = await accessOf(client);
    assert.deepEqual([access.U04, access.R1], ['OPEN', 'OPEN']);
  });

  it('hoàn thành SELF và NONE cuối cùng một lúc: Unit 2 mở, báo đúng một lần', async () => {
    for (let round = 0; round < 4; round += 1) {
      await t.db.clearData();
      const s = await setup();
      const self = await x.self(s.lesson, { checklist: ['C01'] });
      const second = await t.make.simpleUnit({ code: 'U02', number: 2 });
      const results = await Promise.all([
        confirmRaw(s.client, s.activity),
        putSelf(s.client, self, { text_answer: 'Bài', checklist: ['C01'], confirmed: true }),
      ]);
      const unlocked = results.map((res) => expectData(res).unlocked_unit_id).filter((id) => id !== null);
      assert.deepEqual(unlocked, [second.unit.unit_id]);
      const row = await t.db.one('SELECT done_activities, status FROM lesson_progress WHERE lesson_id = ?', [s.lesson.lesson_id]);
      assert.deepEqual({ ...row }, { done_activities: 2, status: 'DONE' });
    }
  });
});
