// Cách gọi tên và trạng thái dùng chung cho các trang của tài khoản thật. Không hiện mã kỹ thuật.

export const unitPath = unitId => `/chuong-trinh/${unitId}`
export const lessonPath = (unitId, lessonId) => `/chuong-trinh/${unitId}/${lessonId}`
export const activityPath = (unitId, lessonId, activityId) => `${lessonPath(unitId, lessonId)}?hoat-dong=${activityId}`

export const unitName = unit => `${unit.unit_type === 'REVIEW' ? 'Review' : 'Unit'} ${unit.number}`

// Trạng thái cho StatusBadge.
export function unitStatus({ access, progress }) {
  if (access === 'COMING_SOON') return 'upcoming'
  if (access === 'LOCKED') return 'locked'
  return progressStatus(progress.status)
}
export const progressStatus = status => ({ DONE: 'done', IN_PROGRESS: 'learning' }[status] ?? 'ready')

// Vì sao còn khóa (BR-01, BR-07). Chỉ để giải thích; mở hay khóa do máy chủ quyết định.
export function lockReason(unit, units) {
  const chain = units.filter(item => item.unit_type === 'UNIT').sort((a, b) => a.sort_order - b.sort_order)
  const needed = unit.unit_type === 'REVIEW'
    ? [2, 1, 0].map(back => unit.number * 3 - back)
    : chain.filter(item => item.sort_order < unit.sort_order).slice(-1).map(item => item.number)
  const missing = needed.filter(number => chain.find(item => item.number === number)?.progress.status !== 'DONE')
  if (!missing.length) return 'Em cần hoàn thành Unit trước để mở bài này.'
  return `Hoàn thành ${missing.map(number => `Unit ${number}`).join(', ')} để mở ${unitName(unit)}.`
}

const covers = [
  ['blue', 'school'], ['mint', 'house'], ['violet', 'friends'], ['peach', 'map'], ['mint', 'mountain'], ['peach', 'flower'],
  ['violet', 'tv'], ['blue', 'trophy'], ['peach', 'city'], ['blue', 'future'], ['mint', 'leaf'], ['violet', 'bot'],
]
// Hình trang trí theo thứ tự Unit, dùng chung bộ vẽ với bản mẫu.
export function coverOf({ number }) {
  const [color, art] = covers[(number - 1) % covers.length] ?? covers[0]
  return { color, art }
}

const skills = {
  VOCAB: 'Từ vựng', PRONUNCIATION: 'Phát âm', GRAMMAR: 'Ngữ pháp', EVERYDAY: 'Giao tiếp hằng ngày',
  READING: 'Đọc', LISTENING: 'Nghe', SPEAKING: 'Nói', WRITING: 'Viết',
}
export function activityKind({ skill, grading_mode: mode, activity_type: type }) {
  const kind = mode === 'AUTO' ? 'Bài tập có chấm điểm'
    : mode === 'NONE' ? 'Bài học'
      : type === 'PROJECT' ? 'Dự án' : type === 'FREE_TEXT' && skill !== 'SPEAKING' ? 'Bài viết tự đánh giá' : 'Tự luyện'
  return [skills[skill], kind].filter(Boolean).join(' · ')
}

// Màn hình chỉ hiện số nguyên cho dễ đọc; máy chủ vẫn giữ hai chữ số.
// Tiến độ làm tròn xuống: chưa xong thì không hiện 100%, đã làm một phần thì không hiện 0%.
export const formatPercent = percent => `${percent > 0 && percent < 1 ? 1 : Math.floor(percent)}%`
// Điểm làm tròn thường, nhưng chỉ đạt điểm tối đa mới hiện điểm tối đa.
export const formatPoints = (score, max = 100) => String(score < max ? Math.min(Math.round(score), max - 1) : max)
export const formatScore = ({ score, max_score: max }) => `${formatPoints(score, max)} / ${max}`

// Hoạt động nên làm tiếp trong một bài học: đang dở, rồi bắt buộc chưa xong, rồi chưa xong.
export function nextInLesson(activities) {
  return activities.find(item => item.status === 'IN_PROGRESS')
    ?? activities.find(item => item.required && item.status !== 'DONE')
    ?? activities.find(item => item.status !== 'DONE')
}
