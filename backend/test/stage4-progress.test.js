// Chặng 4: API 12 GET /api/progress (contract mục 6; Q13, Q14, Q27) và luồng học trọn vẹn.
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError, expectNoContent, assertNoLeak } = require('./helpers/expect');
const { answersFor, saveRaw, open, save, submit, complete } = require('./helpers/flow');

const t = useTestServer();
beforeEach(() => t.db.clearData());

const choices = (n) => Array.from({ length: n }, () => t.make.choiceQuestion('A'));
const progressOf = async (client) => expectData(await client.get('/api/progress'));
const resumeOf = async (client) => (await progressOf(client)).resume;
const position = (built, has_draft, activity = built.activity) => ({
  unit_id: built.unit.unit_id, lesson_id: activity.lesson_id, activity_id: activity.activity_id, has_draft,
});

// Lùi thời điểm học của một Lesson để không phụ thuộc vào việc hai bước rơi vào cùng một giây.
async function age(client, lesson, minutes) {
  const result = await t.db.query(
    'UPDATE lesson_progress SET updated_at = UTC_TIMESTAMP() - INTERVAL ? MINUTE WHERE student_id = ? AND lesson_id = ?',
    [minutes, client.student.student_id, lesson.lesson_id]
  );
  assert.equal(result.affectedRows, 1, 'phải có dòng lesson_progress');
}
const setPublished = (activity, value) =>
  t.db.query("UPDATE activity SET content_json = JSON_SET(content_json, '$.published', CAST(? AS JSON)) WHERE activity_id = ?", [String(value), activity.activity_id]);

describe('số liệu tổng hợp', () => {
  it('chưa đăng nhập trả 401', async () => {
    expectError(await t.client().get('/api/progress'), 401, 'UNAUTHENTICATED');
  });

  it('chưa có học liệu: 0/0 và 0%', async () => {
    assert.deepEqual(await progressOf(await t.newStudent()), {
      program: { done_activities: 0, total_activities: 0, percent: 0 }, units: [], resume: null,
    });
  });

  it('khớp ví dụ contract: xong 1/4 của Unit 1, chương trình 1/7 = 14.29%', async () => {
    const first = await t.make.simpleUnit({ code: 'U01', number: 1 });
    const second = await t.make.simpleUnit({ code: 'U02', number: 2 });
    for (let n = 0; n < 3; n += 1) await t.make.activity(first.lesson, { questions: choices(1) });
    for (let n = 0; n < 2; n += 1) await t.make.activity(second.lesson, { questions: choices(1) });
    const client = await t.newStudent();
    const units = (status, done, percent) => [
      { unit_id: first.unit.unit_id, status, done_activities: done, total_activities: 4, percent },
      { unit_id: second.unit.unit_id, status: 'NOT_STARTED', done_activities: 0, total_activities: 3, percent: 0 },
    ];
    assert.deepEqual(await progressOf(client), {
      program: { done_activities: 0, total_activities: 7, percent: 0 }, units: units('NOT_STARTED', 0, 0), resume: null,
    });
    await complete(client, first.activity);
    assert.deepEqual(await progressOf(client), {
      program: { done_activities: 1, total_activities: 7, percent: 14.29 },
      units: units('IN_PROGRESS', 1, 25),
      resume: position(first, false),
    });
  });

  it('gồm Review và Unit đang khóa, bỏ Unit chưa xuất bản, theo sort_order, khớp GET /api/units (Q45)', async () => {
    const p = await t.make.program({ U04: { is_published: false } });
    await t.make.activity(p.U02.lesson, { questions: choices(1) });
    const client = await t.newStudent();
    await complete(client, p.U01.activity);
    await open(client, p.U02.activity);
    const data = await progressOf(client);
    const listed = expectData(await client.get('/api/units'))
      .filter((unit) => unit.access !== 'COMING_SOON')
      .map(({ unit_id, progress }) => ({ unit_id, ...progress }));
    assert.deepEqual(data.units, listed);
    assert.deepEqual(data.units.map((unit) => unit.unit_id), ['U01', 'U02', 'U03', 'R1'].map((code) => p[code].unit.unit_id));
    assert.deepEqual(data.units.map((unit) => unit.status), ['DONE', 'IN_PROGRESS', 'NOT_STARTED', 'NOT_STARTED']);
    assert.deepEqual(data.program, { done_activities: 1, total_activities: 5, percent: 20 });
  });

  it('chỉ đếm hoạt động bắt buộc đã xuất bản và DONE; nháp và nộp thiếu không tính', async () => {
    const first = await t.make.simpleUnit({ code: 'U01' }, { questionCount: 2 });
    const add = (options) => t.make.activity(first.lesson, { questions: choices(2), ...options });
    const [partial, drafting, optional, hidden] = [await add(), await add(), await add({ required: false }), await add()];
    const self = await add({ grading_mode: 'SELF', questions: [] });
    const client = await t.newStudent();
    await complete(client, hidden);
    await setPublished(hidden, false);
    await complete(client, partial, ['A']);
    await save(client, await open(client, drafting), drafting, ['A', 'A']);
    await complete(client, optional);
    assert.deepEqual((await progressOf(client)).program, { done_activities: 0, total_activities: 4, percent: 0 });
    await complete(client, first.activity, ['B', 'B']);
    await t.make.selfAssessment(client.student, self);
    const data = await progressOf(client);
    assert.deepEqual(data.program, { done_activities: 2, total_activities: 4, percent: 50 });
    assert.deepEqual(data.units[0], { unit_id: first.unit.unit_id, status: 'IN_PROGRESS', done_activities: 2, total_activities: 4, percent: 50 });
  });

  it('phần trăm chương trình tính theo số hoạt động, không lấy trung bình các Unit hay điểm (BR-05)', async () => {
    const small = await t.make.simpleUnit({ code: 'U01' });
    const big = await t.make.simpleUnit({ code: 'U02', number: 2 });
    for (let n = 0; n < 4; n += 1) await t.make.activity(big.lesson, { questions: choices(1) });
    const client = await t.newStudent();
    await complete(client, small.activity, ['B']);
    assert.deepEqual((await progressOf(client)).program, { done_activities: 1, total_activities: 6, percent: 16.67 });
  });

  it('bỏ qua số cũ trong lesson_progress khi học liệu thay đổi (Q11)', async () => {
    const first = await t.make.simpleUnit({ code: 'U01' });
    const client = await t.newStudent();
    await complete(client, first.activity);
    assert.equal((await progressOf(client)).program.percent, 100);
    await t.make.activity(first.lesson, { questions: choices(1) });
    const data = await progressOf(client);
    assert.deepEqual(data.program, { done_activities: 1, total_activities: 2, percent: 50 });
    assert.equal(data.units[0].status, 'IN_PROGRESS');
  });
});

describe('tiếp tục học (Q27)', () => {
  it('chưa học gì là null; mở xem bài không tạo vị trí', async () => {
    const p = await t.make.program();
    const client = await t.newStudent();
    assert.equal(await resumeOf(client), null);
    expectData(await client.get(`/api/lessons/${p.U01.lesson.lesson_id}`));
    expectData(await client.get(`/api/activities/${p.U01.activity.activity_id}`));
    assert.equal(await resumeOf(client), null);
  });

  it('has_draft đúng qua các bước: mở lượt, lưu, nộp, làm lại', async () => {
    const p = await t.make.program();
    const client = await t.newStudent();
    const id = await open(client, p.U01.activity);
    assert.deepEqual(await resumeOf(client), position(p.U01, true));
    await save(client, id, p.U01.activity, ['A']);
    assert.deepEqual(await resumeOf(client), position(p.U01, true));
    await submit(client, id);
    assert.deepEqual(await resumeOf(client), position(p.U01, false));
    await open(client, p.U01.activity);
    assert.deepEqual(await resumeOf(client), position(p.U01, true));
  });

  it('theo hoạt động vừa học trong cùng Lesson và giữa các Lesson', async () => {
    const p = await t.make.program();
    const sibling = await t.make.activity(p.U01.lesson, { questions: choices(1) });
    const otherLesson = await t.make.lesson(p.U01.unit);
    const other = await t.make.activity(otherLesson, { questions: choices(1) });
    const client = await t.newStudent();
    const firstId = await open(client, p.U01.activity);
    await open(client, sibling);
    assert.deepEqual(await resumeOf(client), position(p.U01, true, sibling));
    await open(client, other); // có thể cùng giây: attempt_id lớn hơn thắng
    assert.deepEqual(await resumeOf(client), position(p.U01, true, other));
    await age(client, p.U01.lesson, 20);
    await age(client, otherLesson, 10);
    await save(client, firstId, p.U01.activity, ['B']); // quay lại bài cũ
    assert.deepEqual(await resumeOf(client), position(p.U01, true));
  });

  it('quay lại bài cũ mà số liệu không đổi vẫn cập nhật vị trí (contract mục 7, updated_at)', async () => {
    const p = await t.make.program();
    const otherLesson = await t.make.lesson(p.U01.unit);
    const other = await t.make.activity(otherLesson, { questions: choices(1) });
    const steps = {
      'API 9': async (client) => open(client, p.U01.activity),
      'API 10': async (client, id) => expectData(await saveRaw(client, id, answersFor(p.U01.activity, ['B']))),
      'API 10 mảng rỗng': async (client, id) => expectData(await saveRaw(client, id, [])),
    };
    for (const [name, step] of Object.entries(steps)) {
      const client = await t.newStudent();
      const id = await open(client, p.U01.activity);
      await save(client, id, p.U01.activity, ['B']);
      await open(client, other);
      await age(client, p.U01.lesson, 20);
      await age(client, otherLesson, 10);
      assert.deepEqual(await resumeOf(client), position(p.U01, true, other), name);
      await step(client, id);
      assert.deepEqual(await resumeOf(client), position(p.U01, true), name);
    }
  });

  it('hai Lesson cùng một giây thì lấy hoạt động có attempt_id lớn hơn', async () => {
    const p = await t.make.program();
    const otherLesson = await t.make.lesson(p.U01.unit);
    const other = await t.make.activity(otherLesson, { questions: choices(1) });
    // Thử cả hai thứ tự, để không đúng nhờ thứ tự lesson_id.
    for (const [first, last] of [[p.U01.activity, other], [other, p.U01.activity]]) {
      const client = await t.newStudent();
      await open(client, first);
      await open(client, last);
      await t.db.query("UPDATE lesson_progress SET updated_at = '2026-12-20 09:00:00' WHERE student_id = ?", [client.student.student_id]);
      assert.deepEqual(await resumeOf(client), position(p.U01, true, last));
    }
  });

  it('GET không đổi vị trí', async () => {
    const p = await t.make.program();
    const other = await t.make.activity(p.U01.lesson, { questions: choices(1) });
    const client = await t.newStudent();
    await open(client, p.U01.activity);
    await age(client, p.U01.lesson, 10);
    const before = await t.db.query('SELECT * FROM lesson_progress');
    for (const url of ['/api/progress', '/api/units', `/api/units/${p.U01.unit.unit_id}/lessons`, `/api/lessons/${p.U01.lesson.lesson_id}`, `/api/activities/${other.activity_id}`]) {
      expectData(await client.get(url));
    }
    assert.deepEqual(await t.db.query('SELECT * FROM lesson_progress'), before);
    assert.deepEqual(await resumeOf(client), position(p.U01, true));
  });

  it('request bị từ chối không đổi vị trí', async () => {
    const p = await t.make.program();
    const otherLesson = await t.make.lesson(p.U01.unit);
    const other = await t.make.activity(otherLesson, { questions: choices(1) });
    const client = await t.newStudent();
    const id = await open(client, other);
    await open(client, p.U01.activity);
    await age(client, otherLesson, 20);
    await age(client, p.U01.lesson, 10);
    expectError(await saveRaw(client, id, answersFor(other, ['KHONG_CO'])), 400, 'INVALID_ANSWER');
    expectError(await client.post(`/api/activities/${p.U02.activity.activity_id}/attempts`), 403, 'UNIT_LOCKED');
    assert.deepEqual(await resumeOf(client), position(p.U01, true));
  });

  it('bỏ qua vị trí không còn hợp lệ, lùi về vị trí hợp lệ gần nhất', async () => {
    const p = await t.make.program();
    const client = await t.newStudent();
    await complete(client, p.U01.activity);
    await open(client, p.U02.activity);
    await age(client, p.U01.lesson, 10);
    assert.deepEqual(await resumeOf(client), position(p.U02, true));

    await setPublished(p.U02.activity, false); // hoạt động bị gỡ
    assert.deepEqual(await resumeOf(client), position(p.U01, false));
    await setPublished(p.U02.activity, true);

    await t.db.query('UPDATE unit SET is_published = FALSE WHERE unit_id = ?', [p.U02.unit.unit_id]); // Unit bị gỡ
    assert.deepEqual(await resumeOf(client), position(p.U01, false));
    await t.db.query('UPDATE unit SET is_published = TRUE WHERE unit_id = ?', [p.U02.unit.unit_id]);

    await t.make.activity(p.U01.lesson, { questions: choices(1) }); // Unit 1 thêm bài bắt buộc nên Unit 2 khóa lại
    assert.deepEqual(await resumeOf(client), position(p.U01, false));

    await setPublished(p.U01.activity, false);
    assert.equal(await resumeOf(client), null);
  });
});

describe('dữ liệu riêng và bền vững', () => {
  it('hai học sinh có tiến độ riêng (FR-11)', async () => {
    const p = await t.make.program();
    const [a, b] = [await t.newStudent(), await t.newStudent()];
    await complete(a, p.U01.activity);
    await open(b, p.U01.activity);
    const [mine, theirs] = [await progressOf(a), await progressOf(b)];
    assert.deepEqual([mine.program.done_activities, theirs.program.done_activities], [1, 0]);
    assert.deepEqual([mine.resume.has_draft, theirs.resume.has_draft], [false, true]);
    assert.deepEqual(await progressOf(await t.newStudent()).then((data) => [data.program.done_activities, data.resume]), [0, null]);
  });

  it('luồng trọn vẹn: đăng ký, chọn Unit, làm bài, nộp, mở Unit 2, đăng xuất, đăng nhập lại', async () => {
    const p = await t.make.program({}, { questionCount: 2 });
    const client = await t.newStudent();
    const units = expectData(await client.get('/api/units'));
    const first = units.find((unit) => unit.access === 'OPEN');
    const [lesson] = expectData(await client.get(`/api/units/${first.unit_id}/lessons`));
    const [listed] = expectData(await client.get(`/api/lessons/${lesson.lesson_id}`)).activities;
    const activity = expectData(await client.get(`/api/activities/${listed.activity_id}`));
    assert.equal(activity.draft, null);

    // Chỉ dùng dữ liệu frontend nhận được, không lấy từ DB.
    const { attempt_id } = expectData(await client.post(`/api/activities/${activity.activity_id}/attempts`), 201);
    const answers = activity.questions.map((question) => ({ question_id: question.question_id, value: question.input.choices[0].id }));
    expectData(await client.put(`/api/attempts/${attempt_id}/answers`, { answers: answers.slice(0, 1) }));
    const result = expectData(await client.post(`/api/attempts/${attempt_id}/submit`, { answers }));
    assert.deepEqual([result.score, result.activity.status, result.unlocked_unit_id], [100, 'DONE', p.U02.unit.unit_id]);

    const before = await progressOf(client);
    assert.deepEqual(before.resume, position(p.U01, false));
    expectNoContent(await client.post('/api/auth/logout'));
    for (const url of ['/api/progress', '/api/units', `/api/activities/${activity.activity_id}`]) {
      expectError(await client.get(url), 401, 'UNAUTHENTICATED');
    }
    const again = await t.loginAgain(client);
    assert.deepEqual(await progressOf(again), before);
    expectData(await again.get(`/api/activities/${p.U02.activity.activity_id}`));
  });
});

describe('không lộ dữ liệu', () => {
  it('mọi response của file này không lộ đáp án và đều no-store', () => {
    for (const res of t.journal) {
      const isResult = res.path.endsWith('/submit') && res.status === 200;
      assertNoLeak(res, { allowKeys: isResult ? ['is_correct', 'correct', 'correct_value'] : [] });
      assert.match(res.headers.get('cache-control') ?? '', /no-store/, `${res.method} ${res.path}`);
    }
  });
});
