// Kiểm tra dạng response theo API_Contract.md mục 1, và quét rò rỉ đáp án.
const assert = require('node:assert/strict');

function describe(res) {
  return `${res.method} ${res.path} -> ${res.status} ${res.text.slice(0, 500)}`;
}

function assertJson(res) {
  assert.match(res.headers.get('content-type') ?? '', /^application\/json/, describe(res));
  assert.ok(res.body && typeof res.body === 'object', describe(res));
}

// Thành công: đúng mã HTTP, body đúng một khóa "data" (meta chỉ khi được yêu cầu).
function expectData(res, status = 200, { meta = false } = {}) {
  assert.equal(res.status, status, describe(res));
  assertJson(res);
  assert.deepEqual(Object.keys(res.body).sort(), meta ? ['data', 'meta'] : ['data'], describe(res));
  return res.body.data;
}

// Lỗi: đúng mã, đúng code, message là chuỗi có nội dung, không thừa khóa.
// fields: danh sách tên ô phải báo lỗi (chỉ VALIDATION_ERROR có).
function expectError(res, status, code, fields) {
  assert.equal(res.status, status, describe(res));
  assertJson(res);
  assert.deepEqual(Object.keys(res.body), ['error'], describe(res));
  const { error } = res.body;
  assert.equal(error.code, code, describe(res));
  assert.equal(typeof error.message, 'string', describe(res));
  assert.ok(error.message.trim().length > 0, describe(res));
  const keys = code === 'VALIDATION_ERROR' ? ['code', 'fields', 'message'] : ['code', 'message'];
  assert.deepEqual(Object.keys(error).sort(), keys, describe(res));
  if (code === 'VALIDATION_ERROR') {
    for (const [name, message] of Object.entries(error.fields)) {
      assert.equal(typeof message, 'string', `fields.${name}: ${describe(res)}`);
      assert.ok(message.trim().length > 0, `fields.${name}: ${describe(res)}`);
    }
    if (fields) assert.deepEqual(Object.keys(error.fields).sort(), [...fields].sort(), describe(res));
  }
  return error;
}

function expectNoContent(res) {
  assert.equal(res.status, 204, describe(res));
  assert.equal(res.text, '', describe(res));
}

// Khóa không bao giờ được trả trước khi nộp (contract mục 4, DECISIONS Q17).
const PRIVATE_KEYS = new Set([
  'answer', 'answer_key', 'accepted_value', 'accepted_values', 'match_rule', 'is_primary',
  'is_correct', 'correct', 'correct_value', 'source_ref', 'grading_codec', 'strict_article', 'verification_status',
  'content_json', 'options_json', 'media_refs', 'visibility', 'post_submit', 'completion', 'checklist',
  'transcript', 'script', 'model', 'models', 'sample', 'alt', 'alt_text', 'notes',
  'public_id', 'license_status', 'password_hash', 'recovery_code_hash', 'failed_login_count',
]);

// Chuỗi canh gác: đặt vào mọi chỗ riêng tư khi tạo dữ liệu, không response nào được chứa.
const CANARY = 'CANARY';
let canarySeq = 0;
function canary(label = 'secret') {
  canarySeq += 1;
  return `${CANARY}-${label}-${canarySeq}`;
}

function findLeaks(value, path = '$', leaks = [], allowKeys = new Set()) {
  if (typeof value === 'string') {
    if (value.toUpperCase().includes(CANARY)) leaks.push(`${path} = ${JSON.stringify(value)}`);
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => findLeaks(item, `${path}[${index}]`, leaks, allowKeys));
  } else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      const lower = key.toLowerCase();
      if ((PRIVATE_KEYS.has(lower) && !allowKeys.has(lower)) || key.toUpperCase().includes(CANARY)) {
        leaks.push(`${path}.${key} (tên khóa)`);
      }
      findLeaks(item, `${path}.${key}`, leaks, allowKeys);
    }
  }
  return leaks;
}

// Dùng cho mọi response TRƯỚC khi nộp. allowKeys: khóa được phép ở API sau nộp.
function assertNoLeak(res, { allowKeys = [] } = {}) {
  const leaks = findLeaks(res.body, '$', [], new Set(allowKeys));
  assert.deepEqual(leaks, [], `Lộ dữ liệu ở ${res.method} ${res.path}`);
}

module.exports = { expectData, expectError, expectNoContent, assertNoLeak, findLeaks, canary, CANARY, PRIVATE_KEYS };
