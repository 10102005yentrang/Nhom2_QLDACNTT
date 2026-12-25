// Công thức điểm và so khớp đáp án (BR-03; contract mục 7). PM chưa duyệt TBD-02:
// đổi công thức thì chỉ sửa file này.
// So sánh trong JavaScript, không dùng phép so sánh của MySQL vì nó bỏ qua dấu.
const { normalizeText } = require('../utils/text');

// given: chuỗi đã lưu trong given_value, hoặc null. codec: options_json.grading_codec, có thể
// không có (contract v0.1). keys: mọi answer_key của câu, { accepted_value, match_rule }.
// strictArticle: options_json.strict_article, câu mà mạo từ là điều đang học (a/an/the, so sánh hơn...).
// Khớp trọn một đáp án là đúng, không có điểm từng phần. Câu gõ chữ bỏ qua lỗi gõ nhỏ, xem sameText.
function isCorrect(given, keys, codec, strictArticle = false) {
  if (given === null) return false;
  if (codec === 'NORMALIZED_FIELDS') {
    // given_value giữ nguyên chữ học sinh gõ, đáp án thì đã chuẩn hóa sẵn.
    const fields = JSON.parse(given);
    return keys.some((key) => sameFields(fields, JSON.parse(key.accepted_value), strictArticle));
  }
  // UNORDERED_ID_SET: given_value đã là JSON chuẩn nên so như EXACT.
  return keys.some((key) => (
    key.match_rule === 'NORMALIZED'
      ? sameText(given, key.accepted_value, strictArticle)
      : given === key.accepted_value
  ));
}

const LEADING_ARTICLE = /^(?:an?|the) (?=.)/;

// Bỏ qua chữ hoa, khoảng trắng thừa (cả quanh dấu phẩy), nháy cong hay dấu sắc gõ thay nháy, gạch nối,
// "can not" viết rời, dấu câu ở cuối và (trừ câu strictArticle) mạo từ gõ thừa ở đầu.
// Thiếu hẳn dấu phẩy thì vẫn sai.
// Sai chính tả, thiếu 's hay thiếu mạo từ mà đáp án có thì vẫn là sai.
function sameText(given, accepted, strictArticle) {
  const answer = tidy(given);
  const key = tidy(accepted);
  if (normalizeText(given) === normalizeText(accepted)) return true;
  if (key === '') return false; // đáp án chỉ gồm dấu câu: phải khớp đúng dấu
  if (answer === key) return true;
  return !strictArticle && !LEADING_ARTICLE.test(key) && answer.replace(LEADING_ARTICLE, '') === key;
}

function tidy(text) {
  return normalizeText(text)
    .replace(/[\u2018\u2019\u02bc\u2032\u00b4`]/g, "'")
    .replace(/(?<=\p{L})[-\u2010\u2011](?=\p{L})/gu, ' ')
    .replace(/ ?, ?/g, ', ')
    .replace(/(?<!\p{L})can not(?!\p{L})/gu, 'cannot')
    .replace(/ (?='s(?: |[.,;:!?\u2026]|$))/g, '')
    .replace(/[ .,;:!?\u2026]+$/, '');
}

function sameFields(given, accepted, strictArticle) {
  const ids = Object.keys(accepted);
  return Object.keys(given).length === ids.length
    && ids.every((id) => Object.hasOwn(given, id) && sameText(given[id], accepted[id], strictArticle));
}

// Điểm = 100 × tổng points câu đúng / tổng points mọi câu, làm tròn 2 chữ số.
// questions: mọi câu của hoạt động, { points, is_correct }.
function scoreOf(questions) {
  // points là DECIMAL(10,2): đổi sang số nguyên để cộng không lệch như 0.1 + 0.2.
  const units = ({ points }) => Math.round(Number(points) * 100);
  const total = questions.reduce((sum, item) => sum + units(item), 0);
  const correct = questions.reduce((sum, item) => sum + (item.is_correct ? units(item) : 0), 0);
  return total > 0 ? Math.round((10000 * correct) / total) / 100 : 0;
}

module.exports = { isCorrect, scoreOf };
