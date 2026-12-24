// Các bài đang mở hoặc chưa lưu xong, theo học sinh và hoạt động. Rời trang khi mất mạng thì bài
// vẫn nằm ở đây và tiếp tục thử lưu; mở lại hoạt động (kể cả sau khi đăng nhập lại) thì lấy ra dùng.
const drafts = new Map() // khóa -> { studentId, draft, users }
const keyOf = (studentId, activityId) => `${studentId}:${activityId}`

export const findDraft = (studentId, activityId) => drafts.get(keyOf(studentId, activityId))?.draft

// Gọi khi trang bắt đầu dùng bài; trả hàm để gọi khi rời trang.
export function holdDraft(studentId, activityId, draft) {
  const key = keyOf(studentId, activityId)
  let entry = drafts.get(key)
  if (entry?.draft !== draft) {
    entry = { studentId, draft, users: 0 }
    drafts.set(key, entry)
  }
  entry.users += 1
  return () => {
    entry.users -= 1
    if (drafts.get(key) !== entry) return // đã bỏ, hoặc bài đã nộp
    draft.saver.flush().then(saved => {
      if (saved && entry.users === 0 && drafts.get(key) === entry) drafts.delete(key)
    })
  }
}

export async function flushDrafts() {
  const results = await Promise.all([...drafts.values()].map(({ draft }) => draft.saver.flush()))
  return results.every(Boolean)
}

const hasFailedDrafts = () => [...drafts.values()].some(({ draft }) => draft.saver.store.get().status === 'error')

// Bỏ bài của mọi học sinh, trừ `keepStudentId`. Phải gọi khi đổi tài khoản trên cùng trang: máy chủ
// không nhận bài của em trước nữa, và em sau không được thấy bài đó.
export function forgetDrafts(keepStudentId) {
  for (const [key, { studentId, draft }] of drafts) {
    if (studentId === keepStudentId) continue
    draft.saver.stop()
    drafts.delete(key)
  }
}

// Đóng tab, chuyển ứng dụng trên điện thoại: gửi ngay phần chưa lưu (fetch keepalive).
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushDrafts)
  window.addEventListener('online', flushDrafts)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushDrafts() })
  // Chỉ hỏi lại khi đã thử lưu mà chưa được, vì lúc đó đóng tab là mất bài.
  window.addEventListener('beforeunload', event => { if (hasFailedDrafts()) event.preventDefault() })
}
