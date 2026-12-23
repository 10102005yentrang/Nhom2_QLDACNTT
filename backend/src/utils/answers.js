// Kiểm tra câu trả lời học sinh gửi lên (API 10, 11).
const HttpError = require('./http-error');
const { toInput } = require('./activity-content');

const DEFAULT_MAX_LENGTH = 1000;
// given_value là TEXT (65535 byte), một ký tự utf8mb4 chiếm tối đa 4 byte.
const LONGEST_TEXT = 16000;

function invalidAnswer() {
  return new HttpError(400, 'INVALID_ANSWER', 'Có câu trả lời không hợp lệ, em kiểm tra lại nhé');
}

function isEmpty(value) {
  return Object.keys(value).length === 0;
}

// Trả chuỗi để lưu vào given_value, hoặc null khi chưa trả lời. Sai dạng thì ném lỗi.
function readValue(value, activityType, optionsJson) {
  if (value === null) return null;
  // Cùng hàm với API 8, nên học sinh thấy lựa chọn nào thì gửi được đúng lựa chọn đó.
  const input = toInput(activityType, optionsJson);

  if (input.type === 'SINGLE_CHOICE') {
    if (value === '') return null;
    if (input.choices.some((choice) => choice.id === value)) return value;
  } else if (input.type === 'TEXT') {
    // isWellFormed: surrogate lẻ không lưu được vào utf8mb4.
    if (typeof value === 'string' && value.isWellFormed()) {
      if (value.trim() === '') return null;
      const declared = optionsJson?.input?.max_length;
      const limit = Number.isInteger(declared) && declared > 0 ? declared : DEFAULT_MAX_LENGTH;
      if (Array.from(value).length <= Math.min(limit, LONGEST_TEXT)) return value;
    }
  } else if (input.type === 'MULTI_CHOICE') {
    // MULTI_CHOICE và MULTI_FIELD: Đợt 1 chỉ nhận "chưa trả lời".
    if (Array.isArray(value) && isEmpty(value)) return null;
  } else if (typeof value === 'object' && !Array.isArray(value) && isEmpty(value)) {
    return null;
  }
  throw invalidAnswer();
}

// Trả Map question_id -> giá trị để lưu. Một câu sai là từ chối tất cả.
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
    result.set(question.question_id, readValue(item.value, activityType, question.options_json));
  }
  return result;
}

module.exports = { parseAnswers };
