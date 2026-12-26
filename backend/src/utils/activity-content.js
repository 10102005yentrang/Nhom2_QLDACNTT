// Chuyển content_json, options_json thành phần được phép gửi cho học sinh trước khi nộp.
// Chỉ chép khóa nằm trong danh sách cho phép, không spread: hai cột JSON này còn chứa nguồn,
// cách chấm, lời thoại và bài mẫu. Dữ liệu sai kiểu thì bỏ qua, không làm hỏng cả hoạt động.

const INPUT_TYPES = new Set(['SINGLE_CHOICE', 'TEXT', 'MULTI_CHOICE', 'MULTI_FIELD']);
const DEFAULT_MAX_LENGTH = 1000;
const TRUE_FALSE_CHOICES = [{ id: 'TRUE', label: 'True' }, { id: 'FALSE', label: 'False' }];

// Khóa hiển thị của một khối nội dung, áp dụng cho mọi cấp lồng nhau. media_id xét riêng.
const BLOCK_KEYS = new Set([
  'type', 'title', 'text', 'label', 'id', 'items', 'lines', 'speaker', 'headers', 'rows', 'caption',
]);

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function asMediaId(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

// media_refs là [id] (v0.1) hoặc [{ media_id, visibility, ... }] (v2.2).
// Chỉ hiện trước khi nộp nếu visibility là BEFORE_SUBMIT hoặc không khai báo.
function readMediaRefs(contentJson) {
  const visible = new Set();
  const hidden = new Set();
  for (const ref of asArray(contentJson.media_refs)) {
    const id = asMediaId(isObject(ref) ? ref.media_id : ref);
    if (id === null) continue;
    const visibility = isObject(ref) ? ref.visibility ?? 'BEFORE_SUBMIT' : 'BEFORE_SUBMIT';
    (visibility === 'BEFORE_SUBMIT' ? visible : hidden).add(id);
  }
  // Cùng một file khai báo hai lần mà có một lần ẩn thì ẩn.
  for (const id of hidden) visible.delete(id);
  return { visible, hidden };
}

// Giữ media_id trong khối khi keepMedia(id) trả true.
// Khối CONTEXT_REF chỉ ghi mã của bài gốc: toContext(mã) trả khối thay thế, hoặc null để bỏ khối.
// Không có toContext thì bỏ, nên bài gốc trỏ tiếp sang bài khác cũng không lặp vô hạn.
function toBlocks(contentJson, keepMedia, toContext = () => null) {
  return asArray(contentJson.blocks).filter(isObject)
    .map((block) => (block.type === 'CONTEXT_REF' ? toContext(block.activity_code) : cleanBlock(block, keepMedia)))
    .filter((block) => block !== null);
}

// Mã các bài gốc mà CONTEXT_REF trỏ tới.
function contextCodes(contentJson) {
  return new Set(asArray(contentJson.blocks).filter((block) => block?.type === 'CONTEXT_REF').map((block) => block.activity_code));
}

function toSelfItems(contentJson) {
  return asArray(contentJson.self_items)
    .filter((item) => typeof item?.code === 'string' && typeof item.prompt === 'string')
    .map(({ code, prompt }) => ({ code, prompt }));
}

// Bài mẫu của bài SELF, [{ code, text }] với code là mã self_item; không có thì null.
// Chỉ được gửi sau khi học sinh xác nhận đã làm.
function toSamples(contentJson) {
  const samples = asArray(contentJson.self_samples)
    .filter((item) => typeof item?.item_code === 'string' && typeof item.text === 'string')
    .map((item) => ({ code: item.item_code, text: item.text }));
  return samples.length > 0 ? samples : null;
}

function requiresText(contentJson) {
  return contentJson.completion?.requires_text === true;
}

// Checklist của bài SELF, { id, label }.
function toChecklist(checklist) {
  return toOptions(checklist);
}

// Các mục đã đánh dấu, theo thứ tự của checklist. ids: checklist_json đã lưu.
function tickedIds(checklist, ids) {
  const ticked = new Set(asArray(ids));
  return checklist.map((item) => item.id).filter((id) => ticked.has(id));
}

function cleanBlock(value, keepMedia) {
  if (Array.isArray(value)) return value.map((item) => cleanBlock(item, keepMedia));
  if (!isObject(value)) return value;
  const result = {};
  for (const [key, item] of Object.entries(value)) {
    if (BLOCK_KEYS.has(key)) {
      result[key] = cleanBlock(item, keepMedia);
    } else if (key === 'media_id' && asMediaId(item) !== null && keepMedia(item)) {
      result.media_id = item;
    }
  }
  return result;
}

// Danh sách { id, label } của lựa chọn hoặc ô nhập; bỏ mục không có id.
function toOptions(list) {
  const isText = (value) => typeof value === 'string' || typeof value === 'number';
  return asArray(list)
    .filter((item) => isObject(item) && isText(item.id))
    .map((item) => ({ id: String(item.id), label: isText(item.label) ? String(item.label) : String(item.id) }));
}

// Số ký tự tối đa của một ô nhập, học liệu ghi trong options_json.input.max_length.
function textLimit(optionsJson) {
  const declared = optionsJson?.input?.max_length;
  return Number.isInteger(declared) && declared > 0 ? declared : DEFAULT_MAX_LENGTH;
}

// Kiểu nhập của một câu. v2.2 ghi trong options_json.input, v0.1 chỉ có options_json.choices.
function toInput(activityType, optionsJson) {
  const options = isObject(optionsJson) ? optionsJson : {};
  const input = isObject(options.input) ? options.input : {};
  let choices = toOptions(input.choices ?? options.choices);
  if (choices.length === 0 && activityType === 'TRUE_FALSE') choices = TRUE_FALSE_CHOICES;

  let type = 'TEXT';
  if (INPUT_TYPES.has(input.type)) type = input.type;
  else if (choices.length > 0) type = 'SINGLE_CHOICE';

  // max_length để ô nhập dừng đúng chỗ API 10, 11 còn nhận.
  if (type === 'TEXT') return { type, max_length: textLimit(optionsJson) };
  if (type === 'MULTI_FIELD') return { type, max_length: textLimit(optionsJson), fields: toOptions(input.fields) };
  return { type, choices };
}

function questionMediaId(optionsJson) {
  return isObject(optionsJson) ? asMediaId(optionsJson.media_id) : null;
}

module.exports = {
  readMediaRefs, toBlocks, contextCodes, toSelfItems, toSamples, requiresText, toChecklist, tickedIds, textLimit, toInput, questionMediaId,
};
