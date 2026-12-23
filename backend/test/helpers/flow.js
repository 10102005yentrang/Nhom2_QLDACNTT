// Các bước làm bài qua API 9, 10, 11 và đọc thẳng trạng thái lượt trong DB.
const { expectData } = require('./expect');

const urls = {
  open: (activity) => `/api/activities/${activity.activity_id}/attempts`,
  save: (attemptId) => `/api/attempts/${attemptId}/answers`,
  submit: (attemptId) => `/api/attempts/${attemptId}/submit`,
};

// answersFor(activity, ['A', undefined, null]): bỏ qua undefined, giữ null để xóa câu.
function answersFor(activity, values) {
  return values.flatMap((value, index) =>
    value === undefined ? [] : [{ question_id: activity.questions[index].question_id, value }]
  );
}

const openRaw = (client, activity) => client.post(urls.open(activity));
const saveRaw = (client, attemptId, answers) => client.put(urls.save(attemptId), { answers });
const submitRaw = (client, attemptId, answers) =>
  client.post(urls.submit(attemptId), answers === undefined ? undefined : { answers });

// Mở lượt, trả attempt_id.
async function open(client, activity) {
  const res = await openRaw(client, activity);
  return expectData(res, res.status === 200 ? 200 : 201).attempt_id;
}
const save = async (client, attemptId, activity, values) =>
  expectData(await saveRaw(client, attemptId, answersFor(activity, values)));
const submit = async (client, attemptId, activity, values) =>
  expectData(await submitRaw(client, attemptId, values && answersFor(activity, values)));

// Làm trọn một lượt mới, trả kết quả API 11.
async function complete(client, activity, values = activity.questions.map(() => 'A')) {
  return submit(client, await open(client, activity), activity, values);
}

// Ảnh chụp đầy đủ một lượt trong DB để so trước và sau.
async function attemptState(db, attemptId) {
  return {
    attempt: await db.one('SELECT * FROM attempt WHERE attempt_id = ?', [attemptId]),
    answers: await db.query(
      'SELECT question_id, given_value, is_correct FROM attempt_answer WHERE attempt_id = ? ORDER BY question_id',
      [attemptId]
    ),
  };
}

module.exports = { urls, answersFor, openRaw, saveRaw, submitRaw, open, save, submit, complete, attemptState };
