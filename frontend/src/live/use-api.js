import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'

// Tải dữ liệu cho một trang. `path` null thì chưa tải. Đổi path thì bỏ dữ liệu cũ và bỏ qua câu trả
// lời về trễ của path trước. `reload` giữ dữ liệu cũ trên màn hình cho tới khi có dữ liệu mới.
export function useApi(path, fetcher = api.get) {
  const [state, setState] = useState({ path: null, data: null, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (path === null) return
    let current = true
    fetcher(path).then(
      data => { if (current) setState({ path, data, error: null }) },
      error => { if (current) setState(old => ({ path, data: old.path === path ? old.data : null, error })) },
    )
    return () => { current = false }
  }, [path, attempt, fetcher])

  const reload = useCallback(() => {
    setState(old => ({ ...old, error: null }))
    setAttempt(count => count + 1)
  }, [])
  const setData = useCallback(change => setState(old => old.data ? { ...old, data: change(old.data) } : old), [])

  const ready = path !== null && state.path === path
  return { data: ready ? state.data : null, error: ready ? state.error : null, reload, setData }
}
