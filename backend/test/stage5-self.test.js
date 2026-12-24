// Đợt 2: API 15 lưu và xác nhận bài tự đánh giá (contract mục 6; B2, B13).
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError, assertNoLeak } = require('./helpers/expect');
const { createExtras, SELF_KEYS, putSelf, saveSelf, viewActivity, accessOf } = require('./helpers/extra');

const t = useTestServer();
const x = createExtras(t);
beforeEach(() => t.db.clearData());

const LABELS = [{ id: 'C01', label: 'Mục C01' }, { id: 'C02', label: 'Mục C02' }];

async function setup(options = { checklist: ['C01', 'C02'] }) {
  const unit = await t.make.unit({ code: 'U01', number: 1 });
  const lesson = await t.make.lesson(unit);
  return { unit, lesson, activity: await x.self(lesson, options), client: await t.newStudent() };
}
const body = (overrides = {}) => ({ text_answer: 'My room is small.', checklist: [], confirmed: false, ...overrides });
const rows = () => t.db.query('SELECT * FROM self_assessment ORDER BY self_id');
const selfOf = ({ activity: _a, lesson_progress: _l, unlocked_unit_id: _u, ...self }) => self;

describe('luồng bình thường', () => {
  it('lưu nháp → xác nhận → đánh dấu đủ mục: đúng dạng contract ở từng bước, API 8 trả giống hệt', async () => {
    const s = await setup();
    const check = async (sent, self, activity, lessonDone) => {
      const res = await putSelf(s.client, s.activity, sent);
      assertNoLeak(res, { allowKeys: SELF_KEYS });
      const data = expectData(res);
      assert.deepEqual(data, {
        ...self,
        activity: { latest_score: null, best_score: null, ...activity },
        lesson_progress: { status: lessonDone ? 'DONE' : 'IN_PROGRESS', done_activities: lessonDone ? 1 : 0, total_activities: 1, percent: lessonDone ? 100 : 0 },
        unlocked_unit_id: null,
      });
      const view = await viewActivity(s.client, s.activity);
      assert.deepEqual(view.self_assessment, self);
      assert.deepEqual([view.status, view.percent], [activity.status, activity.percent]);
    };
    const base = { text_answer: 'My room is small.', word_count: 4 };
    const shown = { sample: null, checklist: LABELS };
    await check(body(), { ...base, status: 'DRAFT', checklist: [], confirmed: false, post_submit: null }, { status: 'IN_PROGRESS', percent: 0 }, false);
    await check(body({ confirmed: true }), { ...base, status: 'DRAFT', checklist: [], confirmed: true, post_submit: shown }, { status: 'IN_PROGRESS', percent: 0 }, false);
    await check(body({ confirmed: true, checklist: ['C02'] }), { ...base, status: 'DRAFT', checklist: ['C02'], confirmed: true, post_submit: shown }, { status: 'IN_PROGRESS', percent: 50 }, false);
    await check(body({ confirmed: true, checklist: ['C01', 'C02'] }), { ...base, status: 'DONE', checklist: ['C01', 'C02'], confirmed: true, post_submit: shown }, { status: 'DONE', percent: 100 }, true);
    assert.equal((await rows()).length, 1);
  });

  it('percent theo số mục đã đánh dấu, làm tròn 2 chữ số (BR-04)', async () => {
    const s = await setup({ checklist: ['C01', 'C02', 'C03'] });
    const percent = async (checklist) => (await saveSelf(s.client, s.activity, body({ confirmed: true, checklist }))).activity.percent;
    assert.deepEqual([await percent(['C03']), await percent(['C03', 'C01'])], [33.33, 66.67]);
  });

  it('không có checklist thì xác nhận là DONE', async () => {
    const s = await setup({ checklist: [] });
    const data = await saveSelf(s.client, s.activity, body({ text_answer: null, confirmed: true }));
    assert.deepEqual([data.status, data.text_answer, data.activity.status, data.activity.percent], ['DONE', null, 'DONE', 100]);
    assert.deepEqual(data.post_submit, { sample: null, checklist: [] });
  });

  it('checklist gửi lúc chưa xác nhận: vẫn lưu nhưng chưa hiện nhãn và chưa DONE', async () => {
    const s = await setup({ checklist: ['C01'], labels: false });
    const res = await putSelf(s.client, s.activity, body({ checklist: ['C01'] }));
    const data = expectData(res);
    assertNoLeak(res, { allowKeys: ['checklist', 'post_submit'] });
    assert.deepEqual([data.status, data.checklist, data.post_submit, data.activity.status], ['DRAFT', ['C01'], null, 'IN_PROGRESS']);
    assert.deepEqual([data.activity.percent, data.lesson_progress.done_activities], [100, 0], 'đủ mục nhưng chưa xác nhận thì chưa xong');
    assertNoLeak(await s.client.get(`/api/activities/${s.activity.activity_id}`), { allowKeys: ['checklist', 'post_submit'] });
  });

  it('word_count đếm từ, bỏ qua khoảng trắng thừa', async () => {
    const s = await setup();
    for (const [text_answer, count] of [['one', 1], ['  Em\tcó \n\n một   con mèo. ', 5], ["It's Mi's room.", 3], ['phòng\u00a0ngủ', 2]]) {
      const data = await saveSelf(s.client, s.activity, body({ text_answer }));
      assert.deepEqual([data.word_count, data.text_answer], [count, text_answer]);
    }
  });

  it('chưa viết gì thì word_count là 0', async () => {
    const s = await setup();
    for (const text_answer of ['', '  \n\t', null]) {
      assert.equal((await saveSelf(s.client, s.activity, body({ text_answer }))).word_count, 0);
      assert.equal((await viewActivity(s.client, s.activity)).self_assessment.word_count, 0);
    }
  });

  it('cập nhật vị trí tiếp tục học', async () => {
    const s = await setup();
    await saveSelf(s.client, s.activity, body());
    assert.equal(expectData(await s.client.get('/api/progress')).resume?.activity_id, s.activity.activity_id);
  });
});

describe('đã xác nhận, đã DONE thì không lùi', () => {
  it('gửi confirmed false sau khi xác nhận: giữ true, vẫn lưu bài mới', async () => {
    const s = await setup();
    await saveSelf(s.client, s.activity, body({ confirmed: true }));
    const data = await saveSelf(s.client, s.activity, body({ text_answer: 'New text', checklist: ['C01'], confirmed: false }));
    assert.deepEqual([data.confirmed, data.text_answer, data.checklist], [true, 'New text', ['C01']]);
    assert.deepEqual(data.post_submit.checklist, LABELS);
  });

  it('sửa bài hoặc bỏ đánh dấu sau khi DONE không khóa lại Unit sau', async () => {
    const s = await setup();
    const second = await t.make.simpleUnit({ code: 'U02', number: 2 });
    const done = await saveSelf(s.client, s.activity, body({ confirmed: true, checklist: ['C01', 'C02'] }));
    assert.equal(done.unlocked_unit_id, second.unit.unit_id);
    for (const change of [{ checklist: [] }, { checklist: ['C01'], confirmed: false }]) {
      const data = await saveSelf(s.client, s.activity, body({ text_answer: 'Edited', confirmed: true, ...change }));
      assert.deepEqual([data.status, data.text_answer, data.checklist, data.unlocked_unit_id], ['DONE', 'Edited', change.checklist, null]);
      assert.deepEqual([data.activity.status, data.activity.percent, data.lesson_progress.status], ['DONE', 100, 'DONE']);
      assert.equal((await viewActivity(s.client, s.activity)).percent, 100);
      assert.equal((await accessOf(s.client)).U02, 'OPEN');
    }
  });
});

describe('dữ liệu sai', () => {
  async function rejects(s, sent, field) {
    const before = await rows();
    expectError(await putSelf(s.client, s.activity, sent), 400, 'VALIDATION_ERROR', [field]);
    assert.deepEqual(await rows(), before, 'request sai không được đổi dữ liệu');
  }

  it('bài cần viết mà để trống thì không xác nhận được, nhưng lưu nháp được', async () => {
    const s = await setup({ checklist: ['C01'], content: { completion: { requires_text: true } } });
    for (const text_answer of ['', '   \n\t', null]) await rejects(s, body({ text_answer, confirmed: true }), 'text_answer');
    assert.equal((await saveSelf(s.client, s.activity, body({ text_answer: '' }))).confirmed, false);
    const data = await saveSelf(s.client, s.activity, body({ text_answer: 'Ok', confirmed: true, checklist: ['C01'] }));
    assert.equal(data.status, 'DONE');
  });

  it('bài cần viết đã xác nhận thì không xóa trắng được nữa, kể cả gửi confirmed false', async () => {
    const s = await setup({ checklist: ['C01'], content: { completion: { requires_text: true } } });
    await saveSelf(s.client, s.activity, body({ confirmed: true }));
    for (const confirmed of [true, false]) {
      for (const text_answer of ['', ' \n ', null]) await rejects(s, body({ text_answer, confirmed }), 'text_answer');
    }
    assert.equal((await saveSelf(s.client, s.activity, body({ text_answer: 'Sửa', confirmed: false }))).confirmed, true);
  });

  it('checklist: mục lạ, trùng hoặc sai kiểu', async () => {
    const s = await setup();
    await saveSelf(s.client, s.activity, body({ checklist: ['C01'] }));
    for (const checklist of [['C09'], ['C01', 'C09'], ['C01', 'C01'], ['c01'], ['Mục C01'], [1], [null], [['C01']], [{ id: 'C01' }], 'C01', { C01: true }, 5]) {
      await rejects(s, body({ checklist }), 'checklist');
    }
  });

  it('text_answer: sai kiểu hoặc quá 5000 ký tự', async () => {
    const s = await setup();
    for (const text_answer of [5, true, ['chữ'], { text: 'chữ' }, 'ế'.repeat(5001)]) await rejects(s, body({ text_answer }), 'text_answer');
    for (const text_answer of ['ế'.repeat(5000), '😀'.repeat(5000)]) {
      assert.equal((await saveSelf(s.client, s.activity, body({ text_answer }))).text_answer, text_answer);
    }
    const lone = await s.client.request('PUT', `/api/activities/${s.activity.activity_id}/self-assessment`, { raw: '{"text_answer":"\\ud800","checklist":[],"confirmed":false}' });
    expectError(lone, 400, 'VALIDATION_ERROR', ['text_answer']);
  });

  it('confirmed thiếu hoặc không phải boolean', async () => {
    const s = await setup();
    for (const confirmed of [undefined, null, 'true', 1, 0, []]) await rejects(s, body({ confirmed }), 'confirmed');
    assert.equal((await rows()).length, 0);
  });

  it('thiếu một trong ba trường thì từ chối, không coi là trống', async () => {
    const s = await setup();
    await saveSelf(s.client, s.activity, body({ checklist: ['C01'] }));
    for (const field of ['text_answer', 'checklist', 'confirmed']) await rejects(s, body({ [field]: undefined }), field);
    const before = await rows();
    for (const sent of [{}, []]) expectError(await putSelf(s.client, s.activity, sent), 400, 'VALIDATION_ERROR', ['text_answer', 'checklist', 'confirmed']);
    assert.deepEqual(await rows(), before);
  });

  it('bỏ qua student_id và status gửi thêm', async () => {
    const s = await setup();
    const other = await t.newStudent();
    await saveSelf(s.client, s.activity, body({ student_id: other.student.student_id, status: 'DONE', word_count: 99 }));
    const [row] = await rows();
    assert.deepEqual([row.student_id, row.status, row.word_count], [s.client.student.student_id, 'DRAFT', 4]);
  });
});

describe('quyền', () => {
  it('lỗi theo đúng thứ tự: 401, 400, 404, 403, 409; không ghi gì', async () => {
    const p = await t.make.program({ U03: { is_published: false } });
    const client = await t.newStudent();
    const put = (id, who = client) => who.put(`/api/activities/${id}/self-assessment`, body());
    expectError(await put('abc', t.client()), 401, 'UNAUTHENTICATED');
    for (const id of ['abc', '0', '-1', '1.5', '%zz']) expectError(await put(id), 400, 'INVALID_ID');
    expectError(await put(999999999), 404, 'ACTIVITY_NOT_FOUND');
    expectError(await put((await x.self(p.U01.lesson, { published: false })).activity_id), 404, 'ACTIVITY_NOT_FOUND');
    for (const [code, error] of [['U02', 'UNIT_LOCKED'], ['U03', 'UNIT_NOT_PUBLISHED']]) {
      expectError(await put((await x.self(p[code].lesson)).activity_id), 403, error);
      expectError(await put(p[code].activity.activity_id), 403, error);
    }
    expectError(await put(p.U01.activity.activity_id), 409, 'WRONG_GRADING_MODE');
    expectError(await put((await x.none(p.U01.lesson)).activity_id), 409, 'WRONG_GRADING_MODE');
    assert.deepEqual([await t.db.count('self_assessment'), await t.db.count('lesson_progress')], [0, 0]);
  });

  it('hai tài khoản tách biệt', async () => {
    const s = await setup();
    const other = await t.newStudent();
    await saveSelf(s.client, s.activity, body({ text_answer: 'Của A', confirmed: true, checklist: ['C01', 'C02'] }));
    const seen = await viewActivity(other, s.activity);
    assert.deepEqual([seen.self_assessment, seen.status], [null, 'NOT_STARTED']);
    await saveSelf(other, s.activity, body({ text_answer: 'Của B' }));
    const mine = await viewActivity(s.client, s.activity);
    assert.deepEqual([mine.self_assessment.text_answer, mine.status], ['Của A', 'DONE']);
  });
});

describe('request đồng thời', () => {
  it('lần lưu đầu gửi nhiều request cùng lúc: đều thành công, chỉ một dòng, không trộn nội dung', async () => {
    const s = await setup();
    const sent = Array.from({ length: 12 }, (_, n) => body({ text_answer: `Bản ${n}`, checklist: n % 2 ? ['C01'] : ['C02'] }));
    const results = await Promise.all(sent.map((item) => putSelf(s.client, s.activity, item)));
    results.forEach((res, n) => assert.deepEqual([expectData(res).text_answer, expectData(res).checklist], [sent[n].text_answer, sent[n].checklist]));
    assert.equal((await rows()).length, 1);
    const last = selfOf((await viewActivity(s.client, s.activity)).self_assessment);
    assert.ok(sent.some((item) => item.text_answer === last.text_answer && item.checklist[0] === last.checklist[0]), JSON.stringify(last));
  });

  it('xác nhận và lưu nháp cùng lúc: kết quả cuối vẫn là đã xác nhận', async () => {
    const s = await setup();
    for (let round = 0; round < 5; round += 1) {
      await t.db.query('DELETE FROM self_assessment');
      const sent = [true, false, false].map((confirmed) => putSelf(s.client, s.activity, body({ confirmed })));
      for (const res of await Promise.all(sent)) expectData(res);
      assert.equal((await viewActivity(s.client, s.activity)).self_assessment.confirmed, true);
    }
  });
});
