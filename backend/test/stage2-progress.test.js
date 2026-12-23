// Chặng 2: trạng thái, phần trăm, điểm và nháp ở API 5–8 (contract mục 4, 7; Q9, Q11, Q13–Q16, Q26).
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData } = require('./helpers/expect');

const t = useTestServer();
beforeEach(() => t.db.clearData());

const progress = (status, done, total, percent) => ({
  status, done_activities: done, total_activities: total, percent,
});
const questions = (n) => Array.from({ length: n }, () => t.make.choiceQuestion('A'));
const at = (time) => new Date(`2026-12-20T${time}Z`);

async function unitOf(client, unit) {
  return expectData(await client.get('/api/units')).find((item) => item.unit_id === unit.unit_id);
}
async function lessonOf(client, lesson) {
  return expectData(await client.get(`/api/lessons/${lesson.lesson_id}`));
}
async function activityOf(client, activity) {
  return expectData(await client.get(`/api/activities/${activity.activity_id}`));
}

// Trạng thái hoạt động ở API 7 và API 8 phải khớp nhau.
async function expectActivity(client, lesson, activity, expected) {
  const pick = ({ status, percent, latest_score, best_score }) => ({ status, percent, latest_score, best_score });
  const full = { latest_score: null, best_score: null, ...expected };
  assert.deepEqual(pick(await activityOf(client, activity)), full);
  const listed = (await lessonOf(client, lesson)).activities.find((item) => item.activity_id === activity.activity_id);
  assert.deepEqual(pick(listed), full);
}

// Tiến độ Lesson ở API 6 và API 7 phải khớp nhau.
async function expectLesson(client, lesson, expected) {
  assert.deepEqual((await lessonOf(client, lesson)).progress, expected);
  const list = expectData(await client.get(`/api/units/${lesson.unit_id}/lessons`));
  assert.deepEqual(list.find((item) => item.lesson_id === lesson.lesson_id).progress, expected);
}

// Một Unit, một Lesson, một hoạt động AUTO n câu, một học sinh.
async function setup(n = 2) {
  const unit = await t.make.unit({ code: 'U01' });
  const lesson = await t.make.lesson(unit);
  const activity = await t.make.activity(lesson, { questions: questions(n) });
  const client = await t.newStudent();
  return { unit, lesson, activity, client, student: client.student };
}

describe('hoạt động AUTO (BR-04, Q15)', () => {
  it('chưa có lượt nào: NOT_STARTED, 0, không điểm, không nháp', async () => {
    const s = await setup();
    await expectActivity(s.client, s.lesson, s.activity, { status: 'NOT_STARTED', percent: 0 });
    assert.equal((await activityOf(s.client, s.activity)).draft, null);
  });

  it('nháp trống, nháp 5/10, nháp 1/3', async () => {
    for (const [total, answers, percent] of [[2, [], 0], [10, Array(5).fill('B'), 50], [3, ['A'], 33.33]]) {
      await t.db.clearData();
      const s = await setup(total);
      await t.make.attempt(s.student, s.activity, { answers });
      await expectActivity(s.client, s.lesson, s.activity, { status: 'IN_PROGRESS', percent });
    }
  });

  it('câu đã xóa trả lời (given_value NULL) không được đếm', async () => {
    const s = await setup(4);
    await t.make.attempt(s.student, s.activity, { answers: ['A', null, null] });
    await expectActivity(s.client, s.lesson, s.activity, { status: 'IN_PROGRESS', percent: 25 });
  });

  it('nháp đủ câu chưa nộp: 100% nhưng chưa DONE', async () => {
    const s = await setup(2);
    await t.make.attempt(s.student, s.activity, { answers: ['A', 'A'] });
    await expectActivity(s.client, s.lesson, s.activity, { status: 'IN_PROGRESS', percent: 100 });
    await expectLesson(s.client, s.lesson, progress('IN_PROGRESS', 0, 1, 0));
  });

  it('nộp thiếu câu: 8/10 là 80%, có điểm, chưa DONE (ví dụ SRS mục 4)', async () => {
    const s = await setup(10);
    await t.make.attempt(s.student, s.activity, { answers: [...Array(6).fill('A'), 'B', 'B'], submitted: true, score: 60 });
    await expectActivity(s.client, s.lesson, s.activity, { status: 'IN_PROGRESS', percent: 80, latest_score: 60, best_score: 60 });
    await expectLesson(s.client, s.lesson, progress('IN_PROGRESS', 0, 1, 0));
  });

  it('nộp đủ câu, 0 điểm: vẫn DONE 100%', async () => {
    const s = await setup(2);
    await t.make.finish(s.student, s.activity, 0);
    await expectActivity(s.client, s.lesson, s.activity, { status: 'DONE', percent: 100, latest_score: 0, best_score: 0 });
    await expectLesson(s.client, s.lesson, progress('DONE', 1, 1, 100));
  });

  it('nộp thiếu nhiều lần: lấy lượt nộp mới nhất; có nháp thì lấy theo nháp', async () => {
    const s = await setup(4);
    const submit = (answers, time) => t.make.attempt(s.student, s.activity, { answers, submitted: true, score: 0, submitted_at: at(time) });
    await submit(['B'], '09:00:00');
    await submit(['B', 'B', 'B'], '10:00:00');
    await expectActivity(s.client, s.lesson, s.activity, { status: 'IN_PROGRESS', percent: 75, latest_score: 0, best_score: 0 });
    await t.make.attempt(s.student, s.activity, { answers: ['B', 'B'] });
    await expectActivity(s.client, s.lesson, s.activity, { status: 'IN_PROGRESS', percent: 50, latest_score: 0, best_score: 0 });
  });

  it('làm lại không mất DONE, cả khi có nháp mới lẫn khi nộp thiếu', async () => {
    const s = await setup(2);
    await t.make.attempt(s.student, s.activity, { answers: ['A', 'A'], submitted: true, score: 100, submitted_at: at('09:00:00') });
    await t.make.attempt(s.student, s.activity, { answers: ['B'], submitted: true, score: 0, submitted_at: at('10:00:00') });
    await t.make.attempt(s.student, s.activity, { answers: ['A'] });
    await expectActivity(s.client, s.lesson, s.activity, { status: 'DONE', percent: 100, latest_score: 0, best_score: 100 });
    await expectLesson(s.client, s.lesson, progress('DONE', 1, 1, 100));
  });

  it('thêm câu hỏi sau khi đã nộp đủ thì vẫn DONE (Q16)', async () => {
    const s = await setup(2);
    await t.make.finish(s.student, s.activity, 50);
    await t.make.question(s.activity, t.make.choiceQuestion('A'));
    await expectActivity(s.client, s.lesson, s.activity, { status: 'DONE', percent: 100, latest_score: 50, best_score: 50 });
  });
});

describe('điểm gần nhất và cao nhất (Q26)', () => {
  it('lấy theo submitted_at, không theo thứ tự tạo lượt', async () => {
    const s = await setup(1);
    const submit = (score, time) => t.make.attempt(s.student, s.activity, { answers: ['A'], submitted: true, score, submitted_at: at(time) });
    await submit(66.67, '11:00:00');
    await submit(80, '09:00:00');
    await submit(20, '10:00:00');
    await expectActivity(s.client, s.lesson, s.activity, { status: 'DONE', percent: 100, latest_score: 66.67, best_score: 80 });
  });

  it('nộp cùng một giây thì lấy attempt_id lớn hơn', async () => {
    const s = await setup(1);
    for (const score of [90, 30]) {
      await t.make.attempt(s.student, s.activity, { answers: ['A'], submitted: true, score, submitted_at: at('09:00:00') });
    }
    await expectActivity(s.client, s.lesson, s.activity, { status: 'DONE', percent: 100, latest_score: 30, best_score: 90 });
  });
});

describe('hoạt động SELF và NONE (Q15)', () => {
  for (const mode of ['SELF', 'NONE']) {
    it(`${mode} đọc trạng thái từ self_assessment, không có điểm`, async () => {
      const unit = await t.make.unit();
      const lesson = await t.make.lesson(unit);
      const activity = await t.make.activity(lesson, { grading_mode: mode });
      const [fresh, drafting, done] = [await t.newStudent(), await t.newStudent(), await t.newStudent()];
      await t.make.selfAssessment(drafting.student, activity, { status: 'DRAFT', confirmed: false, text_answer: 'Bài nháp' });
      await t.make.selfAssessment(done.student, activity);
      await expectActivity(fresh, lesson, activity, { status: 'NOT_STARTED', percent: 0 });
      await expectActivity(drafting, lesson, activity, { status: 'IN_PROGRESS', percent: 0 });
      await expectActivity(done, lesson, activity, { status: 'DONE', percent: 100 });
      await expectLesson(done, lesson, progress('DONE', 1, 1, 100));
    });
  }
});

describe('nháp ở API 8', () => {
  it('trả đúng câu đã lưu 5/10, còn nguyên khi đăng nhập lại', async () => {
    const s = await setup(10);
    const answers = ['A', undefined, 'B', undefined, 'C', undefined, 'A', undefined, 'B'];
    const attemptId = await t.make.attempt(s.student, s.activity, { answers });
    const expected = answers.flatMap((value, index) =>
      value === undefined ? [] : [{ question_id: s.activity.questions[index].question_id, value }]
    );
    for (const client of [s.client, await t.loginAgain(s.client)]) {
      const { draft } = await activityOf(client, s.activity);
      assert.deepEqual(Object.keys(draft).sort(), ['answers', 'attempt_id']);
      assert.equal(draft.attempt_id, attemptId);
      assert.deepEqual([...draft.answers].sort((x, y) => x.question_id - y.question_id), expected);
    }
  });

  it('nháp trống trả answers rỗng', async () => {
    const s = await setup();
    const attemptId = await t.make.attempt(s.student, s.activity);
    assert.deepEqual((await activityOf(s.client, s.activity)).draft, { attempt_id: attemptId, answers: [] });
  });

  it('câu đã xóa trả lời không có trong draft.answers (Q39)', async () => {
    const s = await setup(3);
    const attemptId = await t.make.attempt(s.student, s.activity, { answers: [null, 'B', null] });
    assert.deepEqual((await activityOf(s.client, s.activity)).draft, {
      attempt_id: attemptId, answers: [{ question_id: s.activity.questions[1].question_id, value: 'B' }],
    });
  });

  it('giữ nguyên văn câu trả lời điền chữ', async () => {
    const s = await setup(0);
    const activity = await t.make.activity(s.lesson, { activity_type: 'FILL_BLANK', questions: [t.make.textQuestion('bút chì')] });
    await t.make.attempt(s.student, activity, { answers: ['  Bút   CHÌ '] });
    const { draft } = await activityOf(s.client, activity);
    assert.equal(draft.answers[0].value, '  Bút   CHÌ ');
  });

  it('lượt đã nộp không phải nháp; làm lại thì trả nháp mới', async () => {
    const s = await setup(1);
    await t.make.finish(s.student, s.activity, 0);
    assert.equal((await activityOf(s.client, s.activity)).draft, null);
    const attemptId = await t.make.attempt(s.student, s.activity, { answers: ['C'] });
    assert.deepEqual((await activityOf(s.client, s.activity)).draft, {
      attempt_id: attemptId, answers: [{ question_id: s.activity.questions[0].question_id, value: 'C' }],
    });
  });
});

describe('tổng hợp Lesson và Unit (BR-05, Q13, Q14)', () => {
  it('chỉ đếm hoạt động bắt buộc đã xuất bản; percent làm tròn 2 chữ số', async () => {
    const s = await setup(1);
    const second = await t.make.lesson(s.unit);
    const other = await t.make.activity(second, { questions: questions(1) });
    await t.make.activity(second, { questions: questions(1) });
    await t.make.activity(second, { required: false, questions: questions(1) });
    await t.make.activity(second, { published: false, questions: questions(1) });
    assert.deepEqual((await unitOf(s.client, s.unit)).progress, progress('NOT_STARTED', 0, 3, 0));
    await t.make.finish(s.student, s.activity);
    await expectLesson(s.client, s.lesson, progress('DONE', 1, 1, 100));
    await expectLesson(s.client, second, progress('NOT_STARTED', 0, 2, 0));
    assert.deepEqual((await unitOf(s.client, s.unit)).progress, progress('IN_PROGRESS', 1, 3, 33.33));
    await t.make.finish(s.student, other);
    await expectLesson(s.client, second, progress('IN_PROGRESS', 1, 2, 50));
    assert.deepEqual((await unitOf(s.client, s.unit)).progress, progress('IN_PROGRESS', 2, 3, 66.67));
  });

  it('làm hoạt động không bắt buộc thì IN_PROGRESS nhưng không tăng số đếm', async () => {
    const s = await setup(1);
    const optional = await t.make.activity(s.lesson, { required: false, questions: questions(1) });
    await t.make.finish(s.student, optional, 100);
    await expectActivity(s.client, s.lesson, optional, { status: 'DONE', percent: 100, latest_score: 100, best_score: 100 });
    await expectLesson(s.client, s.lesson, progress('IN_PROGRESS', 0, 1, 0));
    assert.deepEqual((await unitOf(s.client, s.unit)).progress, progress('IN_PROGRESS', 0, 1, 0));
  });

  it('chỉ có hoạt động không bắt buộc: 0/0, không bao giờ DONE', async () => {
    const unit = await t.make.unit();
    const lesson = await t.make.lesson(unit);
    const optional = await t.make.activity(lesson, { required: false, questions: questions(1) });
    const client = await t.newStudent();
    await expectLesson(client, lesson, progress('NOT_STARTED', 0, 0, 0));
    await t.make.finish(client.student, optional, 100);
    await expectLesson(client, lesson, progress('IN_PROGRESS', 0, 0, 0));
    assert.deepEqual((await unitOf(client, unit)).progress, progress('IN_PROGRESS', 0, 0, 0));
  });

  it('hoạt động đã gỡ xuất bản: lượt làm cũ không tính vào đâu', async () => {
    const s = await setup(1);
    const hidden = await t.make.activity(s.lesson, { published: false, questions: questions(1) });
    await t.make.finish(s.student, hidden, 100);
    await expectLesson(s.client, s.lesson, progress('NOT_STARTED', 0, 1, 0));
    assert.deepEqual((await unitOf(s.client, s.unit)).progress, progress('NOT_STARTED', 0, 1, 0));
  });

  it('Unit chưa xuất bản có tổng 0/0, kể cả khi đã có lượt làm', async () => {
    const p = await t.make.program({ U02: { is_published: false } });
    const client = await t.newStudent();
    await t.make.finish(client.student, p.U02.activity, 100);
    const unit = await unitOf(client, p.U02.unit);
    assert.equal(unit.access, 'COMING_SOON');
    assert.deepEqual(unit.progress, progress('NOT_STARTED', 0, 0, 0));
  });

  it('Unit đang khóa vẫn hiện tổng số hoạt động (ví dụ contract API 5)', async () => {
    const p = await t.make.program();
    await t.make.activity(p.U02.lesson, { questions: questions(1) });
    const unit = await unitOf(await t.newStudent(), p.U02.unit);
    assert.equal(unit.access, 'LOCKED');
    assert.deepEqual(unit.progress, progress('NOT_STARTED', 0, 2, 0));
  });

  it('tính từ lượt làm thật, bỏ qua số cũ trong lesson_progress (Q11)', async () => {
    const s = await setup(1);
    await t.make.finish(s.student, s.activity);
    await t.make.insert('lesson_progress', {
      student_id: s.student.student_id, lesson_id: s.lesson.lesson_id,
      done_activities: 1, total_activities: 1, percent: 100, status: 'DONE', last_activity_id: s.activity.activity_id,
    });
    await t.make.activity(s.lesson, { questions: questions(1) }); // import thêm bài sau đó
    await expectLesson(s.client, s.lesson, progress('IN_PROGRESS', 1, 2, 50));
    assert.deepEqual((await unitOf(s.client, s.unit)).progress, progress('IN_PROGRESS', 1, 2, 50));
  });

  it('published và required chỉ tính khi đúng bằng JSON true (Q9)', async () => {
    const s = await setup(1);
    for (const value of ['true', 1, null, undefined, {}]) {
      await t.make.activity(s.lesson, { published: value, questions: questions(1) });
      const optional = await t.make.activity(s.lesson, { required: value, questions: questions(1) });
      assert.equal((await activityOf(s.client, optional)).required, false, `required = ${JSON.stringify(value)}`);
    }
    const lesson = await lessonOf(s.client, s.lesson);
    assert.equal(lesson.activities.length, 6, 'chỉ hiện hoạt động có published đúng bằng true');
    assert.equal(lesson.progress.total_activities, 1);
  });
});

describe('dữ liệu riêng của từng học sinh', () => {
  it('B không thấy nháp, điểm, tiến độ của A', async () => {
    const s = await setup(2);
    const second = await t.make.activity(s.lesson, { questions: questions(2) });
    const b = await t.newStudent();
    await t.make.finish(s.student, s.activity, 70);
    await t.make.attempt(s.student, second, { answers: ['A'] });
    for (const activity of [s.activity, second]) {
      await expectActivity(b, s.lesson, activity, { status: 'NOT_STARTED', percent: 0 });
      assert.equal((await activityOf(b, activity)).draft, null);
    }
    await expectLesson(b, s.lesson, progress('NOT_STARTED', 0, 2, 0));
    assert.deepEqual((await unitOf(b, s.unit)).progress, progress('NOT_STARTED', 0, 2, 0));

    const attemptId = await t.make.attempt(b.student, second, { answers: ['C', 'C'] });
    assert.equal((await activityOf(b, second)).draft.attempt_id, attemptId);
    await expectActivity(b, s.lesson, second, { status: 'IN_PROGRESS', percent: 100 });
    await expectActivity(s.client, s.lesson, second, { status: 'IN_PROGRESS', percent: 50 });
    await expectLesson(s.client, s.lesson, progress('IN_PROGRESS', 1, 2, 50));
  });
});

describe('GET không ghi dữ liệu', () => {
  it('mở mọi trang nhiều lần không tạo lượt làm hay tiến độ', async () => {
    const p = await t.make.program();
    const client = await t.newStudent();
    const tables = ['attempt', 'attempt_answer', 'lesson_progress', 'self_assessment', 'student_can_do'];
    const snapshot = async () => [
      ...(await Promise.all(tables.map((table) => t.db.count(table)))),
      await t.db.one('SELECT * FROM student WHERE student_id = ?', [client.student.student_id]),
    ];
    const before = await snapshot();
    assert.deepEqual(before.slice(0, -1), [0, 0, 0, 0, 0]);
    for (let round = 0; round < 2; round += 1) {
      expectData(await client.get('/api/units'));
      expectData(await client.get(`/api/units/${p.U01.unit.unit_id}/lessons`));
      await lessonOf(client, p.U01.lesson);
      await activityOf(client, p.U01.activity);
    }
    assert.deepEqual(await snapshot(), before);
  });
});
