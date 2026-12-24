import { apiFor } from '../api'
import { createSaver } from './saver'
import { createStore } from './store'

// Bài tự đánh giá (API 15). Mỗi lần lưu gửi cả bài viết, checklist và trạng thái xác nhận.
// store: { text, checklist, saved }; saved là self_assessment máy chủ trả gần nhất, hoặc null.
export function createSelfDraft(studentId, activity) {
  const api = apiFor(studentId)
  const { self_assessment: initial } = activity
  const store = createStore({ text: initial?.text_answer ?? '', checklist: initial?.checklist ?? [], saved: initial })
  const saver = createSaver(() => save(false))
  let onSaved = () => {}

  async function save(confirmed) {
    const { text, checklist } = store.get()
    const saved = await api.put(`/api/activities/${activity.activity_id}/self-assessment`, {
      text_answer: text === '' ? null : text, checklist, confirmed,
    })
    store.set({ saved })
    onSaved(saved)
    return saved
  }

  return {
    store,
    saver,
    setSavedHandler(handler) { onSaved = handler },
    write(text) {
      store.set({ text })
      saver.touch()
    },
    toggle(id) {
      const { checklist } = store.get()
      store.set({ checklist: checklist.includes(id) ? checklist.filter(item => item !== id) : [...checklist, id] })
      saver.touch(250)
    },
    // Nộp bài viết, hoặc "Em đã làm". Không quay lại được.
    async confirm() {
      const mark = await saver.pause()
      try {
        await save(true)
        saver.settle(mark)
      } catch (error) {
        if (saver.isDirty()) saver.touch()
        throw error
      }
    },
  }
}
