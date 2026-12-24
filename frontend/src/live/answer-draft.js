import { apiFor } from '../api'
import { sameValue, toServerValue } from './answer-value'
import { createSaver } from './saver'
import { createStore } from './store'

// Một lượt làm bài tự chấm: mở lượt khi có câu trả lời đầu tiên, tự lưu nháp, nộp (API 9, 10, 11).
// store.answers: question_id -> giá trị đang thấy trên màn hình.
export function createAnswerDraft(studentId, activity) {
  const api = apiFor(studentId)
  const { questions } = activity
  const toMap = answers => Object.fromEntries(answers.map(item => [item.question_id, item.value]))
  let attemptId = activity.draft?.attempt_id ?? null
  let saved = toMap(activity.draft?.answers ?? []) // những gì máy chủ đang giữ
  let opening = null
  let submitting = null
  const store = createStore({ answers: { ...saved } })
  const saver = createSaver(saveChanges)
  let onSaved = () => {}

  const valueOf = question => toServerValue(question, store.get().answers[question.question_id])

  function open() {
    if (attemptId !== null) return Promise.resolve()
    opening ??= api.post(`/api/activities/${activity.activity_id}/attempts`).then(attempt => {
      attemptId = attempt.attempt_id
      // Lượt đã có sẵn, ví dụ mở ở tab khác: giữ câu ở đó, trừ câu vừa trả lời ở đây.
      saved = toMap(attempt.answers)
      store.set({ answers: { ...saved, ...store.get().answers } })
    }).finally(() => { opening = null })
    return opening
  }

  async function saveChanges() {
    await open()
    const changes = questions.map(question => ({ question_id: question.question_id, value: valueOf(question) }))
      .filter(item => !sameValue(item.value, saved[item.question_id]))
    if (!changes.length) return
    const progress = await api.put(`/api/attempts/${attemptId}/answers`, { answers: changes })
    for (const { question_id: id, value } of changes) saved[id] = value
    onSaved(progress)
  }

  async function send() {
    const mark = await saver.pause()
    await open()
    const result = await api.post(`/api/attempts/${attemptId}/submit`, {
      answers: questions.map(question => ({ question_id: question.question_id, value: valueOf(question) })),
    })
    saver.settle(mark)
    return result
  }

  return {
    store,
    saver,
    // Nhận { answered, total, percent } sau mỗi lần lưu nháp.
    setSavedHandler(handler) { onSaved = handler },
    // `value` là giá trị mới, hoặc hàm tính từ giá trị đang có (khi câu trả lời gồm nhiều phần).
    change(questionId, value) {
      const { answers } = store.get()
      store.set({ answers: { ...answers, [questionId]: typeof value === 'function' ? value(answers[questionId] ?? null) : value } })
      // Mở lượt ngay, để đóng tab giữa chừng thì chỉ còn một request phải gửi.
      if (attemptId === null) open().catch(() => { /* saveChanges sẽ gọi lại và báo lỗi */ })
      saver.touch()
    },
    // Gọi lại sau khi mạng lỗi vẫn an toàn: cùng lượt thì máy chủ trả lại kết quả cũ.
    submit() {
      submitting ??= send().catch(error => {
        if (saver.isDirty()) saver.touch() // chưa nộp được thì vẫn phải lưu nháp
        throw error
      }).finally(() => { submitting = null })
      return submitting
    },
  }
}
