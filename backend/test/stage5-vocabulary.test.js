// Đợt 2: API 19 tra từ (contract mục 6; B10). Từ và nghĩa tự đặt.
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestServer } = require('./helpers/server');
const { expectData, expectError, assertNoLeak } = require('./helpers/expect');
const { createExtras } = require('./helpers/extra');

const t = useTestServer();
const x = createExtras(t);
beforeEach(() => t.db.clearData());

async function setup(words = []) {
  const unit = await t.make.unit({ code: 'U01', number: 1 });
  const made = [];
  for (const [word, meaning_vi] of words) made.push(await x.vocabulary(unit, { word, meaning_vi }));
  return { unit, made, client: await t.newStudent() };
}
const search = (client, params) => client.get(`/api/vocabulary?${new URLSearchParams(params)}`);
const words = async (client, params) => expectData(await search(client, params)).map((item) => item.word);

describe('theo unit_id', () => {
  it('đủ trường, không thừa; thiếu dữ liệu là null; audio cùng dạng API 8', async () => {
    const s = await setup();
    const audio = await t.make.media({ media_type: 'AUDIO', duration_sec: 1.5 });
    const full = await x.vocabulary(s.unit, { word: 'lamp', phonetic: '/læmp/', part_of_speech: 'n', meaning_vi: 'cái đèn', example: 'This is a lamp.', audio_id: audio.media_id });
    const bare = await x.vocabulary(s.unit, { word: 'blue', part_of_speech: null, meaning_vi: 'xanh' });
    const res = await search(s.client, { unit_id: s.unit.unit_id });
    assertNoLeak(res);
    const { media_id, media_type, url, duration_sec } = audio;
    assert.deepEqual(expectData(res), [
      { vocab_id: full.vocab_id, unit_id: s.unit.unit_id, word: 'lamp', phonetic: '/læmp/', part_of_speech: 'n', meaning_vi: 'cái đèn', example: 'This is a lamp.', audio: { media_id, media_type, url, duration_sec } },
      { vocab_id: bare.vocab_id, unit_id: s.unit.unit_id, word: 'blue', phonetic: null, part_of_speech: null, meaning_vi: 'xanh', example: null, audio: null },
    ]);
  });

  it('theo thứ tự nhập, không giới hạn số dòng, chỉ từ của Unit đó', async () => {
    const list = Array.from({ length: 120 }, (_, n) => [`w${(n * 37) % 120}`, 'nghĩa']);
    const s = await setup(list);
    await x.vocabulary(await t.make.unit({ code: 'R1', unit_type: 'REVIEW' }));
    assert.deepEqual(await words(s.client, { unit_id: s.unit.unit_id }), list.map(([word]) => word));
  });
});

describe('theo q', () => {
  it('tìm chứa trong từ hoặc nghĩa, không phân biệt hoa thường và dấu', async () => {
    const s = await setup([['Desk Lamp', 'đèn bàn'], ['stove', 'cái bếp'], ['café', 'quán nước'], ['river', 'con sông']]);
    for (const [q, expected] of [
      ['lamp', ['Desk Lamp']], ['LAMP', ['Desk Lamp']], ['sk la', ['Desk Lamp']], ['  stove ', ['stove']],
      ['bếp', ['stove']], ['bep', ['stove']], ['BẾP', ['stove']], ['bếp'.normalize('NFD'), ['stove']],
      ['den ban', ['Desk Lamp']], ['đèn', ['Desk Lamp']], ['cafe', ['café']], ['không có từ này', []],
    ]) assert.deepEqual(await words(s.client, { q }), expected, q);
  });

  it('% _ \\ và dấu nháy được tìm nguyên văn', async () => {
    const s = await setup([['100%', 'một trăm phần trăm'], ['a_b', 'gạch dưới'], ['c\\d', 'gạch chéo'], ["it's", 'nó là'], ['plain', 'thường']]);
    for (const [q, expected] of [
      ['%', ['100%']], ['_', ['a_b']], ['\\', ['c\\d']], ["'", ["it's"]], ['a%b', []], ['p_ain', []], ['0%', ['100%']], ["' OR 1=1 -- ", []],
    ]) assert.deepEqual(await words(s.client, { q }), expected, q);
  });

  it('từ khớp nguyên trước, rồi khớp đầu từ, rồi phần còn lại; tối đa 100 dòng', async () => {
    const rest = Array.from({ length: 110 }, (_, n) => [`bobcat ${n}`, 'nghĩa']);
    const s = await setup([['dog', 'không phải cat'], ...rest, ['cat food', 'đồ ăn'], ['Cat', 'con mèo']]);
    const found = await words(s.client, { q: 'cat' });
    assert.equal(found.length, 100);
    assert.deepEqual(found.slice(0, 2), ['Cat', 'cat food']);
  });

  it('chỉ trả từ của Unit đang mở', async () => {
    const p = await t.make.program({ U03: { is_published: false } });
    for (const code of ['U01', 'U02', 'U03', 'R1']) await x.vocabulary(p[code].unit, { word: `lamp ${code}` });
    const client = await t.newStudent();
    assert.deepEqual(await words(client, { q: 'lamp' }), ['lamp U01']);
    await t.make.finish(client.student, p.U01.activity);
    assert.deepEqual((await words(client, { q: 'lamp' })).sort(), ['lamp U01', 'lamp U02']);
  });

  it('có cả unit_id và q thì phải khớp cả hai', async () => {
    const p = await t.make.program();
    const client = await t.newStudent();
    await t.make.finish(client.student, p.U01.activity);
    for (const code of ['U01', 'U02']) for (const word of ['lamp', 'desk']) await x.vocabulary(p[code].unit, { word: `${word} ${code}` });
    assert.deepEqual(await words(client, { q: 'lamp', unit_id: p.U02.unit.unit_id }), ['lamp U02']);
    assert.deepEqual(await words(client, { q: '  ', unit_id: p.U02.unit.unit_id }), ['lamp U02', 'desk U02']);
  });
});

describe('lỗi', () => {
  it('thiếu tham số hoặc sai trả VALIDATION_ERROR', async () => {
    const s = await setup([['lamp', 'đèn']]);
    for (const query of ['', '?q=', '?q=%20%20', '?unit_id=']) expectError(await s.client.get(`/api/vocabulary${query}`), 400, 'VALIDATION_ERROR');
    for (const value of ['0', '-1', '1.5', 'abc']) expectError(await search(s.client, { unit_id: value }), 400, 'VALIDATION_ERROR', ['unit_id']);
    expectError(await s.client.get('/api/vocabulary?q=a&q=b'), 400, 'VALIDATION_ERROR', ['q']);
    expectError(await search(s.client, { q: 'a'.repeat(101) }), 400, 'VALIDATION_ERROR', ['q']);
    assert.deepEqual(await words(s.client, { q: 'ế'.repeat(100) }), []);
    assert.deepEqual(await words(s.client, { q: `  ${'a'.repeat(100)}  ` }), [], 'cắt khoảng trắng trước khi đếm');
  });

  it('chưa đăng nhập 401; Unit không có 404, khóa hoặc chưa xuất bản 403', async () => {
    const p = await t.make.program({ U03: { is_published: false } });
    const client = await t.newStudent();
    expectError(await t.client().get('/api/vocabulary'), 401, 'UNAUTHENTICATED');
    for (const extra of [{}, { q: 'lamp' }]) {
      expectError(await search(client, { unit_id: 999999999, ...extra }), 404, 'UNIT_NOT_FOUND');
      expectError(await search(client, { unit_id: p.U02.unit.unit_id, ...extra }), 403, 'UNIT_LOCKED');
      expectError(await search(client, { unit_id: p.U03.unit.unit_id, ...extra }), 403, 'UNIT_NOT_PUBLISHED');
    }
  });
});
