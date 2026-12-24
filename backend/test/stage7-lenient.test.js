// Câu gõ chữ bỏ qua lỗi gõ nhỏ (contract mục 7), lỗi kiến thức thì vẫn sai.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { isCorrect } = require('../src/rules/scoring');

const text = (given, accepted) => isCorrect(given, [{ accepted_value: accepted, match_rule: 'NORMALIZED' }], 'NORMALIZED_TEXT');
const fields = (given, accepted) => isCorrect(JSON.stringify(given), [{ accepted_value: JSON.stringify(accepted), match_rule: 'EXACT' }], 'NORMALIZED_FIELDS');

describe('câu một ô', () => {
  for (const [given, accepted] of [
    ['sofa.', 'sofa'], ['a sofa', 'sofa'], ['The  Sofa !', 'sofa'], ['an armchair', 'armchair'], ['the living room.', 'living room'],
    ['Mi’s', "mi's"], ["Mi 's", "mi's"], ['mi ’s.', "mi's"], ['in front of…', 'in front of'], ['an apple', 'an apple'], ['an', 'an'], ['a', 'a'], ['?', '?'],
    ['hard working', 'hard-working'], ['English‑speaking teachers', 'English-speaking teachers'], ['sydney', 'Sydney'],
  ]) it(`"${given}" đúng với "${accepted}"`, () => assert.equal(text(given, accepted), true));

  for (const [given, accepted] of [
    ['sofas', 'sofa'], ['soffa', 'sofa'], ['mis', "mi's"], ['mi', "mi's"], ['apple', 'an apple'], ['a apple', 'an apple'], ['the apple', 'an apple'],
    ['a', 'an'], ['the', 'a'], ['a', 'sofa'], ['.', 'sofa'], ['.', '?'], ['a an sofa', 'sofa'], ['my sofa', 'sofa'], ['on', 'in'], ['theatre', 'atre'], ['answer', 'swer'], ['it is', "it's"], ['hardworking', 'hard-working'], ['-', 'sofa'],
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
