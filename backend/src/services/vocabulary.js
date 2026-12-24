// Tra từ (API 19), chỉ trong các Unit đang mở. Chỉ đọc.
const { pool } = require('../config/db');
const { countChars } = require('../utils/text');
const { assertNoErrors, readPositiveInt } = require('../utils/validation');
const { loadCurriculum, findUnit, assertUnitOpen } = require('./curriculum');
const { loadMedia } = require('./media');

const MAX_QUERY_LENGTH = 100;
const MAX_RESULTS = 100;

async function searchVocabulary(studentId, query) {
  const { unitId, keyword } = readQuery(query);
  const units = await loadCurriculum(pool, studentId);
  if (unitId !== null) assertUnitOpen(findUnit(units, unitId));

  const unitIds = unitId !== null
    ? [unitId]
    : units.filter((unit) => unit.access === 'OPEN').map((unit) => unit.unit_id);
  if (unitIds.length === 0) return [];

  const [rows] = await pool.query(
    `SELECT v.vocab_id, v.unit_id, v.word, v.phonetic, v.part_of_speech, v.meaning_vi, v.example, v.audio_id
       FROM vocabulary v
       JOIN unit u ON u.unit_id = v.unit_id
      WHERE v.unit_id IN (?)
      ORDER BY u.sort_order, v.vocab_id`,
    [unitIds],
  );
  const found = keyword === null ? rows : findMatches(rows, keyword, unitId === null);

  const mediaById = await loadMedia(found.map((row) => row.audio_id).filter((id) => id !== null));
  return found.map(({ audio_id: audioId, ...row }) => ({ ...row, audio: mediaById.get(audioId) ?? null }));
}

// Lọc trong JavaScript: cả chương trình chỉ khoảng vài nghìn từ, còn MySQL coi "đ" khác "d" và
// LIKE phải xử lý riêng % _ \.
function findMatches(rows, keyword, isGlobal) {
  const needle = fold(keyword);
  const ranked = [[], [], []]; // khớp nguyên từ, khớp đầu từ, còn lại
  for (const row of rows) {
    const word = fold(row.word);
    if (word === needle) ranked[0].push(row);
    else if (word.startsWith(needle)) ranked[1].push(row);
    else if (word.includes(needle) || fold(row.meaning_vi).includes(needle)) ranked[2].push(row);
  }
  if (isGlobal) return ranked.flat().slice(0, MAX_RESULTS);
  // Trong một Unit thì giữ thứ tự nhập.
  const matched = new Set(ranked.flat());
  return rows.filter((row) => matched.has(row));
}

// Bỏ dấu và hoa thường, để gõ "den ban" vẫn thấy "đèn bàn".
function fold(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');
}

function readQuery({ unit_id: rawUnitId, q }) {
  const fields = {};
  const unitId = rawUnitId === undefined ? null : readPositiveInt(rawUnitId);
  if (rawUnitId !== undefined && unitId === null) fields.unit_id = 'Phải là số nguyên dương';

  const keyword = typeof q === 'string' ? q.trim() : '';
  if (q !== undefined && typeof q !== 'string') {
    fields.q = 'Chỉ nhập một từ khóa';
  } else if (countChars(keyword) > MAX_QUERY_LENGTH) {
    fields.q = `Từ khóa dài tối đa ${MAX_QUERY_LENGTH} ký tự`;
  } else if (keyword === '' && rawUnitId === undefined) {
    fields.q = 'Em nhập từ cần tìm nhé';
  }
  assertNoErrors(fields);
  return { unitId, keyword: keyword === '' ? null : keyword };
}

module.exports = { searchVocabulary };
