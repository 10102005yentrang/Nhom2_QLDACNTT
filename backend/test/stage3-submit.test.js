// Chặng 3: API 11 nộp và chấm (contract mục 5, 7; Q15, Q16, Q20–Q26).
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError, assertNoLeak, canary } = require('./helpers/expect');
const { urls, answersFor, saveRaw, submitRaw, open, save, submit, complete, attemptState } = require('./helpers/flow');

const t = useTestServer();
beforeEach(() => t.db.clearData());

const choices = (n) => Array.from({ length: n }, () => t.make.choiceQuestion('A'));

async function setup(specs = choices(2), options = {}) {
  const unit = await t.make.unit({ code: 'U01' });
  const lesson = await t.make.lesson(unit);
  const activity = await t.make.activity(lesson, { ...options, questions: specs });
  return { unit, lesson, activity, client: await t.newStudent() };
}
// Phần kết quả gắn với lượt làm, không đổi theo thời gian.
const frozen = ({ activity: _a, lesson_progress: _l, unlocked_unit_id: _u, ...rest }) => rest;
const accessOf = async (client) =>
  Object.fromEntries(expectData(await client.get('/api/units')).map((unit) => [unit.code, unit.access]));

describe('kết quả nộp bài', () => {
  it('đúng dạng contract, chấm đúng/sai từng câu theo sort_order', async () => {
    const s = await setup([
      t.make.trueFalseQuestion('TRUE', { sort_order: 2 }),
      t.make.trueFalseQuestion('FALSE', { sort_order: 1 }),
    ]);
    await t.make.activity(s.lesson, { questions: choices(1) });
    const [second, first] = s.activity.questions;
    const id = await open(s.client, s.activity);
    const data = await submit(s.client, id, s.activity, ['FALSE', 'FALSE']);
    assert.match(data.submitted_at, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/);
    assert.ok(Math.abs(Date.parse(data.submitted_at) - Date.now()) < 60_000);
    assert.deepEqual(data, {
      attempt_id: id, activity_id: s.activity.activity_id, status: 'SUBMITTED', submitted_at: data.submitted_at,
      score: 50, max_score: 100, correct: 1, answered: 2, total: 2,
      results: [
        { question_id: first.question_id, value: 'FALSE', is_correct: true, correct_value: 'FALSE' },
        { question_id: second.question_id, value: 'FALSE', is_correct: false, correct_value: 'TRUE' },
      ],
      activity: { status: 'DONE', percent: 100, latest_score: 50, best_score: 50 },
      lesson_progress: { status: 'IN_PROGRESS', done_activities: 1, total_activities: 2, percent: 50 },
      unlocked_unit_id: null,
    });
    const { attempt, answers } = await attemptState(t.db, id);
    assert.deepEqual([attempt.status, Number(attempt.score), Number(attempt.max_score)], ['SUBMITTED', 50, 100]);
    assert.equal(Math.floor(attempt.submitted_at / 1000), Math.floor(Date.parse(data.submitted_at) / 1000));
    assert.equal(answers.length, 2);
  });

  it('10 câu đồng trọng số, đúng 6 được 60 điểm (FR-07)', async () => {
    const s = await setup(choices(10));
    const data = await complete(s.client, s.activity, [...Array(6).fill('A'), ...Array(4).fill('B')]);
    assert.deepEqual([data.score, data.correct, data.answered, data.total], [60, 6, 10, 10]);
    assert.equal(data.activity.status, 'DONE');
  });

  it('trả lời 8/10, đúng 6: 60 điểm, 80%, chưa DONE; ghi dòng cho cả câu trống (SRS mục 4, Q16)', async () => {
    const s = await setup(choices(10));
    const data = await complete(s.client, s.activity, [...Array(6).fill('A'), 'B', 'B', undefined, '']);
    assert.deepEqual([data.score, data.correct, data.answered, data.total], [60, 6, 8, 10]);
    assert.deepEqual(data.activity, { status: 'IN_PROGRESS', percent: 80, latest_score: 60, best_score: 60 });
    assert.deepEqual(data.lesson_progress, { status: 'IN_PROGRESS', done_activities: 0, total_activities: 1, percent: 0 });
    for (const result of data.results.slice(8)) {
      assert.deepEqual([result.value, result.is_correct, result.correct_value], [null, false, 'A']);
    }
    const { answers } = await attemptState(t.db, data.attempt_id);
    assert.equal(answers.length, 10);
    assert.deepEqual(answers.slice(8).map((row) => [row.given_value, Boolean(row.is_correct), row.is_correct === null]), [[null, false, false], [null, false, false]]);
  });

  it('nộp lượt trống: 0 điểm, 0%, không DONE', async () => {
    const s = await setup();
    const data = await complete(s.client, s.activity, []);
    assert.deepEqual([data.score, data.correct, data.answered, data.total], [0, 0, 0, 2]);
    assert.deepEqual(data.activity, { status: 'IN_PROGRESS', percent: 0, latest_score: 0, best_score: 0 });
  });

  it('không gửi body thì chấm bản nháp đã lưu; gửi answers thì gộp vào nháp', async () => {
    const s = await setup(choices(3));
    let id = await open(s.client, s.activity);
    await save(s.client, id, s.activity, ['A', 'B']);
    let data = await submit(s.client, id);
    assert.deepEqual(data.results.map((item) => item.value), ['A', 'B', null]);
    id = await open(s.client, s.activity);
    await save(s.client, id, s.activity, ['A', 'B', 'C']);
    data = await submit(s.client, id, s.activity, [undefined, 'A', null]);
    assert.deepEqual(data.results.map((item) => item.value), ['A', 'A', null]);
    id = await open(s.client, s.activity);
    await save(s.client, id, s.activity, ['C']);
    data = expectData(await s.client.post(urls.submit(id), {}));
    assert.deepEqual(data.results.map((item) => item.value), ['C', null, null]);
  });
});

describe('công thức điểm (BR-03, Q24)', () => {
  for (const [name, points, correct, score] of [
    ['1/3 = 33.33', [1, 1, 1], 1, 33.33],
    ['2/3 = 66.67', [1, 1, 1], 2, 66.67],
    ['trọng số 3 trên 4 = 75', [3, 1], 1, 75],
    ['trọng số 1 trên 4 = 25', [1, 3], 1, 25],
    ['trọng số lẻ 0.1 + 0.2 trên 0.6 = 50', [0.1, 0.2, 0.3], 2, 50],
    ['đúng hết với trọng số lẻ = 100', [0.1, 0.7, 0.33, 1.27], 4, 100],
    ['đúng nửa đơn vị thì làm tròn lên: 2.01/200 = 1.01', [2.01, 197.99], 1, 1.01],
    ['1/7 = 14.29', [1, 1, 1, 1, 1, 1, 1], 1, 14.29],
  ]) {
    it(name, async () => {
      const s = await setup(points.map((value) => t.make.choiceQuestion('A', { points: value })));
      const data = await complete(s.client, s.activity, points.map((_, index) => (index < correct ? 'A' : 'B')));
      assert.equal(data.score, score);
      assert.equal(data.correct, correct);
      assert.equal(data.activity.latest_score, score);
      assert.equal(Number((await attemptState(t.db, data.attempt_id)).attempt.score), score);
    });
  }
});

describe('so khớp đáp án (contract mục 7)', () => {
  // Mỗi dòng: [mô tả, đáp án, quy tắc, câu trả lời, đúng hay sai]
  const cases = [
    ['EXACT đúng nguyên văn', 'Pencil', 'EXACT', 'Pencil', true],
    ['EXACT phân biệt hoa thường', 'Pencil', 'EXACT', 'pencil', false],
    ['EXACT không bỏ khoảng trắng đầu', 'Pencil', 'EXACT', ' Pencil', false],
    ['EXACT không bỏ khoảng trắng cuối', 'Pencil', 'EXACT', 'Pencil ', false],
    ['EXACT phân biệt dấu', 'bàn', 'EXACT', 'ban', false],
    ['NORMALIZED bỏ qua hoa thường và khoảng trắng thừa', 'bút chì', 'NORMALIZED', ' \t BÚT \n  Chì ', true],
    ['NORMALIZED chuẩn hóa cả đáp án trong DB', '  Bút   CHÌ ', 'NORMALIZED', 'bút chì', true],
    ['NORMALIZED nhận câu trả lời dạng NFD', 'bút chì', 'NORMALIZED', 'bút chì'.normalize('NFD'), true],
    ['NORMALIZED nhận đáp án lưu dạng NFD', 'bút chì'.normalize('NFD'), 'NORMALIZED', 'bút chì', true],
    ['NORMALIZED: không dấu khác có dấu', 'bút chì', 'NORMALIZED', 'but chi', false],
    ['NORMALIZED: có dấu khác không dấu', 'ban', 'NORMALIZED', 'bàn', false],
    ['NORMALIZED: khác dấu thanh', 'má', 'NORMALIZED', 'mà', false],
    ['NORMALIZED: đ khác d', 'đi', 'NORMALIZED', 'di', false],
    ['NORMALIZED: é khác e', 'café', 'NORMALIZED', 'cafe', false],
    ['NORMALIZED không bỏ hẳn khoảng trắng giữa từ', 'ice cream', 'NORMALIZED', 'icecream', false],
    ['NORMALIZED không nhận thừa chữ', 'cat', 'NORMALIZED', 'cats', false],
    ['NORMALIZED không bỏ dấu câu', "it's", 'NORMALIZED', 'its', false],
  ];

  it('EXACT và NORMALIZED', async () => {
    const s = await setup(cases.map(([, accepted, rule]) => t.make.textQuestion(accepted, { rule })), { activity_type: 'FILL_BLANK' });
    const data = await complete(s.client, s.activity, cases.map((item) => item[3]));
    const actual = data.results.map((result, index) => [cases[index][0], result.is_correct]);
    assert.deepEqual(actual, cases.map((item) => [item[0], item[4]]));
    assert.deepEqual(data.results.map((result) => result.value), cases.map((item) => item[3]), 'trả nguyên văn câu học sinh nhập');
    assert.deepEqual(data.results.map((result) => result.correct_value), cases.map((item) => item[1]));
    const { answers } = await attemptState(t.db, data.attempt_id);
    assert.deepEqual(answers.map((row) => row.given_value), cases.map((item) => item[3]));
  });

  it('nhiều answer_key: khớp một là đúng, mỗi key theo quy tắc riêng, correct_value là đáp án chính', async () => {
    const keys = () => t.make.textQuestion([
      { accepted_value: 'colour', match_rule: 'NORMALIZED', is_primary: false },
      { accepted_value: 'color', match_rule: 'NORMALIZED', is_primary: true },
      { accepted_value: 'Hue', match_rule: 'EXACT', is_primary: false },
    ]);
    const s = await setup([keys(), keys(), keys(), keys(), keys()]);
    const data = await complete(s.client, s.activity, ['COLOUR', 'Color', 'Hue', 'hue', 'red']);
    assert.deepEqual(data.results.map((item) => item.is_correct), [true, true, true, false, false]);
    assert.deepEqual(new Set(data.results.map((item) => item.correct_value)), new Set(['color']));
    assert.equal(data.score, 60);
  });

  it('chấm được cả câu chọn đáp án dạng v0.1, v2.2 và TRUE/FALSE tự tạo', async () => {
    const s = await setup(
      [t.make.choiceQuestion('B'), t.make.choiceQuestion('B', { format: 'v2.2' }), t.make.trueFalseQuestion('TRUE', { withChoices: false }), t.make.textQuestion('mèo', { format: 'v2.2', input: { max_length: 20 } })],
      { activity_type: 'TRUE_FALSE' }
    );
    // Câu cuối không có choices trong hoạt động TRUE_FALSE nhưng khai báo rõ input TEXT.
    const data = await complete(s.client, s.activity, ['B', 'A', 'TRUE', 'Mèo']);
    assert.deepEqual(data.results.map((item) => item.is_correct), [true, false, true, true]);
  });
});

describe('nộp lại cùng một lượt', () => {
  it('trả kết quả cũ, bỏ qua mọi body kể cả body sai', async () => {
    const s = await setup();
    const second = await t.make.simpleUnit({ code: 'U02', number: 2 });
    const id = await open(s.client, s.activity);
    const first = await submit(s.client, id, s.activity, ['A', 'B']);
    assert.equal(first.unlocked_unit_id, second.unit.unit_id);
    const before = await attemptState(t.db, id);
    for (const body of [undefined, {}, { answers: answersFor(s.activity, ['A', 'A']) }, { answers: 'sai' }, { answers: [{ question_id: -1 }] }, []]) {
      const again = expectData(await s.client.post(urls.submit(id), body));
      assert.deepEqual(again, { ...first, unlocked_unit_id: null });
    }
    assert.deepEqual(await attemptState(t.db, id), before);
    assert.equal(await t.db.count('attempt'), 1);
  });

  it('không chấm lại khi đáp án, trọng số đổi hoặc có thêm câu hỏi', async () => {
    const s = await setup();
    const first = await complete(s.client, s.activity, ['A', 'B']);
    await t.db.query("UPDATE answer_key SET accepted_value = 'C'");
    await t.db.query('UPDATE question SET points = 5 WHERE question_id = ?', [s.activity.questions[0].question_id]);
    await t.make.question(s.activity, t.make.choiceQuestion('A'));
    const again = await submit(s.client, first.attempt_id);
    // Điểm và đúng/sai lấy từ dữ liệu đã lưu, correct_value theo answer_key hiện tại (Q44).
    const expected = { ...frozen(first), results: first.results.map((item) => ({ ...item, correct_value: 'C' })) };
    assert.deepEqual(frozen(again), expected);
    assert.equal(again.activity.status, 'DONE');
  });

  it('vẫn kiểm tra quyền: Unit khóa lại, bị gỡ hoặc hoạt động bị gỡ thì không trả kết quả (Q43)', async () => {
    const p = await t.make.program();
    const client = await t.newStudent();
    await complete(client, p.U01.activity);
    const { attempt_id: id } = await complete(client, p.U02.activity);
    const before = await attemptState(t.db, id);
    const denied = async (status, code) => {
      const res = await submitRaw(client, id);
      expectError(res, status, code);
      assertNoLeak(res);
    };
    await t.make.activity(p.U01.lesson, { questions: choices(1) }); // Unit 1 thêm bài bắt buộc nên Unit 2 khóa lại
    await denied(403, 'UNIT_LOCKED');
    await t.db.query('UPDATE unit SET is_published = FALSE WHERE unit_id = ?', [p.U02.unit.unit_id]);
    await denied(403, 'UNIT_NOT_PUBLISHED');
    await t.db.query("UPDATE activity SET content_json = JSON_SET(content_json, '$.published', FALSE) WHERE activity_id = ?", [p.U02.activity.activity_id]);
    await denied(404, 'ACTIVITY_NOT_FOUND');
    assert.deepEqual(await attemptState(t.db, id), before);
  });
});

describe('nộp lỗi thì lượt vẫn là nháp nguyên vẹn', () => {
  it('đáp án sai dạng trả 400, sau đó nộp lại được', async () => {
    const s = await setup();
    const id = await open(s.client, s.activity);
    await save(s.client, id, s.activity, ['B']);
    const before = await attemptState(t.db, id);
    const [q1, q2] = s.activity.questions.map((question) => question.question_id);
    for (const answers of [
      [{ question_id: q1, value: 'A' }, { question_id: q2, value: 'KHONG_CO' }],
      [{ question_id: q1, value: 'A' }, { question_id: 999999999, value: 'A' }],
      [{ question_id: q1, value: 'A' }, { question_id: q1, value: 'A' }],
      [{ question_id: q1, value: 5 }],
      [{ question_id: q1, value: [] }],
      [{ question_id: q2 }],
    ]) {
      const res = await submitRaw(s.client, id, answers);
      expectError(res, 400, 'INVALID_ANSWER');
      assertNoLeak(res);
      assert.deepEqual(await attemptState(t.db, id), before);
    }
    for (const answers of ['A', {}, 1]) {
      expectError(await s.client.post(urls.submit(id), { answers }), 400, 'VALIDATION_ERROR', ['answers']);
    }
    assert.deepEqual(await attemptState(t.db, id), before);
    assert.deepEqual((await submit(s.client, id)).results.map((item) => item.value), ['B', null]);
  });

  it('lỗi DB giữa chừng thì hoàn tác toàn bộ (chung một transaction)', async () => {
    const s = await setup();
    const id = await open(s.client, s.activity);
    await save(s.client, id, s.activity, ['B']);
    const before = await attemptState(t.db, id);
    await t.db.query('RENAME TABLE lesson_progress TO lesson_progress_tam');
    try {
      expectError(await submitRaw(s.client, id, answersFor(s.activity, ['A', 'A'])), 500, 'INTERNAL_ERROR');
      assert.deepEqual(await attemptState(t.db, id), before);
    } finally {
      await t.db.query('RENAME TABLE lesson_progress_tam TO lesson_progress');
    }
    assert.equal((await submit(s.client, id, s.activity, ['A', 'A'])).score, 100);
  });
});

describe('làm lại', () => {
  it('tạo lượt mới, giữ DONE và điểm cao nhất, lượt cũ không đổi', async () => {
    const s = await setup();
    const second = await t.make.simpleUnit({ code: 'U02', number: 2 });
    const first = await complete(s.client, s.activity, ['A', 'A']);
    assert.equal(first.unlocked_unit_id, second.unit.unit_id);
    const before = await attemptState(t.db, first.attempt_id);
    const retry = await complete(s.client, s.activity, ['B', undefined]);
    assert.notEqual(retry.attempt_id, first.attempt_id);
    assert.equal(retry.score, 0);
    assert.deepEqual(retry.activity, { status: 'DONE', percent: 100, latest_score: 0, best_score: 100 });
    assert.equal(retry.lesson_progress.status, 'DONE');
    assert.equal(retry.unlocked_unit_id, null, 'Unit 2 đã mở từ trước');
    assert.equal((await accessOf(s.client)).U02, 'OPEN');
    const third = await complete(s.client, s.activity, ['A', 'B']);
    assert.deepEqual(third.activity, { status: 'DONE', percent: 100, latest_score: 50, best_score: 100 });
    assert.deepEqual(await attemptState(t.db, first.attempt_id), before);
  });

  it('thêm câu hỏi mới sau khi DONE: vẫn DONE, Unit sau vẫn mở, làm lại thiếu câu không mất', async () => {
    const s = await setup();
    await t.make.simpleUnit({ code: 'U02', number: 2 });
    await complete(s.client, s.activity, ['A', 'A']);
    await t.make.question(s.activity, t.make.choiceQuestion('A'));
    assert.equal((await accessOf(s.client)).U02, 'OPEN');
    const retry = await complete(s.client, s.activity, ['A', 'A']);
    assert.deepEqual([retry.answered, retry.total, retry.score], [2, 3, 66.67]);
    assert.equal(retry.activity.status, 'DONE');
    assert.equal((await accessOf(s.client)).U02, 'OPEN');
  });
});

describe('request đồng thời', () => {
  it('nộp cùng lượt nhiều lần với nội dung khác nhau chỉ ra một kết quả', async () => {
    for (const size of [2, 15]) {
      await t.db.clearData();
      const s = await setup();
      await t.make.simpleUnit({ code: 'U02', number: 2 });
      const id = await open(s.client, s.activity);
      const results = await Promise.all(Array.from({ length: size }, (_, index) =>
        submitRaw(s.client, id, answersFor(s.activity, index % 2 ? ['A', 'A'] : ['B', 'B']))
      ));
      const data = results.map((res) => expectData(res));
      for (const item of data) assert.deepEqual(frozen(item), frozen(data[0]));
      assert.equal(data.filter((item) => item.unlocked_unit_id !== null).length, 1, 'chỉ một request báo vừa mở Unit');
      const { attempt, answers } = await attemptState(t.db, id);
      assert.equal(Number(attempt.score), data[0].score);
      assert.deepEqual(answers.map((row) => row.given_value), data[0].results.map((item) => item.value));
      assert.equal(await t.db.count('attempt'), 1);
    }
  });

  it('lưu nháp và nộp cùng lúc: lưu được thì phải có trong kết quả, sau khi nộp không gì đổi', async () => {
    const s = await setup();
    for (let round = 0; round < 8; round += 1) {
      const id = await open(s.client, s.activity);
      await save(s.client, id, s.activity, ['A']);
      const put = () => saveRaw(s.client, id, answersFor(s.activity, [undefined, 'C']));
      const post = () => submitRaw(s.client, id);
      const [saved, submitted] = round % 2
        ? await Promise.all([put(), post()])
        : (await Promise.all([post(), put()])).reverse();
      const data = expectData(submitted);
      if (saved.status !== 200) expectError(saved, 409, 'ATTEMPT_SUBMITTED');
      assert.equal(data.results[1].value, saved.status === 200 ? 'C' : null, `PUT trả ${saved.status}`);
      const { answers } = await attemptState(t.db, id);
      assert.deepEqual(answers.map((row) => row.given_value), data.results.map((item) => item.value));
      assert.deepEqual(answers.map((row) => Boolean(row.is_correct)), data.results.map((item) => item.is_correct));
    }
  });

  it('một học sinh nộp nhiều hoạt động cùng lúc: tiến độ cuối đúng, Unit sau được mở một lần', async () => {
    const s = await setup();
    const second = await t.make.simpleUnit({ code: 'U02', number: 2 });
    const activities = [s.activity];
    for (let n = 0; n < 5; n += 1) activities.push(await t.make.activity(s.lesson, { questions: choices(1) }));
    const attempts = [];
    for (const activity of activities) attempts.push(await open(s.client, activity));
    const results = await Promise.all(activities.map((activity, index) =>
      submitRaw(s.client, attempts[index], answersFor(activity, activity.questions.map(() => 'A')))
    ));
    const data = results.map((res) => expectData(res));
    assert.deepEqual(data.map((item) => item.lesson_progress.done_activities).sort(), [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(data.map((item) => item.unlocked_unit_id).filter((id) => id !== null), [second.unit.unit_id]);
    const row = await t.db.one('SELECT * FROM lesson_progress WHERE lesson_id = ?', [s.lesson.lesson_id]);
    assert.deepEqual([row.done_activities, row.total_activities, Number(row.percent), row.status], [6, 6, 100, 'DONE']);
    assert.equal((await accessOf(s.client)).U02, 'OPEN');
  });

  it('20 học sinh cùng làm bài không mất bài (NFR-01)', async () => {
    const s = await setup(choices(5));
    const clients = await Promise.all(Array.from({ length: 20 }, () => t.newStudent()));
    const results = await Promise.all(clients.map(async (client, index) => {
      const id = await open(client, s.activity);
      const values = Array.from({ length: 5 }, (_, n) => (n < index % 6 ? 'A' : 'B'));
      await save(client, id, s.activity, values.slice(0, 3));
      return submit(client, id, s.activity, values);
    }));
    results.forEach((data, index) => assert.deepEqual([data.score, data.answered], [(index % 6) * 20, 5]));
    assert.equal(await t.db.count('attempt', { status: 'SUBMITTED' }), 20);
    assert.equal(await t.db.count('attempt_answer'), 100);
  });
});

describe('mở khóa Unit khi nộp (BR-01, Q25)', () => {
  it('đủ câu nhưng 0 điểm vẫn mở Unit 2; nháp đủ câu và nộp thiếu câu thì không', async () => {
    const p = await t.make.program({}, { questionCount: 2 });
    const client = await t.newStudent();
    const id = await open(client, p.U01.activity);
    await save(client, id, p.U01.activity, ['B', 'B']);
    assert.equal((await accessOf(client)).U02, 'LOCKED');
    assert.equal((await submit(client, id, p.U01.activity, [null])).unlocked_unit_id, null);
    assert.equal((await accessOf(client)).U02, 'LOCKED');
    const data = await complete(client, p.U01.activity, ['B', 'B']);
    assert.deepEqual([data.score, data.unlocked_unit_id], [0, p.U02.unit.unit_id]);
    assert.equal((await accessOf(client)).U02, 'OPEN');
    await open(client, p.U02.activity);
  });

  it('còn hoạt động bắt buộc khác, gồm SELF và NONE, thì chưa mở', async () => {
    const p = await t.make.program();
    const extra = await t.make.activity(p.U01.lesson, { questions: choices(1) });
    const self = await t.make.activity(p.U01.lesson, { grading_mode: 'SELF' });
    const none = await t.make.activity(p.U01.lesson, { grading_mode: 'NONE' });
    const client = await t.newStudent();
    assert.equal((await complete(client, p.U01.activity)).unlocked_unit_id, null);
    await t.make.selfAssessment(client.student, self);
    await t.make.selfAssessment(client.student, none, { status: 'DRAFT', confirmed: false });
    const data = await complete(client, extra);
    assert.deepEqual([data.unlocked_unit_id, data.lesson_progress.done_activities, data.lesson_progress.total_activities], [null, 3, 4]);
    assert.equal((await accessOf(client)).U02, 'LOCKED');
    await t.db.query("UPDATE self_assessment SET status = 'DONE', confirmed = TRUE WHERE activity_id = ?", [none.activity_id]);
    assert.equal((await accessOf(client)).U02, 'OPEN');
  });

  it('SELF và NONE đã xong trước thì lần nộp AUTO cuối mở Unit 2', async () => {
    const p = await t.make.program();
    const client = await t.newStudent();
    for (const grading_mode of ['SELF', 'NONE']) {
      await t.make.selfAssessment(client.student, await t.make.activity(p.U01.lesson, { grading_mode }));
    }
    assert.equal((await complete(client, p.U01.activity)).unlocked_unit_id, p.U02.unit.unit_id);
  });

  it('xong hoạt động không bắt buộc không mở gì', async () => {
    const p = await t.make.program();
    const optional = await t.make.activity(p.U01.lesson, { required: false, questions: choices(1) });
    const client = await t.newStudent();
    const data = await complete(client, optional);
    assert.deepEqual([data.activity.status, data.unlocked_unit_id], ['DONE', null]);
    assert.deepEqual(data.lesson_progress, { status: 'IN_PROGRESS', done_activities: 0, total_activities: 1, percent: 0 });
  });

  it('Unit 3 xong mở cả Unit 4 và Review 1 thì báo Unit 4', async () => {
    const p = await t.make.program();
    const client = await t.newStudent();
    assert.equal((await complete(client, p.U01.activity)).unlocked_unit_id, p.U02.unit.unit_id);
    assert.equal((await complete(client, p.U02.activity)).unlocked_unit_id, p.U03.unit.unit_id);
    assert.equal((await complete(client, p.U03.activity)).unlocked_unit_id, p.U04.unit.unit_id);
    assert.deepEqual(await accessOf(client), { U01: 'OPEN', U02: 'OPEN', U03: 'OPEN', R1: 'OPEN', U04: 'OPEN' });
    assert.equal((await complete(client, p.R1.activity)).unlocked_unit_id, null, 'Review không mở Unit nào');
  });

  it('chỉ Review được mở thì báo Review', async () => {
    const p = await t.make.program({ U04: { is_published: false } });
    const client = await t.newStudent();
    for (const code of ['U01', 'U02']) await t.make.finish(client.student, p[code].activity);
    assert.equal((await complete(client, p.U03.activity)).unlocked_unit_id, p.R1.unit.unit_id);
  });

  it('Unit sau chưa xuất bản, hoặc không còn Unit nào, thì null', async () => {
    const p = await t.make.program({ U02: { is_published: false } });
    const client = await t.newStudent();
    const data = await complete(client, p.U01.activity);
    assert.deepEqual([data.activity.status, data.unlocked_unit_id], ['DONE', null]);
    await t.db.clearData();
    const only = await t.make.simpleUnit({ code: 'U01' });
    assert.equal((await complete(await t.newStudent(), only.activity)).unlocked_unit_id, null);
  });
});

describe('ghi lesson_progress', () => {
  it('API 9, 10, 11 ghi đúng số liệu và vị trí học', async () => {
    const s = await setup();
    const second = await t.make.activity(s.lesson, { questions: choices(1) });
    const row = async () => {
      const found = await t.db.one('SELECT * FROM lesson_progress WHERE student_id = ? AND lesson_id = ?', [s.client.student.student_id, s.lesson.lesson_id]);
      return [found.done_activities, found.total_activities, Number(found.percent), found.status, found.last_activity_id];
    };
    const id = await open(s.client, s.activity);
    assert.deepEqual(await row(), [0, 2, 0, 'IN_PROGRESS', s.activity.activity_id]);
    await save(s.client, id, s.activity, ['A', 'A']);
    assert.deepEqual(await row(), [0, 2, 0, 'IN_PROGRESS', s.activity.activity_id]);
    await submit(s.client, id);
    assert.deepEqual(await row(), [1, 2, 50, 'IN_PROGRESS', s.activity.activity_id]);
    await complete(s.client, second);
    assert.deepEqual(await row(), [2, 2, 100, 'DONE', second.activity_id]);
  });
});

describe('học liệu cấu hình sai', () => {
  it('hoạt động AUTO không có câu hỏi: nộp được 0 điểm, không DONE, không mở Unit sau (Q46)', async () => {
    const s = await setup([]);
    await t.make.simpleUnit({ code: 'U02', number: 2 });
    const data = await complete(s.client, s.activity);
    assert.deepEqual([data.score, data.correct, data.answered, data.total, data.results], [0, 0, 0, 0, []]);
    assert.deepEqual(data.activity, { status: 'IN_PROGRESS', percent: 0, latest_score: 0, best_score: 0 });
    assert.equal(data.unlocked_unit_id, null);
    assert.equal((await accessOf(s.client)).U02, 'LOCKED');
  });

  it('câu không có answer_key bị tính sai, correct_value là null (Q46)', async () => {
    const s = await setup([t.make.choiceQuestion('A'), t.make.choiceQuestion([])]);
    const data = await complete(s.client, s.activity, ['A', 'A']);
    assert.deepEqual(data.results.map((item) => [item.is_correct, item.correct_value]), [[true, 'A'], [false, null]]);
    assert.equal(data.score, 50);
  });
});

describe('không lộ dữ liệu', () => {
  it('kết quả nộp chỉ có đáp án chính, không có đáp án phụ, nguồn hay codec', async () => {
    const s = await setup([
      t.make.textQuestion([{ accepted_value: 'mèo', match_rule: 'NORMALIZED' }, { accepted_value: canary('variant'), match_rule: 'NORMALIZED' }]),
      t.make.choiceQuestion('B', { format: 'v2.2' }),
    ]);
    const res = await submitRaw(s.client, await open(s.client, s.activity), answersFor(s.activity, ['chó', 'A']));
    const data = expectData(res);
    for (const result of data.results) {
      assert.deepEqual(Object.keys(result).sort(), ['correct_value', 'is_correct', 'question_id', 'value']);
    }
    assertNoLeak(res, { allowKeys: ['is_correct', 'correct', 'correct_value'] });
  });

  it('ngoài kết quả nộp thành công, mọi response của file này không lộ đáp án', () => {
    for (const res of t.journal) {
      const isResult = res.path.endsWith('/submit') && res.status === 200;
      assertNoLeak(res, { allowKeys: isResult ? ['is_correct', 'correct', 'correct_value'] : [] });
      assert.match(res.headers.get('cache-control') ?? '', /no-store/);
    }
  });
});
