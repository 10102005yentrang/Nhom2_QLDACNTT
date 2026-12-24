// Bài mẫu của bài SELF: chỉ thấy sau khi xác nhận.
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData } = require('./helpers/expect');
const { createExtras, putSelf, viewActivity } = require('./helpers/extra');

const t = useTestServer();
const x = createExtras(t);
beforeEach(() => t.db.clearData());
const TEXT = 'zebra-bai-mau';

describe('bài mẫu', () => {
  it('không lộ trước khi xác nhận, kể cả qua bài khác dẫn lại; xác nhận xong thì có', async () => {
    const unit = await t.make.unit({ code: 'U01', number: 1 });
    const lesson = await t.make.lesson(unit);
    const self_samples = [{ item_code: 'S01', text: TEXT, source_ref: 'zebra-nguon' }, { item_code: 'S02', text: null }];
    const activity = await x.self(lesson, { checklist: ['C01'], content: { self_samples, self_items: [{ code: 'S01', prompt: 'Write.' }] } });
    const other = await x.self(lesson, { content: { blocks: [{ type: 'CONTEXT_REF', activity_code: activity.code }] } });
    const client = await t.newStudent();
    const body = { text_answer: 'Hi.', checklist: [], confirmed: false };

    const before = [await viewActivity(client, activity), await viewActivity(client, other), expectData(await putSelf(client, activity, body))];
    assert.ok(!JSON.stringify(before).includes('zebra'), 'bài mẫu lộ trước khi xác nhận');

    const after = expectData(await putSelf(client, activity, { ...body, confirmed: true }));
    assert.deepEqual(after.post_submit.sample, [{ code: 'S01', text: TEXT }]);
    const view = await viewActivity(client, activity);
    assert.deepEqual(view.self_assessment.post_submit.sample, after.post_submit.sample);
    assert.ok(!JSON.stringify(view.content).includes('zebra'));
    assert.ok(!JSON.stringify(view).includes('zebra-nguon'));
  });
});
