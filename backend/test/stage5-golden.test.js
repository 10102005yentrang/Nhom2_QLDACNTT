// Đợt 2: chuẩn hóa ở JavaScript phải trùng importer Python (B5). Ca và kết quả mong đợi nằm ở
// db/content_import/golden_vectors.json, do chính norm/encode của Python sinh ra.
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError } = require('./helpers/expect');
const { answersFor, saveRaw, open, complete, attemptState } = require('./helpers/flow');
const { normalizeText } = require('../src/utils/text');
const { vectors } = require('../db/content_import/golden_vectors.json');

const t = useTestServer();
beforeEach(() => t.db.clearData());

async function setup(questions) {
  const unit = await t.make.unit({ code: 'U01' });
  const lesson = await t.make.lesson(unit);
  const activity = await t.make.activity(lesson, { questions });
  return { activity, client: await t.newStudent() };
}
const choiceSpec = ({ choices, expected }) => ({
  options_json: { input: { type: 'MULTI_CHOICE', choices: choices.map((id) => ({ id, label: id })), min_selected: 1 }, grading_codec: 'UNORDERED_ID_SET' },
  answers: [expected ?? '["không có"]'],
});
const fieldSpec = (fields, accepted) => ({
  options_json: { input: { type: 'MULTI_FIELD', fields: fields.map((id) => ({ id, label: id })) }, grading_codec: 'NORMALIZED_FIELDS' },
  answers: [accepted],
});
// Chuẩn hóa khác nhau nhưng bộ chấm cố ý bỏ qua (contract mục 7). Mọi cặp khác vẫn phải bị chấm sai.
const FORGIVEN = ['curly apostrophe is not straight', 'trailing dot counts'];
const valid = (items) => items.filter((item) => item.expected !== null);
const rejected = (items) => items.filter((item) => item.expected === null);
const wrongNames = (items, results, isCorrect) =>
  items.filter((_, index) => results[index].is_correct !== isCorrect).map((item) => item.name);

describe('golden vector dùng chung với importer', () => {
  it('TEXT: mọi cách viết đều khớp dạng chuẩn hóa mà Python lưu', async () => {
    const items = valid(vectors.text);
    const s = await setup(items.map((item) => t.make.textQuestion(item.expected)));
    const data = await complete(s.client, s.activity, items.map((item) => item.input));
    assert.deepEqual(wrongNames(items, data.results, true), []);
  });

  it('TEXT: hai chuỗi Python coi là khác nhau thì JavaScript cũng vậy', async () => {
    const items = vectors.text_not_equal;
    const s = await setup(items.map((item) => t.make.textQuestion(item.other)));
    const data = await complete(s.client, s.activity, items.map((item) => item.input));
    assert.deepEqual(items.filter((item) => normalizeText(item.input) === normalizeText(item.other)), []);
    assert.deepEqual(wrongNames(items, data.results, false), FORGIVEN);
  });

  it('MULTI_FIELD: từng ô chuẩn hóa như TEXT', async () => {
    const [same, other] = [valid(vectors.text), vectors.text_not_equal];
    const cell = (value) => JSON.stringify({ F01: value });
    const s = await setup([...same.map((item) => cell(item.expected)), ...other.map((item) => cell(item.other))].map((key) => fieldSpec(['F01'], key)));
    const data = await complete(s.client, s.activity, [...same, ...other].map((item) => ({ F01: item.input })));
    assert.deepEqual(wrongNames(same, data.results, true), []);
    assert.deepEqual(wrongNames(other, data.results.slice(same.length), false), FORGIVEN);
  });

  it('MULTI_FIELD: khớp chuỗi JSON mà Python lưu, kể cả thứ tự khóa và ký tự phải escape', async () => {
    const items = valid(vectors.fields);
    const s = await setup(items.map((item) => fieldSpec(item.fields, item.expected)));
    const data = await complete(s.client, s.activity, items.map((item) => item.value));
    assert.deepEqual(wrongNames(items, data.results, true), []);
    assert.deepEqual(data.results.map((item) => item.value), items.map((item) => item.value), 'trả nguyên chữ học sinh gõ');
    assert.deepEqual(data.results.map((item) => item.correct_value), items.map((item) => JSON.parse(item.expected)));
  });

  it('MULTI_CHOICE: chấm đúng và given_value lưu trùng từng ký tự với Python', async () => {
    const items = valid(vectors.id_sets);
    const s = await setup(items.map(choiceSpec));
    const data = await complete(s.client, s.activity, items.map((item) => item.value));
    assert.deepEqual(wrongNames(items, data.results, true), []);
    const { answers } = await attemptState(t.db, data.attempt_id);
    assert.deepEqual(answers.map((row) => row.given_value), items.map((item) => item.expected));
  });

  it('chuỗi Python coi là trống thì JavaScript coi là chưa trả lời', async () => {
    const items = rejected(vectors.text);
    const s = await setup(items.flatMap(() => [t.make.textQuestion('cat'), fieldSpec(['F01'], '{"F01":"cat"}')]));
    const data = await complete(s.client, s.activity, items.flatMap((item) => [item.input, { F01: item.input }]));
    const answered = data.results.map((result, index) => [items[Math.floor(index / 2)].name, result.value]).filter(([, value]) => value !== null);
    assert.deepEqual(answered, []);
    assert.equal(data.answered, 0);
  });

  it('ID trùng, ID lạ, ô lạ: Python từ chối thì JavaScript trả INVALID_ANSWER', async () => {
    const sets = rejected(vectors.id_sets).filter((item) => item.value.length > 0); // [] là chưa trả lời (Q41)
    const fields = rejected(vectors.fields).filter((item) => Object.keys(item.value).some((key) => !item.fields.includes(key)));
    assert.ok(sets.length > 0 && fields.length > 0);
    const s = await setup([...sets.map(choiceSpec), ...fields.map((item) => fieldSpec(item.fields, '{}'))]);
    const id = await open(s.client, s.activity);
    for (const [index, item] of [...sets, ...fields].entries()) {
      const values = Array(index).fill(undefined);
      expectError(await saveRaw(s.client, id, answersFor(s.activity, [...values, item.value])), 400, 'INVALID_ANSWER');
    }
    const draft = expectData(await s.client.get(`/api/activities/${s.activity.activity_id}`)).draft;
    assert.deepEqual(draft.answers, []);
  });
});
