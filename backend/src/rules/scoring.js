// Công thức điểm và so khớp đáp án (BR-03; contract mục 7). PM chưa duyệt TBD-02:
// đổi công thức thì chỉ sửa file này.
// So sánh trong JavaScript, không dùng phép so sánh của MySQL vì nó bỏ qua dấu.
const { normalizeText, canonicalFields } = require('../utils/text');

// given: chuỗi đã lưu trong given_value, hoặc null. codec: options_json.grading_codec, có thể
// không có (contract v0.1). keys: mọi answer_key của câu, { accepted_value, match_rule }.
// Khớp trọn một đáp án là đúng, không có điểm từng phần.
function isCorrect(given, keys, codec) {
  if (given === null) return false;
  if (codec === 'NORMALIZED_FIELDS') {
    // given_value giữ nguyên chữ học sinh gõ, đáp án thì đã chuẩn hóa sẵn.
    const value = canonicalFields(JSON.parse(given));
    return keys.some((key) => value === key.accepted_value);
  }
  // UNORDERED_ID_SET: given_value đã là JSON chuẩn nên so như EXACT.
  return keys.some((key) => (
    key.match_rule === 'NORMALIZED'
      ? normalizeText(given) === normalizeText(key.accepted_value)
      : given === key.accepted_value
  ));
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
