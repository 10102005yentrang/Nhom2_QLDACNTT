// Câu trả lời: kiểm tra giá trị học sinh gửi lên (API 10, 11), đổi sang chuỗi để lưu vào
// given_value và đổi ngược lại khi trả về.
//   SINGLE_CHOICE, TEXT: lưu nguyên chuỗi.
//   MULTI_CHOICE: JSON mảng mã đã sắp xếp. MULTI_FIELD: JSON object, nguyên chữ học sinh gõ.
const HttpError = require('./http-error');
const { toInput } = require('./activity-content');
const { isBlank, countChars, canonicalIds } = require('./text');

const DEFAULT_MAX_LENGTH = 1000;
const MAX_STORED_BYTES = 65535; // cột TEXT của given_value

const CODEC_BY_TYPE = { MULTI_CHOICE: 'UNORDERED_ID_SET', MULTI_FIELD: 'NORMALIZED_FIELDS' };

function invalidAnswer() {
  return new HttpError(400, 'INVALID_ANSWER', 'Có câu trả lời không hợp lệ, em kiểm tra lại nhé');
}

function assertValid(condition) {
  if (!condition) throw invalidAnswer();
}

function assertText(value, optionsJson) {
  // isWellFormed: surrogate lẻ không lưu được vào utf8mb4.
  assertValid(typeof value === 'string' && value.isWellFormed());
  const declared = optionsJson?.input?.max_length;
  const limit = Number.isInteger(declared) && declared > 0 ? declared : DEFAULT_MAX_LENGTH;
  assertValid(isBlank(value) || countChars(value) <= limit);
}

// Trả chuỗi để lưu, hoặc null khi chưa trả lời. Sai dạng thì ném lỗi.
function readValue(value, activityType, optionsJson) {
  if (value === null) return null;
  // Cùng hàm với API 8, nên học sinh thấy lựa chọn nào thì gửi được đúng lựa chọn đó.
  const input = toInput(activityType, optionsJson);

  if (input.type === 'SINGLE_CHOICE') {
    if (value === '') return null;
    assertValid(input.choices.some((choice) => choice.id === value));
    return value;
  }
  if (input.type === 'TEXT') {
    assertText(value, optionsJson);
    return isBlank(value) ? null : value;
  }
  if (input.type === 'MULTI_CHOICE') {
    assertValid(Array.isArray(value) && new Set(value).size === value.length);
    assertValid(value.every((id) => input.choices.some((choice) => choice.id === id)));
    return value.length > 0 ? canonicalIds(value) : null;
  }
  // MULTI_FIELD: ô trống thì bỏ khóa, nên lưu nháp được khi chưa điền đủ.
  assertValid(typeof value === 'object' && !Array.isArray(value));
  const filled = {};
  for (const [id, text] of Object.entries(value)) {
    assertValid(input.fields.some((field) => field.id === id));
    assertText(text, optionsJson);
    if (!isBlank(text)) filled[id] = text;
  }
  return Object.keys(filled).length > 0 ? JSON.stringify(filled) : null;
}

// Trả Map question_id -> chuỗi để lưu. Một câu sai là từ chối tất cả.
function parseAnswers(answers, activityType, questions) {
  if (!Array.isArray(answers)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Thông tin chưa hợp lệ', {
      answers: 'Danh sách câu trả lời phải là một mảng',
    });
  }
  const questionById = new Map(questions.map((question) => [question.question_id, question]));
  const result = new Map();
  for (const item of answers) {
    const question = questionById.get(item?.question_id);
    if (!question || result.has(question.question_id) || !Object.hasOwn(item, 'value')) {
      throw invalidAnswer();
    }
    const stored = readValue(item.value, activityType, question.options_json);
    assertValid(stored === null || Buffer.byteLength(stored) <= MAX_STORED_BYTES);
    result.set(question.question_id, stored);
  }
  return result;
}

// Đổi given_value hoặc accepted_value sang dạng `value` của API.
function toValue(stored, optionsJson) {
  if (stored === null || !(optionsJson?.input?.type in CODEC_BY_TYPE)) return stored;
  try {
    return JSON.parse(stored);
  } catch {
    return null; // dữ liệu cũ trước khi câu đổi sang kiểu này
  }
}

// Bộ nhập luôn ghi grading_codec; thiếu thì suy từ kiểu nhập.
function gradingCodec(optionsJson) {
  return optionsJson?.grading_codec ?? CODEC_BY_TYPE[optionsJson?.input?.type];
}

module.exports = { parseAnswers, toValue, gradingCodec };
