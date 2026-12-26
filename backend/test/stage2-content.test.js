// Chặng 2: dạng dữ liệu API 5–8, định dạng v0.1 và v2.2, media, quét lộ đáp án (contract mục 4; Q17–Q19).
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, assertNoLeak, canary } = require('./helpers/expect');

const t = useTestServer();
beforeEach(() => t.db.clearData());

// API 8 content của hoạt động không khai báo gì (Đợt 2, B1).
const EMPTY_CONTENT = { widget: null, blocks: [], self_items: [], self_study_note: null, requires_text: false };
const EMPTY_PROGRESS = { status: 'NOT_STARTED', done_activities: 0, total_activities: 0, percent: 0 };

// Unit mở sẵn, một Lesson trống, một học sinh.
async function setup() {
  const unit = await t.make.unit({ code: 'U01' });
  const lesson = await t.make.lesson(unit);
  return { unit, lesson, client: await t.newStudent() };
}
async function open(client, activity) {
  const res = await client.get(`/api/activities/${activity.activity_id}`);
  const data = expectData(res);
  assertNoLeak(res);
  return data;
}
// Tạo một hoạt động với các câu cho trước rồi trả về questions của API 8.
async function questionsOf(specs, options = {}) {
  const s = await setup();
  const activity = await t.make.activity(s.lesson, { ...options, questions: specs });
  return { ...s, activity, questions: (await open(s.client, activity)).questions };
}
const mediaView = ({ media_id, media_type, url, duration_sec }) => ({ media_id, media_type, url, duration_sec });

describe('dạng dữ liệu (so đúng tập khóa và kiểu)', () => {
  it('GET /api/units: đủ trường, không thừa, theo sort_order', async () => {
    const review = await t.make.unit({ code: 'R1', volume: 2, unit_type: 'REVIEW', number: 1, title: '[THỬ] Ôn tập', sort_order: 9, is_published: false });
    const unit = await t.make.unit({ code: 'U01', number: 1, title: '[THỬ] Unit 1', sort_order: 3 });
    const client = await t.newStudent();
    assert.deepEqual(expectData(await client.get('/api/units')), [
      { unit_id: unit.unit_id, code: 'U01', volume: 1, unit_type: 'UNIT', number: 1, title: '[THỬ] Unit 1', sort_order: 3, access: 'OPEN', progress: EMPTY_PROGRESS },
      { unit_id: review.unit_id, code: 'R1', volume: 2, unit_type: 'REVIEW', number: 1, title: '[THỬ] Ôn tập', sort_order: 9, access: 'COMING_SOON', progress: EMPTY_PROGRESS },
    ]);
  });

  it('chưa có Unit nào trả mảng rỗng; Unit chưa có Lesson trả mảng rỗng', async () => {
    const client = await t.newStudent();
    assert.deepEqual(expectData(await client.get('/api/units')), []);
    const unit = await t.make.unit();
    assert.deepEqual(expectData(await client.get(`/api/units/${unit.unit_id}/lessons`)), []);
  });

  it('GET /api/units/:id/lessons: đủ trường, theo sort_order, chỉ Lesson của Unit đó', async () => {
    const unit = await t.make.unit({ code: 'U01' });
    const other = await t.make.unit({ code: 'U02' });
    await t.make.lesson(other);
    const second = await t.make.lesson(unit, { code: 'U01-ACL1', lesson_type: 'ACL1', title: '[THỬ] Bài 2', page_from: 8, page_to: 9, sort_order: 2 });
    const first = await t.make.lesson(unit, { code: 'U01-GS', title: '[THỬ] Bài 1', sort_order: 1 });
    const client = await t.newStudent();
    assert.deepEqual(expectData(await client.get(`/api/units/${unit.unit_id}/lessons`)), [
      { lesson_id: first.lesson_id, unit_id: unit.unit_id, code: 'U01-GS', lesson_type: 'GS', title: '[THỬ] Bài 1', page_from: null, page_to: null, sort_order: 1, progress: EMPTY_PROGRESS },
      { lesson_id: second.lesson_id, unit_id: unit.unit_id, code: 'U01-ACL1', lesson_type: 'ACL1', title: '[THỬ] Bài 2', page_from: 8, page_to: 9, sort_order: 2, progress: EMPTY_PROGRESS },
    ]);
  });

  it('GET /api/lessons/:id: trường Lesson và activities theo sort_order, chưa có câu hỏi', async () => {
    const s = await setup();
    const make = (overrides) => t.make.activity(s.lesson, overrides);
    const last = await make({ code: 'A-NONE', sort_order: 30, grading_mode: 'NONE', required: false, skill: 'VOCAB', instruction: 'Đọc to' });
    const first = await make({ code: 'A-AUTO', sort_order: 10, instruction: 'Chọn đáp án', questions: [t.make.choiceQuestion('A')] });
    const middle = await make({ code: 'A-SELF', sort_order: 20, grading_mode: 'SELF', skill: 'WRITING', instruction: 'Viết đoạn văn' });
    await make({ published: false, sort_order: 15 });
    const res = await s.client.get(`/api/lessons/${s.lesson.lesson_id}`);
    const state = { status: 'NOT_STARTED', percent: 0, latest_score: null, best_score: null };
    assert.deepEqual(expectData(res), {
      lesson_id: s.lesson.lesson_id, unit_id: s.unit.unit_id, code: s.lesson.code, lesson_type: 'GS',
      title: s.lesson.title, page_from: null, page_to: null, sort_order: s.lesson.sort_order,
      progress: { ...EMPTY_PROGRESS, total_activities: 2 },
      unavailable_activity_count: 1,
      activities: [
        { activity_id: first.activity_id, code: 'A-AUTO', sort_order: 10, skill: 'READING', grading_mode: 'AUTO', activity_type: 'MCQ', instruction: 'Chọn đáp án', required: true, ...state },
        { activity_id: middle.activity_id, code: 'A-SELF', sort_order: 20, skill: 'WRITING', grading_mode: 'SELF', activity_type: 'FREE_TEXT', instruction: 'Viết đoạn văn', required: true, ...state },
        { activity_id: last.activity_id, code: 'A-NONE', sort_order: 30, skill: 'VOCAB', grading_mode: 'NONE', activity_type: 'READ_ONLY', instruction: 'Đọc to', required: false, ...state },
      ],
    });
    assertNoLeak(res);
  });

  it('Lesson chưa có hoạt động trả activities rỗng', async () => {
    const s = await setup();
    assert.deepEqual(expectData(await s.client.get(`/api/lessons/${s.lesson.lesson_id}`)).activities, []);
  });

  it('GET /api/activities/:id: đủ trường, câu hỏi theo sort_order', async () => {
    const s = await setup();
    const activity = await t.make.activity(s.lesson, {
      code: 'U01-GS-A02', sort_order: 2, activity_type: 'TRUE_FALSE', instruction: 'Đọc thông báo rồi chọn.',
      content: { blocks: [{ type: 'TEXT', text: 'The dev club meets every Friday in Room 9.' }] },
      questions: [
        t.make.trueFalseQuestion('TRUE', { code: 'Q02', sort_order: 2, prompt: 'The dev club meets in Room 9.', points: 1.5 }),
        t.make.trueFalseQuestion('FALSE', { code: 'Q01', sort_order: 1, prompt: 'The dev club meets on Monday.' }),
      ],
    });
    const [second, first] = activity.questions;
    const input = { type: 'SINGLE_CHOICE', choices: [{ id: 'TRUE', label: 'True' }, { id: 'FALSE', label: 'False' }] };
    assert.deepEqual(await open(s.client, activity), {
      activity_id: activity.activity_id, lesson_id: s.lesson.lesson_id, code: 'U01-GS-A02', sort_order: 2,
      skill: 'READING', grading_mode: 'AUTO', activity_type: 'TRUE_FALSE', instruction: 'Đọc thông báo rồi chọn.',
      required: true, status: 'NOT_STARTED', percent: 0, latest_score: null, best_score: null,
      content: { ...EMPTY_CONTENT, blocks: [{ type: 'TEXT', text: 'The dev club meets every Friday in Room 9.' }] },
      audio: null, media: [],
      questions: [
        { question_id: first.question_id, code: 'Q01', sort_order: 1, prompt: 'The dev club meets on Monday.', points: 1, media_id: null, input },
        { question_id: second.question_id, code: 'Q02', sort_order: 2, prompt: 'The dev club meets in Room 9.', points: 1.5, media_id: null, input },
      ],
      draft: null, self_assessment: null,
    });
  });

  it('SELF và NONE: không câu hỏi, không nháp', async () => {
    const s = await setup();
    for (const grading_mode of ['SELF', 'NONE']) {
      const activity = await t.make.activity(s.lesson, { grading_mode });
      const data = await open(s.client, activity);
      assert.deepEqual([data.questions, data.draft], [[], null]);
      assert.equal(data.grading_mode, grading_mode);
    }
  });
});

describe('kiểu câu hỏi (Q18)', () => {
  const CHOICES = [{ id: 'A', label: 'Alpha' }, { id: 'B', label: 'Beta' }, { id: 'C', label: 'Gamma' }];

  it('v0.1: có choices là SINGLE_CHOICE cho mọi dạng bài, chỉ trả id và label', async () => {
    const s = await setup();
    for (const activity_type of ['MCQ', 'MATCHING', 'CLASSIFICATION']) {
      const activity = await t.make.activity(s.lesson, { activity_type, questions: [t.make.choiceQuestion('B')] });
      const [question] = (await open(s.client, activity)).questions;
      assert.deepEqual(question.input, { type: 'SINGLE_CHOICE', choices: CHOICES });
    }
  });

  it('v0.1: TRUE_FALSE không khai báo choices thì server tự tạo TRUE và FALSE', async () => {
    const { questions } = await questionsOf(
      [t.make.trueFalseQuestion('TRUE', { withChoices: false }), { options_json: null, answers: ['FALSE'] }],
      { activity_type: 'TRUE_FALSE' }
    );
    for (const { input } of questions) {
      assert.deepEqual(input, { type: 'SINGLE_CHOICE', choices: [{ id: 'TRUE', label: 'True' }, { id: 'FALSE', label: 'False' }] });
    }
  });

  it('v0.1: không có choices là TEXT, kể cả options_json NULL; không lộ đáp án', async () => {
    const { questions } = await questionsOf(
      [t.make.textQuestion([canary('text-key'), canary('text-variant')]), { options_json: null, answers: [canary('text-key')] }],
      { activity_type: 'FILL_BLANK' }
    );
    for (const { input } of questions) assert.deepEqual(input, { type: 'TEXT', max_length: 1000 });
  });

  it('v2.2: SINGLE_CHOICE và TEXT', async () => {
    const { questions } = await questionsOf([
      t.make.choiceQuestion('C', { format: 'v2.2' }),
      t.make.textQuestion(canary('text-key'), { format: 'v2.2', input: { max_length: 100 } }),
    ]);
    assert.deepEqual(questions[0].input, { type: 'SINGLE_CHOICE', choices: CHOICES });
    assert.deepEqual(questions[1].input, { type: 'TEXT', max_length: 100 }, 'ô nhập phải dừng đúng chỗ API 10, 11 còn nhận');
  });

  it('v2.2: MULTI_CHOICE và MULTI_FIELD trả đúng type, chỉ id và label', async () => {
    const { questions } = await questionsOf([
      t.make.multiChoiceQuestion(['A', 'C']),
      t.make.multiFieldQuestion({ F01: canary('field-key'), F02: canary('field-key') }),
    ]);
    assert.equal(questions[0].input.type, 'MULTI_CHOICE');
    assert.deepEqual(questions[0].input.choices, CHOICES);
    assert.equal(questions[1].input.type, 'MULTI_FIELD');
    assert.deepEqual(questions[1].input.fields, [{ id: 'F01', label: 'Ô F01' }, { id: 'F02', label: 'Ô F02' }]);
  });
});

describe('nội dung hiển thị', () => {
  it('trả widget; blocks giữ thứ tự, bỏ khóa riêng tư ở mọi cấp', async () => {
    const s = await setup();
    const secret = () => ({
      source_ref: { page: canary('block') }, transcript: canary('block'), script: canary('block'), alt: canary('block'),
      model: canary('block'), sample: canary('block'), answer: canary('block'), khoa_la: canary('block'),
    });
    const activity = await t.make.activity(s.lesson, {
      content: {
        widget: 'READING_CARD',
        blocks: [
          { type: 'TEXT', text: 'Đoạn một', ...secret() },
          { type: 'GROUP', ...secret(), items: [{ text: 'Mục', ...secret(), items: [{ label: 'Mục con', ...secret() }] }], data: { sau: secret() } },
          { type: 'TEXT', text: 'Đoạn hai' },
        ],
      },
    });
    const { content } = await open(s.client, activity);
    assert.deepEqual(Object.keys(content).sort(), Object.keys(EMPTY_CONTENT).sort());
    assert.equal(content.widget, 'READING_CARD');
    assert.deepEqual(content.blocks, [
      { type: 'TEXT', text: 'Đoạn một' },
      { type: 'GROUP', items: [{ text: 'Mục', items: [{ label: 'Mục con' }] }] },
      { type: 'TEXT', text: 'Đoạn hai' },
    ]);
  });

  it('giữ đủ các khóa hiển thị được phép trong blocks (Q40)', async () => {
    const s = await setup();
    const blocks = [
      { type: 'DIALOGUE', title: 'Ở câu lạc bộ', lines: [{ speaker: 'An', text: 'Chào bạn!' }, { speaker: 'Bình', text: 'Chào An!' }] },
      { type: 'TABLE', caption: 'Lịch sinh hoạt', headers: ['Thứ', 'Phòng'], rows: [['Hai', 9], ['Ba', null]] },
      { type: 'LIST', items: ['một', { id: 'M2', label: 'hai', text: 'ba' }, true] },
    ];
    const activity = await t.make.activity(s.lesson, { content: { blocks } });
    assert.deepEqual((await open(s.client, activity)).content.blocks, blocks);
  });

  it('media_id trong blocks chỉ còn khi media được phép xem (Q40)', async () => {
    const s = await setup();
    const [shown, hidden] = [await t.make.media(), await t.make.media()];
    const activity = await t.make.activity(s.lesson, {
      content: {
        media_refs: [
          { media_id: shown.media_id, role: 'ILLUSTRATION', required: true, visibility: 'BEFORE_SUBMIT' },
          { media_id: hidden.media_id, role: 'ILLUSTRATION', required: true, visibility: 'AFTER_SUBMIT' },
        ],
        blocks: [shown.media_id, hidden.media_id, 99999999].map((media_id) => ({ type: 'IMAGE', caption: 'Hình', media_id })),
      },
    });
    const image = { type: 'IMAGE', caption: 'Hình' };
    assert.deepEqual((await open(s.client, activity)).content.blocks, [{ ...image, media_id: shown.media_id }, image, image]);
  });

  it('content_json tối thiểu, không có blocks và media_refs, vẫn mở được', async () => {
    const s = await setup();
    const activity = await t.make.activity(s.lesson, { content_json: { published: true } });
    const data = await open(s.client, activity);
    assert.deepEqual([data.content, data.media, data.audio, data.required], [EMPTY_CONTENT, [], null, false]);
  });
});

describe('audio và media (Q17)', () => {
  it('audio_id trả đủ bốn trường, duration_sec là số', async () => {
    const s = await setup();
    const audio = await t.make.media({ media_type: 'AUDIO', duration_sec: 12.5 });
    const data = await open(s.client, await t.make.activity(s.lesson, { audio_id: audio.media_id }));
    assert.deepEqual(data.audio, mediaView(audio));
  });

  it('v0.1: media_refs là mảng id, giữ đúng thứ tự', async () => {
    const s = await setup();
    const [a, b] = [await t.make.media(), await t.make.media({ media_type: 'AUDIO', duration_sec: 3 })];
    const data = await open(s.client, await t.make.activity(s.lesson, { content: { media_refs: [b.media_id, a.media_id] } }));
    assert.deepEqual(data.media, [mediaView(b), mediaView(a)]);
  });

  it('v2.2: chỉ trả media BEFORE_SUBMIT hoặc không khai báo visibility', async () => {
    const s = await setup();
    const cases = ['BEFORE_SUBMIT', 'AFTER_SUBMIT', undefined, 'AFTER_PREDICTION_SAVED', 'GIA_TRI_LA'];
    const items = [];
    for (const visibility of cases) items.push({ media: await t.make.media(), visibility });
    const activity = await t.make.activity(s.lesson, {
      content: { media_refs: items.map(({ media, visibility }) => ({ media_id: media.media_id, role: 'ILLUSTRATION', required: true, visibility })) },
    });
    const res = await s.client.get(`/api/activities/${activity.activity_id}`);
    assertNoLeak(res);
    assert.deepEqual(expectData(res).media, [mediaView(items[0].media), mediaView(items[2].media)]);
    for (const index of [1, 3, 4]) assert.ok(!res.text.includes(`"${items[index].media.url}"`), `lộ URL của media ${cases[index]}`);
  });

  it('audio_id bị đánh dấu AFTER_SUBMIT trong media_refs thì không trả trước khi nộp', async () => {
    const s = await setup();
    const audio = await t.make.media({ media_type: 'AUDIO', duration_sec: 9 });
    const activity = await t.make.activity(s.lesson, {
      audio_id: audio.media_id,
      content: { media_refs: [{ media_id: audio.media_id, role: 'AUDIO', required: true, visibility: 'AFTER_SUBMIT' }] },
    });
    const data = await open(s.client, activity);
    assert.deepEqual([data.audio, data.media], [null, []]);
  });

  it('hình của câu hỏi: media_id là số và có trong media', async () => {
    const s = await setup();
    const image = await t.make.media();
    const activity = await t.make.activity(s.lesson, {
      content: { media_refs: [{ media_id: image.media_id, role: 'QUESTION_IMAGE', required: true, visibility: 'BEFORE_SUBMIT' }] },
      questions: [t.make.choiceQuestion('A', { format: 'v2.2', options: { media_id: image.media_id } })],
    });
    const data = await open(s.client, activity);
    assert.equal(data.questions[0].media_id, image.media_id);
    assert.deepEqual(data.media, [mediaView(image)]);
  });

  it('media chỉ nhắc ở câu hoặc khối, không khai báo trong media_refs, vẫn trả một lần (Q47)', async () => {
    const s = await setup();
    const [inQuestion, inBlock, inNested, everywhere] = [await t.make.media(), await t.make.media(), await t.make.media(), await t.make.media()];
    const activity = await t.make.activity(s.lesson, {
      content: {
        media_refs: [everywhere.media_id],
        blocks: [
          { type: 'IMAGE', media_id: inBlock.media_id },
          { type: 'GROUP', items: [{ type: 'IMAGE', media_id: inNested.media_id }] },
          { type: 'IMAGE', media_id: everywhere.media_id },
        ],
      },
      questions: [inQuestion, everywhere].map((image) => t.make.choiceQuestion('A', { options: { media_id: image.media_id } })),
    });
    const data = await open(s.client, activity);
    // Quyết định không nói thứ tự, nên so theo media_id.
    const byId = [...data.media].sort((x, y) => x.media_id - y.media_id);
    assert.deepEqual(byId, [inQuestion, inBlock, inNested, everywhere].map(mediaView));
    assert.deepEqual(data.questions.map((question) => question.media_id), [inQuestion.media_id, everywhere.media_id]);
    assert.deepEqual(data.content.blocks, activity.content_json.blocks);
  });

  it('media nhắc ở câu hoặc khối nhưng bị ẩn trong media_refs thì không trả (Q17, Q40, Q47)', async () => {
    const s = await setup();
    const [inQuestion, inBlock] = [await t.make.media(), await t.make.media()];
    const activity = await t.make.activity(s.lesson, {
      content: {
        media_refs: [inQuestion, inBlock].map(({ media_id }) => ({ media_id, role: 'ILLUSTRATION', required: true, visibility: 'AFTER_SUBMIT' })),
        blocks: [{ type: 'IMAGE', caption: 'Hình', media_id: inBlock.media_id }],
      },
      questions: [t.make.choiceQuestion('A', { options: { media_id: inQuestion.media_id } })],
    });
    const res = await s.client.get(`/api/activities/${activity.activity_id}`);
    const data = expectData(res);
    assert.deepEqual(data.media, []);
    assert.deepEqual(data.content.blocks, [{ type: 'IMAGE', caption: 'Hình' }]);
    assert.equal(data.questions[0].media_id, null);
    for (const { url } of [inQuestion, inBlock]) assert.ok(!res.text.includes(`"${url}"`), 'lộ URL của media bị ẩn');
  });
});

describe('không lộ đáp án', () => {
  it('API 5–8 không lộ gì ở mọi trạng thái: chưa làm, đang nháp, đã nộp', async () => {
    const s = await setup();
    const activity = await t.make.activity(s.lesson, {
      audio_id: (await t.make.media({ media_type: 'AUDIO' })).media_id,
      questions: [
        t.make.choiceQuestion('A'),
        t.make.choiceQuestion('B', { format: 'v2.2' }),
        t.make.textQuestion([canary('key'), canary('variant')], { format: 'v2.2' }),
        t.make.multiChoiceQuestion(['A', 'B']),
        t.make.multiFieldQuestion({ F01: canary('key') }),
      ],
    });
    const scan = async () => {
      for (const url of ['/api/units', `/api/units/${s.unit.unit_id}/lessons`, `/api/lessons/${s.lesson.lesson_id}`, `/api/activities/${activity.activity_id}`]) {
        const res = await s.client.get(url);
        expectData(res);
        assertNoLeak(res);
      }
    };
    await scan();
    await t.make.attempt(s.client.student, activity, { answers: ['A', 'A', 'chữ'] });
    await scan();
    await t.make.attempt(s.client.student, activity, { answers: ['A', 'B', 'chữ'], submitted: true, score: 40 });
    await scan();
  });

  it('mọi response của file này không chứa giá trị canh gác và đều no-store', () => {
    assert.ok(t.journal.length > 20);
    for (const res of t.journal) {
      assertNoLeak(res);
      assert.match(res.headers.get('cache-control') ?? '', /no-store/, `${res.method} ${res.path}`);
    }
  });
});
