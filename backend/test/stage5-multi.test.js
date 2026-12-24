// Đợt 2: câu MULTI_CHOICE và MULTI_FIELD qua API 8–11 (contract mục 4, 5, 7; B6, B7, B14).
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError, assertNoLeak, canary } = require('./helpers/expect');
const { urls, answersFor, openRaw, saveRaw, submitRaw, open, save, submit, complete, attemptState } = require('./helpers/flow');
const { createExtras, viewActivity, accessOf } = require('./helpers/extra');

const t = useTestServer();
const x = createExtras(t);
beforeEach(() => t.db.clearData());

async function setup(questions) {
  const unit = await t.make.unit({ code: 'U01', number: 1 });
  const lesson = await t.make.lesson(unit);
  const activity = await t.make.activity(lesson, { questions });
  return { unit, lesson, activity, client: await t.newStudent() };
}
const storedValues = async (id) => (await attemptState(t.db, id)).answers.map((row) => row.given_value).filter((value) => value !== null);
const verdicts = (data) => data.results.map((item) => item.is_correct);

describe('lưu nháp', () => {
  it('MULTI_CHOICE: nhận mảng theo thứ tự bất kỳ, lưu và trả mảng đã sắp xếp', async () => {
    const s = await setup([x.multiChoice(['A', 'C'])]);
    const id = await open(s.client, s.activity);
    assert.deepEqual(await save(s.client, id, s.activity, [['C', 'A']]), { attempt_id: id, answered: 1, total: 1, percent: 100 });
    assert.deepEqual(await storedValues(id), ['["A","C"]']);
    const answers = answersFor(s.activity, [['A', 'C']]);
    assert.deepEqual((await viewActivity(s.client, s.activity)).draft, { attempt_id: id, answers });
    assert.deepEqual(expectData(await openRaw(s.client, s.activity)).answers, answers);
    await save(s.client, id, s.activity, [[]]);
    assert.deepEqual((await viewActivity(s.client, s.activity)).draft.answers, []);
  });

  it('MULTI_FIELD: thiếu ô vẫn lưu phần đã điền, nhưng chưa tính là đã trả lời', async () => {
    const s = await setup([x.multiField({ F01: 'is', F02: 'are' }), t.make.choiceQuestion('A')]);
    const id = await open(s.client, s.activity);
    const check = async (value, kept, answered) => {
      assert.deepEqual(await save(s.client, id, s.activity, [value]), { attempt_id: id, answered, total: 2, percent: answered * 50 });
      const view = await viewActivity(s.client, s.activity);
      assert.deepEqual(view.draft.answers, answersFor(s.activity, [kept]));
      assert.deepEqual([view.status, view.percent], ['IN_PROGRESS', answered * 50], 'percent ở API 8 phải khớp API 10');
      assert.deepEqual(expectData(await openRaw(s.client, s.activity)).answers, answersFor(s.activity, [kept]));
    };
    await check({ F01: 'is' }, { F01: 'is' }, 0);
    await check({ F01: 'is', F02: '  \t' }, { F01: 'is' }, 0);
    await check({ F02: 'are', F01: 'is' }, { F01: 'is', F02: 'are' }, 1);
    await check({ F02: 'are' }, { F02: 'are' }, 0);
    await check({ F01: '', F02: ' ' }, undefined, 0);
    await check({ F01: 'is' }, { F01: 'is' }, 0);
    await check(null, undefined, 0);
  });

  it('MULTI_FIELD: giữ nguyên chữ học sinh gõ', async () => {
    const s = await setup([x.multiField({ F01: 'is', F02: 'are' })]);
    const id = await open(s.client, s.activity);
    const value = { F01: '  IS  ', F02: 'bút "chì" \\'.normalize('NFD') };
    await save(s.client, id, s.activity, [value]);
    assert.deepEqual((await storedValues(id)).map((text) => JSON.parse(text)), [value]);
    assert.deepEqual((await viewActivity(s.client, s.activity)).draft.answers[0].value, value);
  });

  it('MULTI_FIELD: mỗi ô nhận tới 1000 ký tự', async () => {
    const s = await setup([x.multiField({ F01: 'is', F02: 'are' })]);
    const id = await open(s.client, s.activity);
    const value = { F01: 'ế'.repeat(1000), F02: '😀'.repeat(1000) };
    await save(s.client, id, s.activity, [value]);
    assert.deepEqual((await viewActivity(s.client, s.activity)).draft.answers[0].value, value);
  });

  it('giá trị sai dạng trả INVALID_ANSWER và không lưu câu nào', async () => {
    const s = await setup([x.multiChoice(['A', 'C']), x.multiField({ F01: canary('field-key'), F02: canary('field-key') }), t.make.choiceQuestion('A')]);
    const id = await open(s.client, s.activity);
    await save(s.client, id, s.activity, [['B'], { F01: 'giữ' }, 'B']);
    const before = await attemptState(t.db, id);
    const long = 'a'.repeat(1001); // giới hạn mặc định của chữ học sinh gõ (Q20)
    const bad = [
      ...[['A', 'A'], ['A', 'D'], ['a'], ['Alpha'], [' A'], [1], [null], [['A']], [{ id: 'A' }], 'A', '["A"]', 5, true, { A: true }, { 0: 'A' }].map((value) => [value]),
      ...[{ F09: 'is' }, { F01: 'is', F09: '' }, { f01: 'is' }, { F01: 5 }, { F01: true }, { F01: ['is'] }, { F01: { text: 'is' } }, { F01: long }, { constructor: 'x' }, ['is'], 'is', '{"F01":"is"}', 5, true].map((value) => [undefined, value]),
    ];
    for (const values of bad) {
      const res = await saveRaw(s.client, id, answersFor(s.activity, [...values, ...Array(2 - values.length).fill(undefined), 'A']));
      expectError(res, 400, 'INVALID_ANSWER');
      assertNoLeak(res);
      assert.deepEqual(await attemptState(t.db, id), before, JSON.stringify(values).slice(0, 80));
    }
    const lone = `{"answers":[{"question_id":${s.activity.questions[1].question_id},"value":{"F01":"\\ud800"}}]}`;
    expectError(await s.client.request('PUT', urls.save(id), { raw: lone }), 400, 'INVALID_ANSWER');
    assert.deepEqual(await attemptState(t.db, id), before);
  });
});

describe('chấm điểm', () => {
  it('MULTI_CHOICE: đúng khi chọn đủ và chỉ những mục đúng, không có điểm từng phần', async () => {
    const values = [['A', 'C'], ['C', 'A'], ['A'], ['A', 'B', 'C'], ['B'], []];
    const s = await setup(values.map(() => x.multiChoice(['A', 'C'])));
    const data = await complete(s.client, s.activity, values);
    assert.deepEqual(verdicts(data), [true, true, false, false, false, false]);
    assert.deepEqual(data.results.map((item) => item.value), [['A', 'C'], ['A', 'C'], ['A'], ['A', 'B', 'C'], ['B'], null]);
    for (const item of data.results) assert.deepEqual(item.correct_value, ['A', 'C']);
    assert.deepEqual([data.score, data.correct, data.answered, data.total], [33.33, 2, 5, 6]);
  });

  it('MULTI_FIELD: đúng khi mọi ô đúng, bỏ qua hoa thường và khoảng trắng thừa', async () => {
    const key = { F01: 'is', F02: 'bút chì' };
    const values = [
      { F01: 'is', F02: 'bút chì' }, { F02: ' BÚT   CHÌ ', F01: 'Is' }, { F01: 'is', F02: 'bút chì'.normalize('NFD') },
      { F01: 'is', F02: 'but chi' }, { F01: 'bút chì', F02: 'is' }, { F01: 'are', F02: 'bút chì' },
    ];
    const s = await setup(values.map(() => x.multiField(key)));
    const data = await complete(s.client, s.activity, values);
    assert.deepEqual(verdicts(data), [true, true, true, false, false, false]);
    assert.deepEqual(data.results.map((item) => item.value), values);
    for (const item of data.results) assert.deepEqual(item.correct_value, key);
    assert.deepEqual([data.score, data.activity.status], [50, 'DONE']);
  });

  it('nhiều đáp án được nhận: khớp trọn một đáp án, không ghép hai đáp án', async () => {
    const field = () => x.multiField({ F01: 'is', F02: 'are' }, { F01: 'was', F02: 'were' });
    const s = await setup([field(), field(), x.multiChoice(['A', 'B'], ['C'])]);
    const data = await complete(s.client, s.activity, [{ F01: 'was', F02: 'were' }, { F01: 'is', F02: 'were' }, ['C']]);
    assert.deepEqual(verdicts(data), [true, false, true]);
    assert.deepEqual(data.results.map((item) => item.correct_value), [{ F01: 'is', F02: 'are' }, { F01: 'is', F02: 'are' }, ['A', 'B']]);
  });

  it('nộp MULTI_FIELD thiếu ô: tính sai, là câu trống, hoạt động chưa DONE và chưa mở Unit sau', async () => {
    const s = await setup([x.multiField({ F01: 'is', F02: 'are' }), t.make.choiceQuestion('A')]);
    await t.make.simpleUnit({ code: 'U02', number: 2 });
    const data = await complete(s.client, s.activity, [{ F01: 'is' }, 'A']);
    assert.deepEqual(verdicts(data), [false, true]);
    assert.deepEqual(data.results[0].value, { F01: 'is' }, 'trả phần em đã điền');
    assert.deepEqual([data.score, data.answered, data.total, data.unlocked_unit_id], [50, 1, 2, null]);
    assert.deepEqual([data.activity.status, data.activity.percent], ['IN_PROGRESS', 50]);
    const view = await viewActivity(s.client, s.activity);
    assert.deepEqual([view.status, view.percent], ['IN_PROGRESS', 50]);
    assert.equal((await accessOf(s.client)).U02, 'LOCKED');
    const full = await complete(s.client, s.activity, [{ F01: 'x', F02: 'y' }, 'B']);
    assert.deepEqual([full.score, full.answered, full.activity.status], [0, 2, 'DONE']);
    assert.equal((await accessOf(s.client)).U02, 'OPEN');
  });

  it('nộp không body thì chấm phần đã lưu nháp; nộp lại trả đúng kết quả cũ', async () => {
    const s = await setup([x.multiChoice(['A', 'B']), x.multiField({ F01: 'is', F02: 'are' })]);
    const id = await open(s.client, s.activity);
    await save(s.client, id, s.activity, [['B', 'A'], { F01: 'IS', F02: 'are' }]);
    const first = await submit(s.client, id);
    assert.deepEqual([verdicts(first), first.score], [[true, true], 100]);
    assert.deepEqual(first.results.map((item) => item.value), [['A', 'B'], { F01: 'IS', F02: 'are' }]);
    const again = await submit(s.client, id, s.activity, [['C'], {}]);
    assert.deepEqual(again, first);
  });

  it('hai request nộp đồng thời với nội dung khác nhau chỉ ra một kết quả', async () => {
    const s = await setup([x.multiChoice(['A', 'B']), x.multiField({ F01: 'is' })]);
    const id = await open(s.client, s.activity);
    const bodies = [[['A', 'B'], { F01: 'is' }], [['C'], { F01: 'are' }]];
    const [one, two] = (await Promise.all(bodies.map((values) => submitRaw(s.client, id, answersFor(s.activity, values))))).map((res) => expectData(res));
    assert.deepEqual(one.results, two.results);
    assert.ok([0, 100].includes(one.score), `điểm trộn hai bài làm: ${one.score}`);
  });
});

it('trước khi nộp không response nào chứa đáp án', () => {
  const before = t.journal.filter((res) => !res.path.endsWith('/submit'));
  assert.ok(before.length > 10);
  for (const res of before) assertNoLeak(res);
});
