import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { api, setCurrentStudent, setSessionLostHandler } from './api'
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
  // switched: trang tự chuyển sang tài khoản vừa đăng nhập ở tab khác; cần báo cho học sinh.
  const [state, setState] = useState(() => isSampleOpen()
    ? { status: 'ready', session: demoAccount } : { status: 'checking', session: null })
  const samplePassword = useRef(demoPassword)
  const { session, status } = state

  // useLayoutEffect: phải xong trước khi các trang con gửi request đầu tiên trong useEffect của chúng.
  const studentId = session?.server ? session.id : null
  useLayoutEffect(() => setCurrentStudent(studentId), [studentId])

  // Câu trả lời về trễ của em đã rời đi thì không đụng tới em đang học.
  useLayoutEffect(() => {
    setSessionLostHandler((code, sender) => setState(current => {
      if (!current.session?.server || current.session.id !== sender) return current
      return code === 'ACCOUNT_CHANGED' ? { status: 'checking', session: null, switched: true }
        : { status: 'ready', session: null, reason: 'expired' }
    }))
    return () => setSessionLostHandler(() => {})
  }, [])

  const startServerSession = useCallback((student, { switched = false } = {}) => {
    forgetDrafts(student.student_id)
    rememberSample(false)
    setState({ status: 'ready', session: toSession(student), switched })
  }, [])

  useEffect(() => {
    if (status !== 'checking') return
    // Bỏ qua câu trả lời đến trễ: học sinh đã bấm dùng tài khoản mẫu trong lúc chờ, hoặc đã hỏi lại lần khác.
    let latest = true
    const settle = next => setState(current => latest && current.status === 'checking' ? { ...next, switched: current.switched } : current)
    api.get('/api/auth/me').then(
      student => {
        forgetDrafts(student.student_id)
        settle({ status: 'ready', session: toSession(student) })
      },
      error => settle({ status: error.status === 401 ? 'ready' : 'offline', session: null }),
    )
    return () => { latest = false }
  }, [status])

  // Quay lại tab hay cửa sổ, hoặc bấm Back về trang trình duyệt còn giữ: phiên có thể đã hết, hoặc máy
  // dùng chung đã đăng nhập tài khoản khác ở tab khác. Nghe ngay khi trang hiện để không lỡ lần nào.
  useLayoutEffect(() => {
    if (!session?.server) return
    let asking = false // một lần quay lại thường phát cả hai sự kiện
    let left = false
    const check = async () => {
      if (asking || document.visibilityState !== 'visible') return
      asking = true
      try {
        const student = await api.get('/api/auth/me')
        if (!left && student.student_id !== session.id) startServerSession(student, { switched: true })
      } catch { /* hết phiên đã có setSessionLostHandler; lỗi mạng thì giữ nguyên */ }
      asking = false
    }
    document.addEventListener('visibilitychange', check)
    window.addEventListener('pageshow', check)
    window.addEventListener('focus', check)
    return () => {
      left = true
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('pageshow', check)
      window.removeEventListener('focus', check)
    }
  }, [session, startServerSession])

  const recheck = useCallback(() => setState(current => ({ status: 'checking', session: null, switched: current.switched })), [])
  const closeSwitchedNotice = useCallback(() => setState(current => ({ ...current, switched: false })), [])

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
    ...state, startServerSession, openSampleAccount, logout, recheck, changeSamplePassword, closeSwitchedNotice,
  }}>{children}</SessionContext.Provider>
}

export function useDemoSession() {
  return useContext(SessionContext)
}
