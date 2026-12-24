import { useLayoutEffect, useReducer } from 'react'

// Trạng thái nằm ngoài React, để bài đang làm còn đó khi trang đã đóng mà chưa lưu xong.
export function createStore(initial) {
  let state = initial
  const listeners = new Set()
  return {
    get: () => state,
    set(changes) {
      state = { ...state, ...changes }
      listeners.forEach(listener => listener())
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

// Không dùng useSyncExternalStore: nó chỉ bắt đầu nghe sau khi trang đã hiện, nên bấm liền hai lần
// lúc bài vừa mở thì lần sau tính theo câu trả lời cũ. useLayoutEffect nghe ngay khi trang hiện.
export function useStore(store) {
  const [, rerender] = useReducer(count => count + 1, 0)
  const state = store.get()
  useLayoutEffect(() => {
    if (store.get() !== state) rerender()
    return store.subscribe(rerender)
  }, [store])
  return state
}
