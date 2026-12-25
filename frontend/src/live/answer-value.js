// Giá trị câu trả lời theo input.type (contract mục 4).
const isBlank = text => !text || text.trim() === ''
// Điện thoại tự gõ nháy cong, bàn phím tiếng Việt dễ gõ dấu sắc thay nháy; đáp án dùng nháy thẳng.
const straighten = text => text.replace(/[‘’ʼ′´`]/g, "'")

export function isAnswered({ input }, value) {
  if (value === null || value === undefined) return false
  if (input.type === 'MULTI_CHOICE') return value.length > 0
  if (input.type === 'MULTI_FIELD') return input.fields.every(field => !isBlank(value[field.id]))
  return !isBlank(value)
}

// Dạng gửi lên máy chủ; null là chưa trả lời.
export function toServerValue({ input }, value) {
  if (value === null || value === undefined) return null
  if (input.type === 'MULTI_CHOICE') return value.length ? value : null
  if (input.type === 'MULTI_FIELD') {
    const filled = input.fields.filter(field => !isBlank(value[field.id])).map(field => [field.id, straighten(value[field.id])])
    return filled.length ? Object.fromEntries(filled) : null
  }
  if (input.type === 'TEXT') return isBlank(value) ? null : straighten(value)
  return value
}

export const sameValue = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

// Các dòng chữ hiện ở phần kết quả, mỗi ý một dòng; rỗng là chưa trả lời. Không có `question`
// (bài đã gỡ) thì hiện thẳng giá trị.
export function describeValue(question, value) {
  if (value === null || value === undefined) return []
  const { input } = question ?? {}
  const choice = id => input?.choices?.find(item => item.id === id)?.label ?? id
  if (Array.isArray(value)) return value.map(choice)
  if (typeof value === 'object') {
    const fields = input?.fields ?? Object.keys(value).map(id => ({ id, label: '' }))
    return fields.filter(field => value[field.id]).map(field => `${field.label} ${value[field.id]}`.trim())
  }
  return [choice(value)]
}

// Câu gõ chữ được tính đúng dù viết khác đáp án: thừa dấu chấm, thừa mạo từ...
const plain = text => straighten(text).normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()
export function isLooseMatch(question, { value, correct_value: key }) {
  const type = question?.input.type
  if (type === 'TEXT') return typeof value === 'string' && typeof key === 'string' && plain(value) !== plain(key)
  if (type === 'MULTI_FIELD') return question.input.fields.some(({ id }) => value?.[id] && key?.[id] && plain(value[id]) !== plain(key[id]))
  return false
}
