// Đợt 2: trường mới của API 8 (B1): self_items, self_study_note, requires_text, CONTEXT_REF, self_assessment.
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, assertNoLeak, canary } = require('./helpers/expect');
const { createExtras, urls } = require('./helpers/extra');

const t = useTestServer();
const x = createExtras(t);
beforeEach(() => t.db.clearData());

async function setup() {
  const unit = await t.make.unit({ code: 'U01' });
  return { unit, lesson: await t.make.lesson(unit), client: await t.newStudent() };
}
async function view(client, activity) {
  const res = await client.get(urls.activity(activity));
  const data = expectData(res);
  assertNoLeak(res);
  return data;
}
const text = (value) => ({ type: 'TEXT', text: value });

describe('phần tự làm', () => {
  it('SELF: trả self_items chỉ có code và prompt, self_study_note, requires_text', async () => {
    const s = await setup();
    const activity = await x.self(s.lesson, {
      labels: false,
      content: {
        completion: { requires_text: true, rule: canary('completion') },
        self_study_note: 'Em đọc to rồi tự ghi âm nhé.',
        self_items: ['Ask about the room.', 'Answer your friend.'].map((prompt, index) => ({
          code: `U01-A01-S0${index + 1}`, prompt, input: { type: 'TEXT' }, model: canary('model'), sample: canary('sample'),
          source_ref: canary('source'), notes: canary('notes'), khoa_la: canary('la'),
        })),
      },
    });
    const { content } = await view(s.client, activity);
    assert.deepEqual(Object.keys(content).sort(), ['blocks', 'requires_text', 'self_items', 'self_study_note', 'widget']);
    assert.deepEqual([content.requires_text, content.self_study_note], [true, 'Em đọc to rồi tự ghi âm nhé.']);
    assert.deepEqual(content.self_items, [
      { code: 'U01-A01-S01', prompt: 'Ask about the room.' }, { code: 'U01-A01-S02', prompt: 'Answer your friend.' },
    ]);
  });

  it('AUTO, SELF, NONE không khai báo thì trả giá trị mặc định', async () => {
    const s = await setup();
    for (const grading_mode of ['AUTO', 'SELF', 'NONE']) {
      const { content } = await view(s.client, await t.make.activity(s.lesson, { grading_mode, questions: grading_mode === 'AUTO' ? [t.make.choiceQuestion('A')] : [] }));
      assert.deepEqual([content.self_items, content.self_study_note, content.requires_text], [[], null, false], grading_mode);
    }
  });

  it('dữ liệu sai kiểu thì bỏ qua, không làm hỏng cả hoạt động', async () => {
    const s = await setup();
    for (const [self_items, self_study_note, requires_text] of [['chữ', 5, 'true'], [{ code: 'S1' }, ['ghi chú'], 1], [[null, 'S1', 7], null, null]]) {
      const { content } = await view(s.client, await x.self(s.lesson, { content: { self_items, self_study_note, completion: { requires_text } } }));
      assert.deepEqual([content.self_items, content.self_study_note, content.requires_text], [[], null, false]);
    }
  });

  it('requires_text chỉ đọc trong completion; completion hỏng thì coi như không bắt buộc viết', async () => {
    const s = await setup();
    for (const content of [{ requires_text: true }, { requires_text: true, completion: { requires_text: false } }, { completion: null }, { completion: 'chữ' }, { completion: [true] }]) {
      assert.equal((await view(s.client, await x.self(s.lesson, { content }))).content.requires_text, false, JSON.stringify(content));
    }
  });

  it('chưa làm thì self_assessment là null, và không lộ checklist trước khi xác nhận', async () => {
    const s = await setup();
    const activity = await x.self(s.lesson, { checklist: ['C01'], labels: false });
    const res = await s.client.get(urls.activity(activity));
    assertNoLeak(res);
    assert.equal(expectData(res).self_assessment, null);
  });
});

describe('CONTEXT_REF', () => {
  const ref = (source) => ({ type: 'CONTEXT_REF', activity_code: source.code, note: canary('ref-note') });

  it('thay bằng nội dung đã lọc của bài gốc, giữ đúng vị trí', async () => {
    const s = await setup();
    const source = await t.make.activity(s.lesson, {
      instruction: 'Đọc hội thoại.',
      questions: [t.make.textQuestion(canary('source-key'))],
      content: { blocks: [{ type: 'DIALOGUE', lines: [{ speaker: 'An', text: 'Chào bạn!', answer: canary('line') }], transcript: canary('block') }, text('Hết bài.')] },
    });
    const activity = await t.make.activity(s.lesson, { content: { blocks: [text('Trước'), ref(source), text('Sau')] } });
    const { content } = await view(s.client, activity);
    assert.deepEqual(content.blocks, [
      text('Trước'),
      {
        type: 'CONTEXT_REF', activity_id: source.activity_id, title: 'Đọc hội thoại.',
        blocks: [{ type: 'DIALOGUE', lines: [{ speaker: 'An', text: 'Chào bạn!' }] }, text('Hết bài.')],
      },
      text('Sau'),
    ]);
  });

  it('dùng được bài gốc ở Lesson khác và loại SELF, NONE', async () => {
    const s = await setup();
    const other = await t.make.lesson(s.unit);
    for (const grading_mode of ['SELF', 'NONE']) {
      const source = await t.make.activity(s.lesson, { grading_mode, content: { blocks: [text(grading_mode)] } });
      const { content } = await view(s.client, await t.make.activity(other, { content: { blocks: [ref(source)] } }));
      assert.deepEqual(content.blocks.map((block) => [block.activity_id, block.blocks]), [[source.activity_id, [text(grading_mode)]]]);
    }
  });

  it('bài gốc chưa xuất bản hoặc không có thì bỏ block', async () => {
    const s = await setup();
    const hidden = await t.make.activity(s.lesson, { published: false, instruction: canary('hidden'), content: { blocks: [text(canary('hidden'))] } });
    const blocks = [ref(hidden), ref({ code: 'KHONG-CO' }), { type: 'CONTEXT_REF' }, { type: 'CONTEXT_REF', activity_code: 5 }, text('Còn lại')];
    const { content } = await view(s.client, await t.make.activity(s.lesson, { content: { blocks } }));
    assert.deepEqual(content.blocks, [text('Còn lại')]);
  });

  it('hình của bài gốc: bị ẩn ở bài gốc thì vẫn ẩn, được xem thì có trong media', async () => {
    const s = await setup();
    const [shown, hidden] = [await t.make.media(), await t.make.media()];
    const source = await t.make.activity(s.lesson, {
      content: {
        media_refs: [{ media_id: shown.media_id, visibility: 'BEFORE_SUBMIT' }, { media_id: hidden.media_id, visibility: 'AFTER_SUBMIT' }],
        blocks: [shown, hidden].map(({ media_id }) => ({ type: 'IMAGE', caption: 'Hình', media_id })),
      },
    });
    const activity = await t.make.activity(s.lesson, { content: { blocks: [ref(source)] } });
    const data = await view(s.client, activity);
    assert.deepEqual(data.content.blocks[0].blocks, [{ type: 'IMAGE', caption: 'Hình', media_id: shown.media_id }, { type: 'IMAGE', caption: 'Hình' }]);
    assert.deepEqual(data.media.map((item) => item.media_id), [shown.media_id], 'frontend cần url của hình đang hiện');
  });

  it('bài gốc lại dẫn sang bài khác thì chỉ lấy phần của chính nó', async () => {
    const s = await setup();
    const first = await t.make.activity(s.lesson, { content: { blocks: [text('Một')] } });
    const second = await t.make.activity(s.lesson, { content: { blocks: [ref(first), text('Hai')] } });
    const { content } = await view(s.client, await t.make.activity(s.lesson, { content: { blocks: [ref(second)] } }));
    assert.deepEqual(content.blocks.map((block) => [block.activity_id, block.blocks]), [[second.activity_id, [text('Hai')]]]);
  });

  it('hai bài trỏ vòng vào nhau vẫn mở được', async () => {
    const s = await setup();
    const first = await t.make.activity(s.lesson, { content: { blocks: [text('Một')] } });
    const second = await t.make.activity(s.lesson, { content: { blocks: [text('Hai'), ref(first)] } });
    await t.db.query('UPDATE activity SET content_json = JSON_SET(content_json, "$.blocks", CAST(? AS JSON)) WHERE activity_id = ?', [
      JSON.stringify([text('Một'), ref(second), ref(first)]), first.activity_id,
    ]);
    for (const activity of [first, second]) {
      const { content } = await view(s.client, activity);
      assert.equal(content.blocks[0].type, 'TEXT');
    }
  });
});
