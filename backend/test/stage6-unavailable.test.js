// API chi tiết Lesson: unavailable_activity_count, số hoạt động chưa mở cho học sinh (C8).
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError, assertNoLeak, canary } = require('./helpers/expect');
const { complete } = require('./helpers/flow');

const t = useTestServer();
beforeEach(() => t.db.clearData());

async function setup() {
  const unit = await t.make.unit({ code: 'U01', number: 1 });
  return { unit, lesson: await t.make.lesson(unit), client: await t.newStudent() };
}
const shown = (lesson, options) => t.make.activity(lesson, { questions: [t.make.choiceQuestion('A')], ...options });
// Mọi chữ của hoạt động chưa mở đều mang chuỗi canh gác.
const hidden = (lesson, options = {}) => t.make.activity(lesson, {
  code: canary('code').slice(0, 32), instruction: canary('instruction'), published: false, content: { blocks: [{ type: 'TEXT', text: canary('text') }] }, ...options,
});
async function detail(client, lesson) {
  const res = await client.get(`/api/lessons/${lesson.lesson_id}`);
  const data = expectData(res);
  assertNoLeak(res);
  return data;
}

describe('unavailable_activity_count', () => {
  it('mọi hoạt động đã mở, hoặc Lesson chưa có hoạt động: 0', async () => {
    const s = await setup();
    const empty = await t.make.lesson(s.unit);
    await shown(s.lesson);
    assert.equal((await detail(s.client, s.lesson)).unavailable_activity_count, 0);
    assert.equal((await detail(s.client, empty)).unavailable_activity_count, 0);
  });

  it('chỉ đếm hoạt động chưa mở của đúng Lesson đó, bắt buộc hay không đều đếm', async () => {
    const s = await setup();
    const other = await t.make.lesson(s.unit);
    await shown(s.lesson);
    await hidden(s.lesson);
    await hidden(s.lesson, { required: false });
    await hidden(s.lesson, { grading_mode: 'SELF' });
    await shown(s.lesson, { required: false });
    await hidden(other);
    const data = await detail(s.client, s.lesson);
    assert.deepEqual([data.unavailable_activity_count, data.activities.length], [3, 2]);
    const second = await detail(s.client, other);
    assert.deepEqual([second.unavailable_activity_count, second.activities], [1, []]);
  });

  it('published không đúng bằng true thì cũng là chưa mở', async () => {
    const s = await setup();
    const values = [undefined, null, 'true', 1];
    for (const published of values) await hidden(s.lesson, { published });
    const data = await detail(s.client, s.lesson);
    assert.deepEqual([data.unavailable_activity_count, data.activities.length], [values.length, 0]);
  });

  it('chỉ là một con số: không kèm mã, tên hay ID của hoạt động chưa mở', async () => {
    const s = await setup();
    await shown(s.lesson);
    const secret = await hidden(s.lesson);
    const data = await detail(s.client, s.lesson);
    assert.equal(data.unavailable_activity_count, 1);
    const { activities, progress, unavailable_activity_count: _, ...rest } = data;
    assert.deepEqual(Object.keys(rest).sort(), ['code', 'lesson_id', 'lesson_type', 'page_from', 'page_to', 'sort_order', 'title', 'unit_id'].filter((key) => key in rest));
    assert.ok(!activities.some((item) => item.activity_id === secret.activity_id));
    assert.equal(progress.total_activities, 1);
  });

  it('không tính vào tiến độ: làm hết phần đã mở thì Lesson xong, số đếm giữ nguyên', async () => {
    const s = await setup();
    const activity = await shown(s.lesson);
    await hidden(s.lesson);
    await complete(s.client, activity);
    const data = await detail(s.client, s.lesson);
    assert.deepEqual([data.progress.status, data.progress.percent, data.unavailable_activity_count], ['DONE', 100, 1]);
  });

  it('Unit còn khóa hoặc chưa xuất bản: vẫn 403, không cho biết số đếm', async () => {
    const s = await setup();
    await shown(s.lesson);
    await hidden(s.lesson);
    assert.equal((await detail(s.client, s.lesson)).unavailable_activity_count, 1);
    for (const [overrides, code] of [[{ code: 'U02', number: 2 }, 'UNIT_LOCKED'], [{ code: 'U03', number: 3, is_published: false }, 'UNIT_NOT_PUBLISHED']]) {
      const lesson = await t.make.lesson(await t.make.unit(overrides));
      await hidden(lesson);
      const res = await s.client.get(`/api/lessons/${lesson.lesson_id}`);
      expectError(res, 403, code);
      assertNoLeak(res);
      assert.ok(!res.text.includes('unavailable'));
    }
  });
});
