// Chặng 3: API 9 mở lượt, API 10 lưu nháp (contract mục 5, 7; Q10, Q18, Q20, Q21, Q23).
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError, assertNoLeak, canary } = require('./helpers/expect');
const { urls, answersFor, openRaw, saveRaw, open, save, attemptState } = require('./helpers/flow');

const t = useTestServer();
beforeEach(() => t.db.clearData());

const choices = (n) => Array.from({ length: n }, () => t.make.choiceQuestion('A'));

async function setup(specs = choices(2), options = {}) {
  const unit = await t.make.unit({ code: 'U01' });
  const lesson = await t.make.lesson(unit);
  const activity = await t.make.activity(lesson, { ...options, questions: specs });
  return { unit, lesson, activity, client: await t.newStudent() };
}
const draftOf = async (client, activity) =>
  expectData(await client.get(`/api/activities/${activity.activity_id}`)).draft;
const stored = async (attemptId) => (await attemptState(t.db, attemptId)).answers.filter((row) => row.given_value !== null);

describe('API 9: mở lượt làm bài', () => {
  it('lần đầu 201 lượt trống, lần sau 200 trả lại đúng lượt đó', async () => {
    const s = await setup();
    const first = expectData(await openRaw(s.client, s.activity), 201);
    assert.ok(Number.isInteger(first.attempt_id) && first.attempt_id > 0);
    assert.deepEqual(first, { attempt_id: first.attempt_id, activity_id: s.activity.activity_id, status: 'DRAFT', answers: [] });
    await save(s.client, first.attempt_id, s.activity, [undefined, 'B']);
    const again = expectData(await openRaw(s.client, s.activity), 200);
    assert.deepEqual(again, { ...first, answers: answersFor(s.activity, [undefined, 'B']) });
    assert.equal(await t.db.count('attempt'), 1);
  });

  it('lượt mới thuộc học sinh trong phiên, bỏ qua student_id gửi lên', async () => {
    const s = await setup();
    const other = await t.newStudent();
    const res = await s.client.post(urls.open(s.activity), { student_id: other.student.student_id });
    const row = await t.db.one('SELECT * FROM attempt WHERE attempt_id = ?', [expectData(res, 201).attempt_id]);
    assert.equal(row.student_id, s.client.student.student_id);
    assert.deepEqual([row.status, row.score, row.submitted_at], ['DRAFT', null, null]);
    assert.ok(Math.abs(row.started_at.getTime() - Date.now()) < 60_000, 'started_at phải là giờ UTC hiện tại');
  });

  it('hai học sinh có lượt riêng', async () => {
    const s = await setup();
    const other = await t.newStudent();
    assert.notEqual(await open(s.client, s.activity), await open(other, s.activity));
  });

  it('SELF và NONE trả 409 WRONG_GRADING_MODE', async () => {
    const s = await setup();
    for (const grading_mode of ['SELF', 'NONE']) {
      const activity = await t.make.activity(s.lesson, { grading_mode });
      expectError(await openRaw(s.client, activity), 409, 'WRONG_GRADING_MODE');
    }
    assert.equal(await t.db.count('attempt'), 0);
  });

  it('lỗi theo đúng thứ tự: 401, 400, 404, 403, rồi mới 409', async () => {
    const p = await t.make.program({ U03: { is_published: false } });
    const client = await t.newStudent();
    const post = (id, who = client) => who.post(`/api/activities/${id}/attempts`);
    expectError(await post(p.U01.activity.activity_id, t.client()), 401, 'UNAUTHENTICATED');
    expectError(await post('abc', t.client()), 401, 'UNAUTHENTICATED');
    for (const id of ['abc', '0', '-1', '1.5', '%zz']) expectError(await post(id), 400, 'INVALID_ID');
    expectError(await post(999999999), 404, 'ACTIVITY_NOT_FOUND');
    for (const code of ['U01', 'U02', 'U03']) {
      const hidden = await t.make.activity(p[code].lesson, { published: false, grading_mode: 'SELF' });
      expectError(await post(hidden.activity_id), 404, 'ACTIVITY_NOT_FOUND');
    }
    const self = { U02: null, U03: null };
    for (const code of Object.keys(self)) self[code] = await t.make.activity(p[code].lesson, { grading_mode: 'SELF' });
    for (const activity of [p.U02.activity, self.U02]) expectError(await post(activity.activity_id), 403, 'UNIT_LOCKED');
    for (const activity of [p.U03.activity, self.U03]) expectError(await post(activity.activity_id), 403, 'UNIT_NOT_PUBLISHED');
    assert.equal(await t.db.count('attempt'), 0);
    assert.equal(await t.db.count('lesson_progress'), 0);
  });

  it('request đồng thời của một học sinh chỉ tạo một nháp', async () => {
    const s = await setup();
    for (const size of [2, 25]) { // 25 vượt số kết nối của pool
      await t.db.query('DELETE FROM attempt');
      const results = await Promise.all(Array.from({ length: size }, () => openRaw(s.client, s.activity)));
      assert.equal(results.filter((res) => res.status === 201).length, 1, results.map((res) => res.status).join(', '));
      const ids = results.map((res) => expectData(res, res.status === 201 ? 201 : 200).attempt_id);
      assert.equal(new Set(ids).size, 1);
      assert.equal(await t.db.count('attempt'), 1);
    }
  });

  it('nhiều học sinh và nhiều hoạt động đồng thời đều mở được', async () => {
    const s = await setup();
    const second = await t.make.activity(s.lesson, { questions: choices(1) });
    const clients = await Promise.all(Array.from({ length: 12 }, () => t.newStudent()));
    const results = await Promise.all(clients.flatMap((client) => [openRaw(client, s.activity), openRaw(client, second)]));
    const ids = results.map((res) => expectData(res, 201).attempt_id);
    assert.equal(new Set(ids).size, 24);
    for (const { student } of clients) assert.equal(await t.db.count('attempt', { student_id: student.student_id }), 2);
  });
});

describe('API 10: lưu nháp', () => {
  it('trả đúng dạng, chỉ đổi câu được gửi, gửi null hoặc rỗng thì xóa', async () => {
    const s = await setup([...choices(2), t.make.textQuestion('mèo')]);
    const id = await open(s.client, s.activity);
    const step = async (values, answered, percent, expected) => {
      assert.deepEqual(await save(s.client, id, s.activity, values), { attempt_id: id, answered, total: 3, percent });
      const draft = await draftOf(s.client, s.activity);
      assert.deepEqual(draft, { attempt_id: id, answers: answersFor(s.activity, expected) });
    };
    await step(['B'], 1, 33.33, ['B']);
    await step([undefined, 'C', 'chó'], 3, 100, ['B', 'C', 'chó']);
    await step(['A'], 3, 100, ['A', 'C', 'chó']);
    await step([], 3, 100, ['A', 'C', 'chó']);
    await step([null], 2, 66.67, [undefined, 'C', 'chó']);
    await step([undefined, '', '   \t'], 0, 0, []);
    await step([null], 0, 0, []);
  });

  it('không ghi is_correct, điểm hay trạng thái đã nộp khi còn nháp', async () => {
    const s = await setup();
    const id = await open(s.client, s.activity);
    await save(s.client, id, s.activity, ['A', 'B']);
    const { attempt, answers } = await attemptState(t.db, id);
    assert.deepEqual([attempt.status, attempt.score, attempt.submitted_at], ['DRAFT', null, null]);
    assert.deepEqual(answers.map((row) => row.is_correct), [null, null]);
  });

  it('thoát sau 5/10 câu rồi đăng nhập lại vẫn thấy 5 câu (FR-06)', async () => {
    const s = await setup(choices(10));
    const id = await open(s.client, s.activity);
    const values = ['A', 'B', undefined, 'C', undefined, 'A', undefined, undefined, 'B'];
    assert.deepEqual(await save(s.client, id, s.activity, values), { attempt_id: id, answered: 5, total: 10, percent: 50 });
    await s.client.post('/api/auth/logout');
    const again = await t.loginAgain(s.client);
    assert.deepEqual(await draftOf(again, s.activity), { attempt_id: id, answers: answersFor(s.activity, values) });
    assert.equal(expectData(await openRaw(again, s.activity), 200).attempt_id, id);
  });

  it('lưu nguyên văn chuỗi điền chữ, kể cả dấu, khoảng trắng và NFD', async () => {
    const s = await setup([t.make.textQuestion('x')], { activity_type: 'FILL_BLANK' });
    const id = await open(s.client, s.activity);
    for (const value of ['  Bút   CHÌ ', 'mèo'.normalize('NFD'), "' OR 1=1 --", '😀', 'null', '0']) {
      await save(s.client, id, s.activity, [value]);
      assert.equal((await stored(id))[0].given_value, value);
      assert.equal((await draftOf(s.client, s.activity)).answers[0].value, value);
    }
  });

  it('độ dài chuỗi: mặc định 1000, hoặc theo max_length của câu (Q20)', async () => {
    const s = await setup([t.make.textQuestion('x'), t.make.textQuestion('x', { format: 'v2.2', input: { max_length: 5 } })]);
    const id = await open(s.client, s.activity);
    await save(s.client, id, s.activity, ['ế'.repeat(1000), 'ếếếếế']);
    for (const values of [['a'.repeat(1001)], [undefined, 'a'.repeat(6)]]) {
      expectError(await saveRaw(s.client, id, answersFor(s.activity, values)), 400, 'INVALID_ANSWER');
    }
    assert.deepEqual((await stored(id)).map((row) => row.given_value.length), [1000, 5]);
  });

  it('câu MULTI_CHOICE, MULTI_FIELD: nhận null, [] và {} như chưa trả lời; có đáp án thì INVALID_ANSWER (Q18, Q41)', async () => {
    const s = await setup([t.make.multiChoiceQuestion(['A', 'C']), t.make.multiFieldQuestion({ F01: 'is' })]);
    const id = await open(s.client, s.activity);
    for (const values of [[null, null], [[], {}]]) {
      assert.deepEqual(await save(s.client, id, s.activity, values), { attempt_id: id, answered: 0, total: 2, percent: 0 });
    }
    assert.deepEqual(await draftOf(s.client, s.activity), { attempt_id: id, answers: [] });
    for (const values of [[['A', 'C']], [undefined, { F01: 'is' }], ['A'], [undefined, 'is']]) {
      expectError(await saveRaw(s.client, id, answersFor(s.activity, values)), 400, 'INVALID_ANSWER');
    }
    assert.deepEqual(await stored(id), []);
  });

  it('đáp án sai trả INVALID_ANSWER và không lưu câu nào, kể cả câu đúng gửi kèm', async () => {
    const s = await setup([t.make.choiceQuestion('A'), t.make.choiceQuestion('A', { format: 'v2.2' }), t.make.textQuestion(canary('key'))]);
    const other = await t.make.activity(s.lesson, { questions: choices(1) });
    const [choice, choice22, text] = s.activity.questions.map((question) => question.question_id);
    const id = await open(s.client, s.activity);
    await save(s.client, id, s.activity, ['B', 'C', 'giữ nguyên']);
    const before = await attemptState(t.db, id);
    const bad = [
      { question_id: other.questions[0].question_id, value: 'A' },
      { question_id: 999999999, value: 'A' },
      ...[choice, choice22].flatMap((question_id) =>
        ['D', 'a', 'Alpha', ' A', 'A ', '__proto__', 'constructor', 0, 1, true, false, ['A'], { id: 'A' }, [], {}].map((value) => ({ question_id, value }))
      ),
      ...[5, true, ['chữ'], { text: 'chữ' }, [], {}].map((value) => ({ question_id: text, value })),
      { question_id: text },
      { value: 'A' },
      ...[String(text), text + 0.5, 0, -1, null, [text], { a: 1 }].map((question_id) => ({ question_id, value: 'chữ' })),
      null, 'A', 7, [], [text, 'chữ'],
    ];
    for (const item of bad) {
      const good = { question_id: choice, value: 'A' };
      const isSame = item?.question_id === choice;
      const answers = isSame ? [{ question_id: text, value: 'mới' }, item] : [good, item];
      const res = await saveRaw(s.client, id, answers);
      expectError(res, 400, 'INVALID_ANSWER');
      assertNoLeak(res);
      assert.deepEqual(await attemptState(t.db, id), before, JSON.stringify(item));
    }
    const twice = [{ question_id: text, value: 'một' }, { question_id: text, value: 'hai' }];
    expectError(await saveRaw(s.client, id, twice), 400, 'INVALID_ANSWER');
    assert.deepEqual(await attemptState(t.db, id), before);
  });

  it('thiếu answers hoặc không phải mảng trả VALIDATION_ERROR (Q21)', async () => {
    const s = await setup();
    const id = await open(s.client, s.activity);
    for (const body of [{}, { answers: null }, { answers: {} }, { answers: 'A' }, { answers: 1 }, []]) {
      expectError(await s.client.put(urls.save(id), body), 400, 'VALIDATION_ERROR', ['answers']);
    }
  });

  it('lượt đã nộp trả 409 ATTEMPT_SUBMITTED và không đổi gì', async () => {
    const s = await setup();
    const id = await t.make.attempt(s.client.student, s.activity, { answers: ['B', 'B'], submitted: true, score: 0 });
    const before = await attemptState(t.db, id);
    for (const values of [['A', 'A'], [null], []]) {
      expectError(await saveRaw(s.client, id, answersFor(s.activity, values)), 409, 'ATTEMPT_SUBMITTED');
    }
    // Lượt đã nộp thì báo 409 trước khi xét từng đáp án (Q42).
    for (const item of [{ question_id: 999999999, value: 'A' }, { question_id: -1 }, null]) {
      expectError(await saveRaw(s.client, id, [item]), 409, 'ATTEMPT_SUBMITTED');
    }
    assert.deepEqual(await attemptState(t.db, id), before);
  });

  it('lưu đồng thời các câu khác nhau không làm mất câu nào', async () => {
    const s = await setup(choices(15));
    const id = await open(s.client, s.activity);
    const results = await Promise.all(s.activity.questions.map(({ question_id }) => saveRaw(s.client, id, [{ question_id, value: 'B' }])));
    for (const res of results) expectData(res);
    assert.equal((await stored(id)).length, 15);
    assert.equal(Math.max(...results.map((res) => res.body.data.answered)), 15);
  });
});

describe('quyền trên lượt làm (API 10 và 11)', () => {
  const calls = (client, id, answers = []) => [
    () => client.put(`/api/attempts/${id}/answers`, { answers }),
    () => client.post(`/api/attempts/${id}/submit`, { answers }),
  ];

  it('học sinh B không xem, lưu, nộp được lượt của A; trả 404 như không tồn tại', async () => {
    const s = await setup();
    const b = await t.newStudent();
    const id = await open(s.client, s.activity);
    await save(s.client, id, s.activity, ['A']);
    const before = await attemptState(t.db, id);
    const answers = answersFor(s.activity, ['B', 'B']);
    for (const [index, call] of calls(b, id, answers).entries()) {
      const theirs = await call();
      const missing = await calls(b, 999999999, answers)[index]();
      expectError(theirs, 404, 'ATTEMPT_NOT_FOUND');
      expectError(missing, 404, 'ATTEMPT_NOT_FOUND');
      assert.equal(theirs.body.error.message.replaceAll(String(id), '#'), missing.body.error.message.replaceAll('999999999', '#'));
    }
    assert.equal(await draftOf(b, s.activity), null);
    assert.deepEqual(await attemptState(t.db, id), before);
    assert.equal(await t.db.count('lesson_progress', { student_id: b.student.student_id }), 0);
  });

  it('chưa đăng nhập 401, ID sai dạng 400', async () => {
    const s = await setup();
    const id = await open(s.client, s.activity);
    for (const call of [...calls(t.client(), id), ...calls(t.client(), 'abc')]) expectError(await call(), 401, 'UNAUTHENTICATED');
    for (const bad of ['abc', '0', '-1', '1.5', '%zz']) {
      for (const call of calls(s.client, bad)) expectError(await call(), 400, 'INVALID_ID');
    }
  });

  it('Unit bị khóa hoặc gỡ xuất bản thì chặn cả lượt đang nháp; lượt của người khác vẫn là 404', async () => {
    const p = await t.make.program({ U03: { is_published: false } });
    const [a, b] = [await t.newStudent(), await t.newStudent()];
    for (const [code, error] of [['U02', 'UNIT_LOCKED'], ['U03', 'UNIT_NOT_PUBLISHED']]) {
      const id = await t.make.attempt(a.student, p[code].activity);
      const before = await attemptState(t.db, id);
      for (const call of calls(a, id, answersFor(p[code].activity, ['A']))) expectError(await call(), 403, error);
      for (const call of calls(b, id)) expectError(await call(), 404, 'ATTEMPT_NOT_FOUND');
      assert.deepEqual(await attemptState(t.db, id), before);
    }
  });

  it('hoạt động bị gỡ xuất bản thì lượt đang nháp trả 404 ACTIVITY_NOT_FOUND (Q43)', async () => {
    const s = await setup();
    const id = await open(s.client, s.activity);
    await t.db.query("UPDATE activity SET content_json = JSON_SET(content_json, '$.published', FALSE) WHERE activity_id = ?", [s.activity.activity_id]);
    const before = await attemptState(t.db, id);
    for (const call of calls(s.client, id, answersFor(s.activity, ['A']))) expectError(await call(), 404, 'ACTIVITY_NOT_FOUND');
    for (const call of calls(await t.newStudent(), id)) expectError(await call(), 404, 'ATTEMPT_NOT_FOUND');
    assert.deepEqual(await attemptState(t.db, id), before);
  });
});

describe('không lộ đáp án', () => {
  it('mọi response của file này không chứa đáp án, nguồn hay codec', () => {
    assert.ok(t.journal.some((res) => res.path.endsWith('/answers') && res.status === 200));
    for (const res of t.journal) assertNoLeak(res);
  });
});
