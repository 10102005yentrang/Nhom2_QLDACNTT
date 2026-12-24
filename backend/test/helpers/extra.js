// Dữ liệu mẫu và đường dẫn cho API 13–20 (Đợt 2). Nội dung tự viết.
const { canary, expectData } = require('./expect');

const urls = {
  self: (activity) => `/api/activities/${activity.activity_id}/self-assessment`,
  confirm: (activity) => `/api/activities/${activity.activity_id}/confirm`,
  activity: (activity) => `/api/activities/${activity.activity_id}`,
  canDo: (unit) => `/api/units/${unit.unit_id}/can-do`,
  canDoItem: (item) => `/api/can-do/${item.can_do_id}`,
  password: '/api/auth/password',
};

// Khóa của self_assessment được phép có sau khi xác nhận.
const SELF_KEYS = ['checklist', 'post_submit', 'sample'];

function createExtras(t) {
  let seq = 0;
  const next = () => (seq += 1);

  // keys: một hoặc nhiều đáp án, đáp án đầu là đáp án chính. Lưu đúng dạng importer lưu.
  const multiChoice = (...keys) => {
    const question = t.make.multiChoiceQuestion(keys[0]);
    question.options_json.grading_codec = 'UNORDERED_ID_SET';
    return { ...question, answers: keys.map((ids) => JSON.stringify([...ids].sort())) };
  };
  const multiField = (...keys) => {
    const question = t.make.multiFieldQuestion(keys[0]);
    question.options_json.grading_codec = 'NORMALIZED_FIELDS';
    return { ...question, answers: keys.map((fields) => JSON.stringify(fields)) };
  };

  // checklist: danh sách id. content ghi đè content_json: requires_text nằm trong completion (B15),
  // self_items và self_study_note nằm ở gốc.
  const self = (lesson, { checklist = [], labels = true, content = {}, ...options } = {}) =>
    t.make.activity(lesson, {
      grading_mode: 'SELF',
      ...options,
      content: {
        checklist: checklist.map((id) => ({ id, label: labels ? `Mục ${id}` : canary('checklist'), note: canary('checklist-note') })),
        ...content,
      },
    });
  const none = (lesson, options = {}) => t.make.activity(lesson, { grading_mode: 'NONE', ...options });

  async function vocabulary(unit, overrides = {}) {
    const n = next();
    const row = {
      unit_id: unit.unit_id, word: `word${n}`, phonetic: null, part_of_speech: 'n',
      meaning_vi: `nghĩa ${n}`, example: null, audio_id: null, ...overrides,
    };
    return { vocab_id: await t.make.insert('vocabulary', row), ...row };
  }

  async function canDo(unit, overrides = {}) {
    const n = next();
    const row = { unit_id: unit.unit_id, sort_order: n, statement: `Em làm được việc thử ${n}`, ...overrides };
    return { can_do_id: await t.make.insert('can_do_item', row), ...row };
  }

  const setPublished = (activity, published) =>
    t.db.query("UPDATE activity SET content_json = JSON_SET(content_json, '$.published', CAST(? AS JSON)) WHERE activity_id = ?", [
      JSON.stringify(published), activity.activity_id,
    ]);

  return { multiChoice, multiField, self, none, vocabulary, canDo, setPublished };
}

const putSelf = (client, activity, body) => client.put(urls.self(activity), body);
const saveSelf = async (client, activity, body) => expectData(await putSelf(client, activity, body));
const confirmRaw = (client, activity) => client.post(urls.confirm(activity));
const confirm = async (client, activity) => expectData(await confirmRaw(client, activity));
const viewActivity = async (client, activity) => expectData(await client.get(urls.activity(activity)));
// Quyền của từng Unit theo mã: { U01: 'OPEN', U02: 'LOCKED' }.
const accessOf = async (client) =>
  Object.fromEntries(expectData(await client.get('/api/units')).map((unit) => [unit.code, unit.access]));

module.exports = { createExtras, urls, SELF_KEYS, putSelf, saveSelf, confirmRaw, confirm, viewActivity, accessOf };
