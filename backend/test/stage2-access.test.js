// Chặng 2: đăng nhập, thứ tự kiểm tra lỗi, khóa Unit ở API 5–8 (contract mục 4, 7; Q9–Q13).
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError, assertNoLeak } = require('./helpers/expect');

const t = useTestServer();
beforeEach(() => t.db.clearData());

const lessonsOf = (unit) => `/api/units/${unit.unit_id}/lessons`;
const lessonUrl = (lesson) => `/api/lessons/${lesson.lesson_id}`;
const activityUrl = (activity) => `/api/activities/${activity.activity_id}`;
const urlsOf = (built) => [lessonsOf(built.unit), lessonUrl(built.lesson), activityUrl(built.activity)];

// { U01: 'OPEN', ... } theo góc nhìn của một học sinh.
async function accessMap(client) {
  return Object.fromEntries(expectData(await client.get('/api/units')).map((unit) => [unit.code, unit.access]));
}

async function expectOpen(client, built) {
  for (const url of urlsOf(built)) expectData(await client.get(url));
}

async function expectBlocked(client, built, code) {
  for (const url of urlsOf(built)) {
    const res = await client.get(url);
    expectError(res, 403, code);
    assertNoLeak(res);
  }
}

describe('yêu cầu đăng nhập', () => {
  it('chưa đăng nhập, đã đăng xuất hoặc cookie hỏng đều trả 401, trước mọi lỗi khác', async () => {
    const p = await t.make.program();
    const loggedOut = await t.newStudent();
    expectData(await loggedOut.get('/api/units'));
    await loggedOut.post('/api/auth/logout');
    const broken = t.client();
    broken.session = 'a.b.c';
    const urls = [
      '/api/units', ...urlsOf(p.U01), ...urlsOf(p.U02),
      '/api/units/abc/lessons', '/api/lessons/0', '/api/activities/abc',
      '/api/units/999999/lessons', '/api/lessons/999999', '/api/activities/999999',
    ];
    for (const client of [t.client(), loggedOut, broken]) {
      for (const url of urls) expectError(await client.get(url), 401, 'UNAUTHENTICATED');
    }
  });
});

describe('ID trên đường dẫn', () => {
  const targets = [
    [(id) => `/api/units/${id}/lessons`, 'UNIT_NOT_FOUND'],
    [(id) => `/api/lessons/${id}`, 'LESSON_NOT_FOUND'],
    [(id) => `/api/activities/${id}`, 'ACTIVITY_NOT_FOUND'],
  ];

  it('không phải số nguyên dương trả 400 INVALID_ID', async () => {
    const p = await t.make.program();
    const client = await t.newStudent();
    const suffix = [p.U01.unit.unit_id, p.U01.lesson.lesson_id, p.U01.activity.activity_id];
    for (const [index, [url]] of targets.entries()) {
      for (const id of ['0', '-1', '1.5', 'abc', '1e1', '0x1', `${suffix[index]}abc`, `${suffix[index]}%20OR%201=1`, 'null', 'undefined', '%20', '+1', '١']) {
        expectError(await client.get(url(id)), 400, 'INVALID_ID');
      }
    }
  });

  it('hỏng mã hóa URL trả 400 INVALID_ID (Q31)', async () => {
    const client = await t.newStudent();
    for (const [url] of targets) {
      for (const id of ['%zz', '%', '%E0%A4%A']) expectError(await client.get(url(id)), 400, 'INVALID_ID');
    }
  });

  it('không tồn tại trả 404 đúng mã của từng loại', async () => {
    const client = await t.newStudent();
    for (const [url, code] of targets) expectError(await client.get(url(999999999)), 404, code);
  });

  // Contract không nói số quá lớn là sai dạng hay không tồn tại; chỉ cấm lỗi 500.
  it('số vượt BIGINT trả 400 hoặc 404', async () => {
    const client = await t.newStudent();
    for (const [url, code] of targets) {
      for (const id of ['9007199254740993', '99999999999999999999999']) {
        const res = await client.get(url(id));
        expectError(res, ...(res.status === 404 ? [404, code] : [400, 'INVALID_ID']));
      }
    }
  });
});

describe('thứ tự kiểm tra 404 rồi 403 (Q10)', () => {
  it('hoạt động chưa xuất bản là 404, kể cả trong Unit khóa hoặc chưa xuất bản', async () => {
    const p = await t.make.program({ U03: { is_published: false } });
    const client = await t.newStudent();
    for (const code of ['U01', 'U02', 'U03']) {
      const hidden = await t.make.activity(p[code].lesson, { published: false, questions: [t.make.choiceQuestion('A')] });
      const res = await client.get(activityUrl(hidden));
      expectError(res, 404, 'ACTIVITY_NOT_FOUND');
      assertNoLeak(res);
    }
  });

  it('Unit chưa xuất bản và chưa tới lượt trả UNIT_NOT_PUBLISHED, không phải UNIT_LOCKED', async () => {
    const p = await t.make.program({ U03: { is_published: false } });
    await expectBlocked(await t.newStudent(), p.U03, 'UNIT_NOT_PUBLISHED');
  });
});

describe('mở khóa Unit (BR-01)', () => {
  it('học sinh mới: Unit 1 mở, phần còn lại khóa, gọi thẳng API cũng bị chặn', async () => {
    const p = await t.make.program({ U04: { is_published: false } });
    const client = await t.newStudent();
    assert.deepEqual(await accessMap(client), { U01: 'OPEN', U02: 'LOCKED', U03: 'LOCKED', R1: 'LOCKED', U04: 'COMING_SOON' });
    await expectOpen(client, p.U01);
    for (const code of ['U02', 'U03', 'R1']) await expectBlocked(client, p[code], 'UNIT_LOCKED');
    await expectBlocked(client, p.U04, 'UNIT_NOT_PUBLISHED');
  });

  it('Unit 1 DONE thì mở Unit 2, dù 0 điểm; Unit 3 vẫn khóa; Unit 1 vẫn vào được', async () => {
    const p = await t.make.program();
    const client = await t.newStudent();
    await t.make.finish(client.student, p.U01.activity, 0);
    assert.deepEqual(await accessMap(client), { U01: 'OPEN', U02: 'OPEN', U03: 'LOCKED', R1: 'LOCKED', U04: 'LOCKED' });
    await expectOpen(client, p.U01);
    await expectOpen(client, p.U02);
    await expectBlocked(client, p.U03, 'UNIT_LOCKED');
  });

  it('nháp đủ câu chưa nộp, hoặc nộp thiếu câu, không mở Unit 2', async () => {
    const p = await t.make.program({}, { questionCount: 2 });
    const drafting = await t.newStudent();
    await t.make.attempt(drafting.student, p.U01.activity, { answers: ['A', 'A'] });
    const partial = await t.newStudent();
    await t.make.attempt(partial.student, p.U01.activity, { answers: ['A'], submitted: true, score: 50 });
    for (const client of [drafting, partial]) {
      assert.equal((await accessMap(client)).U02, 'LOCKED');
      await expectBlocked(client, p.U02, 'UNIT_LOCKED');
    }
  });

  it('phải xong mọi hoạt động bắt buộc ở mọi Lesson, gồm cả SELF và NONE', async () => {
    const p = await t.make.program();
    const second = await t.make.lesson(p.U01.unit);
    const self = await t.make.activity(second, { grading_mode: 'SELF' });
    const none = await t.make.activity(second, { grading_mode: 'NONE' });
    const client = await t.newStudent();
    const { student } = client;
    await t.make.finish(student, p.U01.activity);
    assert.equal((await accessMap(client)).U02, 'LOCKED');
    await t.make.finish(student, none);
    assert.equal((await accessMap(client)).U02, 'LOCKED');
    await t.make.selfAssessment(student, self, { status: 'DRAFT', confirmed: false });
    assert.equal((await accessMap(client)).U02, 'LOCKED');
    await t.db.query("UPDATE self_assessment SET status = 'DONE', confirmed = TRUE WHERE activity_id = ?", [self.activity_id]);
    assert.equal((await accessMap(client)).U02, 'OPEN');
  });

  it('hoạt động không bắt buộc hoặc chưa xuất bản không chặn Unit sau', async () => {
    const p = await t.make.program();
    await t.make.activity(p.U01.lesson, { required: false, questions: [t.make.choiceQuestion('A')] });
    await t.make.activity(p.U01.lesson, { published: false, questions: [t.make.choiceQuestion('A')] });
    const client = await t.newStudent();
    await t.make.finish(client.student, p.U01.activity);
    assert.equal((await accessMap(client)).U02, 'OPEN');
  });

  it('Unit không có hoạt động bắt buộc thì không bao giờ DONE, không tự mở Unit sau (BR-05)', async () => {
    const first = await t.make.unit({ code: 'U01', number: 1 });
    const lesson = await t.make.lesson(first);
    const optional = await t.make.activity(lesson, { required: false, questions: [t.make.choiceQuestion('A')] });
    const second = await t.make.simpleUnit({ code: 'U02', number: 2 });
    const client = await t.newStudent();
    await t.make.finish(client.student, optional, 100);
    assert.deepEqual(await accessMap(client), { U01: 'OPEN', U02: 'LOCKED' });
    await expectBlocked(client, second, 'UNIT_LOCKED');
  });

  it('Unit đầu tiên tính theo sort_order, không theo id hay Review đứng trước', async () => {
    const third = await t.make.simpleUnit({ code: 'U02', number: 2, sort_order: 30 });
    const second = await t.make.simpleUnit({ code: 'U01', number: 1, sort_order: 20 });
    await t.make.simpleUnit({ code: 'R1', number: 1, unit_type: 'REVIEW', sort_order: 10 });
    const client = await t.newStudent();
    assert.deepEqual(await accessMap(client), { R1: 'LOCKED', U01: 'OPEN', U02: 'LOCKED' });
    await expectOpen(client, second);
    await expectBlocked(client, third, 'UNIT_LOCKED');
  });

  it('Unit 1 chưa xuất bản thì Sắp có, Unit 2 không được mở thay', async () => {
    const p = await t.make.program({ U01: { is_published: false } });
    const client = await t.newStudent();
    const access = await accessMap(client);
    assert.equal(access.U01, 'COMING_SOON');
    assert.equal(access.U02, 'LOCKED');
    await expectBlocked(client, p.U01, 'UNIT_NOT_PUBLISHED');
  });

  it('không tin số trong lesson_progress (Q11)', async () => {
    const p = await t.make.program();
    const client = await t.newStudent();
    await t.make.insert('lesson_progress', {
      student_id: client.student.student_id, lesson_id: p.U01.lesson.lesson_id,
      done_activities: 1, total_activities: 1, percent: 100, status: 'DONE', last_activity_id: p.U01.activity.activity_id,
    });
    assert.equal((await accessMap(client)).U02, 'LOCKED');
    await expectBlocked(client, p.U02, 'UNIT_LOCKED');
  });

  it('hai học sinh có quyền riêng', async () => {
    const p = await t.make.program();
    const [a, b] = [await t.newStudent(), await t.newStudent()];
    await t.make.finish(a.student, p.U01.activity);
    await expectOpen(a, p.U02);
    await expectBlocked(b, p.U02, 'UNIT_LOCKED');
    assert.equal((await accessMap(b)).U02, 'LOCKED');
  });
});

describe('Review (BR-07, Q12)', () => {
  it('mở khi xong đủ Unit 1–3 và không chặn Unit 4', async () => {
    const p = await t.make.program();
    const client = await t.newStudent();
    for (const code of ['U01', 'U02']) await t.make.finish(client.student, p[code].activity);
    assert.deepEqual(await accessMap(client), { U01: 'OPEN', U02: 'OPEN', U03: 'OPEN', R1: 'LOCKED', U04: 'LOCKED' });
    await expectBlocked(client, p.R1, 'UNIT_LOCKED');
    await t.make.finish(client.student, p.U03.activity);
    assert.deepEqual(await accessMap(client), { U01: 'OPEN', U02: 'OPEN', U03: 'OPEN', R1: 'OPEN', U04: 'OPEN' });
    await expectOpen(client, p.R1);
    await expectOpen(client, p.U04);
  });

  it('thiếu một trong ba Unit của nhóm thì khóa', async () => {
    const built = [];
    for (const number of [1, 2]) built.push(await t.make.simpleUnit({ code: `U0${number}`, number }));
    const review = await t.make.simpleUnit({ code: 'R1', number: 1, unit_type: 'REVIEW' });
    const client = await t.newStudent();
    for (const item of built) await t.make.finish(client.student, item.activity);
    assert.equal((await accessMap(client)).R1, 'LOCKED');
    await expectBlocked(client, review, 'UNIT_LOCKED');
  });

  it('Review 2 xét Unit 4–6, không xét Unit 1–3', async () => {
    const built = {};
    for (const number of [1, 2, 3, 4, 5, 6]) built[number] = await t.make.simpleUnit({ code: `U0${number}`, number });
    await t.make.simpleUnit({ code: 'R2', number: 2, unit_type: 'REVIEW' });
    const client = await t.newStudent();
    for (const number of [1, 2, 3]) await t.make.finish(client.student, built[number].activity);
    assert.equal((await accessMap(client)).R2, 'LOCKED');
    for (const number of [4, 5, 6]) await t.make.finish(client.student, built[number].activity);
    assert.equal((await accessMap(client)).R2, 'OPEN');
  });

  it('Review chưa xuất bản là COMING_SOON dù đủ điều kiện', async () => {
    const p = await t.make.program({ R1: { is_published: false } });
    const client = await t.newStudent();
    for (const code of ['U01', 'U02', 'U03']) await t.make.finish(client.student, p[code].activity);
    assert.equal((await accessMap(client)).R1, 'COMING_SOON');
    await expectBlocked(client, p.R1, 'UNIT_NOT_PUBLISHED');
  });
});
