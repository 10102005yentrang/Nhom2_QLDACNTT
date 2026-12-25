// Câu gõ chữ bỏ qua lỗi gõ nhỏ (contract mục 7), lỗi kiến thức thì vẫn sai.
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, findLeaks } = require('./helpers/expect');
const { createExtras, viewActivity } = require('./helpers/extra');
const { isCorrect } = require('../src/rules/scoring');

const text = (given, accepted, strict) => isCorrect(given, [{ accepted_value: accepted, match_rule: 'NORMALIZED' }], 'NORMALIZED_TEXT', strict);
const fields = (given, accepted, strict) => isCorrect(JSON.stringify(given), [{ accepted_value: JSON.stringify(accepted), match_rule: 'EXACT' }], 'NORMALIZED_FIELDS', strict);

describe('câu một ô', () => {
  for (const [given, accepted] of [
    ['sofa.', 'sofa'], ['a sofa', 'sofa'], ['The  Sofa !', 'sofa'], ['an armchair', 'armchair'], ['the living room.', 'living room'],
    ['Mi’s', "mi's"], ["Mi 's", "mi's"], ['mi ’s.', "mi's"], ['in front of…', 'in front of'], ['an apple', 'an apple'], ['an', 'an'], ['a', 'a'], ['?', '?'],
    ['hard working', 'hard-working'], ['English‑speaking teachers', 'English-speaking teachers'], ['sydney', 'Sydney'],
    ['It is on at 7.30,and we watch it.', 'It is on at 7.30, and we watch it.'], ['a British channel , but', 'a British channel, but'], ['15, 000', '15,000'],
    ['didn´t', "didn't"], ['didn`t', "didn't"], ['Mi´s', "mi's"], ['I can not swim', 'I cannot swim'], ['cannot', 'can not'],
  ]) it(`"${given}" đúng với "${accepted}"`, () => assert.equal(text(given, accepted), true));

  for (const [given, accepted] of [
    ['sofas', 'sofa'], ['soffa', 'sofa'], ['mis', "mi's"], ['mi', "mi's"], ['apple', 'an apple'], ['a apple', 'an apple'], ['the apple', 'an apple'],
    ['a', 'an'], ['the', 'a'], ['a', 'sofa'], ['.', 'sofa'], ['.', '?'], ['a an sofa', 'sofa'], ['my sofa', 'sofa'], ['on', 'in'], ['theatre', 'atre'], ['answer', 'swer'], ['it is', "it's"], ['hardworking', 'hard-working'], ['-', 'sofa'],
    ['It is on at 7.30 and we watch it.', 'It is on at 7.30, and we watch it.'], ['red, and blue', 'red and blue'], [',', 'sofa'], ['didnt', "didn't"], ['did´nt', "didn't"], ['can no', 'cannot'], ['can', 'cannot'], ['can nothing', 'cannothing'],
  ]) it(`"${given}" sai với "${accepted}"`, () => assert.equal(text(given, accepted), false));

  it('mã lựa chọn vẫn so nguyên văn', () => {
    const key = [{ accepted_value: 'A', match_rule: 'EXACT' }];
    assert.deepEqual(['A', 'a', 'A.', 'the A'].map((given) => isCorrect(given, key, 'EXACT_ID')), [true, false, false, false]);
  });
});

describe('câu nhiều ô', () => {
  it('nới từng ô như câu một ô', () => assert.equal(fields({ F02: 'the desk.', F01: 'Mi’s' }, { F01: "mi's", F02: 'desk' }), true));
  it('thiếu ô, thừa ô hay một ô sai thì cả câu sai', () => {
    const key = { F01: 'bed', F02: 'desk' };
    for (const given of [{ F01: 'bed' }, { F01: 'bed', F02: 'desk', F03: 'x' }, { F01: 'bed', F03: 'desk' }, { F01: 'bed', F02: 'desks' }]) assert.equal(fields(given, key), false);
  });
});

describe('câu mà mạo từ là điều đang học (strict_article)', () => {
  for (const [given, accepted] of [['the taller', 'taller'], ['a the', 'the'], ['the a', 'a'], ['the some', 'some'], ['a mine', 'mine'], ["the Mi's", "Mi's"], ['the in the sea', 'in the sea']]) {
    it(`"${given}" sai với "${accepted}", câu thường thì đúng`, () => assert.deepEqual([text(given, accepted, true), text(given, accepted)], [false, true]));
  }

  it('lỗi gõ khác vẫn bỏ qua', () => {
    for (const [given, accepted] of [['Taller.', 'taller'], [' THE ', 'the'], ['Mi´s', "Mi's"], ['the', 'The']]) assert.equal(text(given, accepted, true), true, given);
  });

  it('áp dụng cho từng ô của câu nhiều ô', () => {
    const key = { F01: 'The', F02: 'the' };
    assert.deepEqual([true, false].map((strict) => fields({ F01: 'the', F02: 'a the' }, key, strict)), [false, true]);
    assert.equal(fields({ F01: 'the', F02: 'The.' }, key, true), true);
  });

  const t = useTestServer();
  const x = createExtras(t);
  beforeEach(() => t.db.clearData());

  it('nộp bài: chỉ câu có cờ bị tính sai, cờ không ra khỏi máy chủ', async () => {
    const unit = await t.make.unit({ code: 'U01', number: 1 });
    const text = { format: 'v2.2', options: { grading_codec: 'NORMALIZED_TEXT' } };
    const flagged = { ...text, options: { ...text.options, strict_article: true } };
    const pair = x.multiField({ F01: 'taller', F02: 'older' });
    pair.options_json.strict_article = true;
    const activity = await t.make.activity(await t.make.lesson(unit), {
      questions: [t.make.textQuestion('taller', flagged), t.make.textQuestion('taller', text), t.make.textQuestion('taller', flagged), pair],
    });
    const client = await t.newStudent();
    assert.deepEqual(findLeaks(await viewActivity(client, activity)), []);

    const attempt = expectData(await client.post(`/api/activities/${activity.activity_id}/attempts`), 201);
    const values = ['the taller', 'the taller', 'Taller.', { F01: 'taller', F02: 'the older' }];
    const answers = activity.questions.map((question, index) => ({ question_id: question.question_id, value: values[index] }));
    const result = expectData(await client.post(`/api/attempts/${attempt.attempt_id}/submit`, { answers }));
    assert.deepEqual(result.results.map((item) => item.is_correct), [false, true, true, false]);
    assert.ok(!JSON.stringify(result).includes('strict_article'));
  });
});
