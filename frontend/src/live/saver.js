import { createStore } from './store'

const RETRY_MS = [3000, 6000, 15_000, 30_000]

// Tự lưu: gom các thay đổi trong `delay` rồi gọi `send` để gửi trạng thái mới nhất.
// Mỗi lúc chỉ có một lần gửi, nên request về trễ không ghi đè chữ gõ sau.
// store.status: idle (chưa có gì để lưu) | saving (đang chờ gửi hoặc đang gửi) | saved | error.
export function createSaver(send, delay = 1000) {
  const store = createStore({ status: 'idle', error: null })
  let version = 0 // tăng sau mỗi thay đổi
  let savedVersion = 0
  let running = null
  let timer = null
  let retries = 0
  let stopped = false

  function schedule(wait) {
    clearTimeout(timer)
    if (stopped) return
    timer = setTimeout(flush, wait)
  }

  async function run() {
    const target = version
    store.set({ status: 'saving', error: null })
    try {
      await send()
    } catch (error) {
      store.set({ status: 'error', error })
      if (error.retryable) schedule(RETRY_MS[Math.min(retries++, RETRY_MS.length - 1)])
      return
    }
    savedVersion = Math.max(savedVersion, target)
    retries = 0
    if (savedVersion === version) store.set({ status: 'saved' })
  }

  // Lưu ngay mọi thay đổi. Trả true khi không còn gì chưa lưu.
  async function flush() {
    clearTimeout(timer)
    while (!stopped && savedVersion < version) {
      const before = savedVersion
      running ??= run().finally(() => { running = null })
      await running
      if (savedVersion === before) return false
    }
    return true
  }

  return {
    store,
    flush,
    isDirty: () => savedVersion < version,
    touch(wait = delay) {
      version += 1
      retries = 0
      store.set({ status: 'saving', error: null })
      schedule(wait)
    },
    // Trước khi gửi bằng đường khác (nộp bài): dừng tự lưu, chờ lần đang gửi, và trả mốc cho settle.
    async pause() {
      clearTimeout(timer)
      await running
      clearTimeout(timer) // lần vừa xong có thể đã hẹn thử lại
      return version
    },
    // Máy chủ đã nhận mọi thay đổi tới mốc này; phần gõ thêm sau đó vẫn phải lưu tiếp.
    settle(mark) {
      savedVersion = Math.max(savedVersion, mark)
      retries = 0
      if (savedVersion < version) return schedule(delay)
      clearTimeout(timer)
      store.set({ status: 'saved', error: null })
    },
    // Bỏ hẳn, không gửi gì nữa.
    stop() {
      stopped = true
      clearTimeout(timer)
    },
  }
}
