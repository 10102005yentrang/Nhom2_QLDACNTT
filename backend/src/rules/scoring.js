// Công thức điểm và so khớp đáp án (BR-03; contract mục 7). PM chưa duyệt TBD-02:
// đổi công thức thì chỉ sửa file này.
// So sánh trong JavaScript, không dùng phép so sánh của MySQL vì nó bỏ qua dấu.

function normalize(text) {
  return text.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
}

// keys: mọi answer_key của câu, { accepted_value, match_rule }. Khớp một là đúng.
function isCorrect(value, keys) {
  if (value === null) return false;
  return keys.some((key) => (
    key.match_rule === 'NORMALIZED'
      ? normalize(value) === normalize(key.accepted_value)
      : value === key.accepted_value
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
