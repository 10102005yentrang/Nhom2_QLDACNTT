// Chuẩn hóa chữ và viết JSON chuẩn, phải cho kết quả trùng từng ký tự với norm() và canonical()
// của db/content_import/import_content.py: đáp án trong DB do bộ nhập đó ghi ra.
// Ca dùng chung cho hai bên: db/content_import/golden_vectors.json.

// Đúng các ký tự str.split() của Python coi là khoảng trắng. \s của JavaScript khác vài ký tự:
// thiếu U+001C–U+001F và U+0085, thừa U+FEFF.
const SPACES = /[\t-\r\x1c-\x20\x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+/;

function splitWords(text) {
  return text.split(SPACES).filter((word) => word !== '');
}

function normalizeText(text) {
  return splitWords(text.normalize('NFC')).join(' ').toLowerCase();
}

function isBlank(text) {
  return splitWords(text).length === 0;
}

// Đếm theo ký tự Unicode như VARCHAR của MySQL, không theo đơn vị UTF-16 của .length.
function countChars(text) {
  return Array.from(text).length;
}

// Thứ tự byte UTF-8 trùng thứ tự code point mà Python dùng. sort() mặc định so theo UTF-16.
function byCodePoint(a, b) {
  return Buffer.compare(Buffer.from(a), Buffer.from(b));
}

function canonicalIds(ids) {
  return JSON.stringify([...ids].sort(byCodePoint));
}

// Ghép chuỗi thay vì JSON.stringify(object): object luôn đưa khóa dạng số ("2", "10") lên đầu.
function canonicalFields(fields) {
  const pairs = Object.keys(fields).sort(byCodePoint)
    .map((key) => `${JSON.stringify(key)}:${JSON.stringify(normalizeText(fields[key]))}`);
  return `{${pairs.join(',')}}`;
}

module.exports = { splitWords, normalizeText, isBlank, countChars, canonicalIds, canonicalFields };
