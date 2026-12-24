import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { api, setExpiredHandler } from './api'
import { demoAccount, demoPassword, validatePasswordChange } from './demo-auth'
import { flushDrafts, forgetDrafts } from './live/draft-registry'

// Ai đang học: tài khoản mẫu (dữ liệu chỉ ở trình duyệt), hoặc học sinh đã đăng nhập
// (`server: true`). Phiên thật là cookie HttpOnly, nên khi tải lại trang phải hỏi GET /api/auth/me;
// không ghi gì về học sinh thật vào localStorage.
const sessionKey = 'english6-demo-session-v1'
const SessionContext = createContext(null)

function isSampleOpen() {
  try { return JSON.parse(localStorage.getItem(sessionKey))?.id === demoAccount.id } catch { return false }
}

function rememberSample(open) {
  try {
    if (open) localStorage.setItem(sessionKey, JSON.stringify(demoAccount))
    else localStorage.removeItem(sessionKey)
  } catch { /* trình duyệt chặn lưu trữ: chỉ mất việc nhớ tài khoản mẫu */ }
}

const toSession = student => ({ id: student.student_id, username: student.username, name: student.full_name, server: true })

export function DemoSessionProvider({ children }) {
  // status: checking (đang hỏi máy chủ) | offline (chưa hỏi được) | ready.
  // reason, khi chưa có phiên: expired (hết phiên) | signedOut (tự đăng xuất).
  const [state, setState] = useState(() => isSampleOpen()
    ? { status: 'ready', session: demoAccount } : { status: 'checking', session: null })
  const samplePassword = useRef(demoPassword)
  const { session, status } = state

  useEffect(() => {
    setExpiredHandler(() => setState(current => current.session?.server
      ? { status: 'ready', session: null, reason: 'expired' } : current))
    return () => setExpiredHandler(() => {})
  }, [])

  useEffect(() => {
    if (status !== 'checking') return
    // Học sinh có thể đã bấm dùng tài khoản mẫu trong lúc chờ: khi đó bỏ qua câu trả lời.
    const settle = next => setState(current => current.status === 'checking' ? next : current)
    api.get('/api/auth/me').then(
      student => settle({ status: 'ready', session: toSession(student) }),
      error => settle({ status: error.status === 401 ? 'ready' : 'offline', session: null }),
    )
  }, [status])

  const startServerSession = useCallback(student => {
    forgetDrafts(student.student_id)
    setState({ status: 'ready', session: toSession(student) })
  }, [])

  // Quay lại tab, hoặc bấm Back về trang trình duyệt còn giữ: phiên có thể đã hết, hoặc máy dùng
  // chung đã đăng nhập tài khoản khác ở tab khác. Nghe ngay khi trang hiện để không lỡ lần quay lại nào.
  useLayoutEffect(() => {
    if (!session?.server) return
    const check = () => {
      if (document.visibilityState !== 'visible') return
      api.get('/api/auth/me').then(student => { if (student.student_id !== session.id) startServerSession(student) }, () => { /* 401 đã có setExpiredHandler; lỗi mạng thì giữ nguyên */ })
    }
    document.addEventListener('visibilitychange', check)
    window.addEventListener('pageshow', check)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('pageshow', check)
    }
  }, [session, startServerSession])

  const recheck = useCallback(() => setState({ status: 'checking', session: null }), [])

  function openSampleAccount() {
    samplePassword.current = demoPassword
    rememberSample(true)
    setState({ status: 'ready', session: demoAccount })
  }

  // Trả false khi còn bài chưa lưu được, trừ khi `force`. Ném lỗi khi chưa đăng xuất được:
  // cookie còn đó, không được báo là đã đăng xuất.
  async function logout({ force = false } = {}) {
    if (session?.server) {
      if (!await flushDrafts() && !force) return false
      await api.post('/api/auth/logout')
      forgetDrafts()
    } else rememberSample(false)
    setState({ status: 'ready', session: null, reason: 'signedOut' })
    return true
  }

  // Tài khoản mẫu: mật khẩu chỉ đổi trong tab này.
  function changeSamplePassword(values) {
    const errors = validatePasswordChange(values, samplePassword.current)
    if (!Object.keys(errors).length) samplePassword.current = values.password
    return errors
  }

  return <SessionContext.Provider value={{
    ...state, startServerSession, openSampleAccount, logout, recheck, changeSamplePassword,
  }}>{children}</SessionContext.Provider>
}

export function useDemoSession() {
  return useContext(SessionContext)
}
