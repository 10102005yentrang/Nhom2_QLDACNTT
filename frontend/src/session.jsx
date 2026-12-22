import { createContext, useContext, useRef, useState } from 'react'
import { api } from './api'
import { demoAccount, demoPassword, readDemoProfile, validatePasswordChange } from './demo-auth'

// Who is in the student workspace: the offline sample account, or a student signed in on the
// app server (`server: true`; the real session is the HttpOnly cookie, this is only for display).
const sessionKey = 'english6-demo-session-v1'
const SessionContext = createContext(null)

function readSession() {
  let value = null
  try { value = JSON.parse(localStorage.getItem(sessionKey)) } catch { /* storage unavailable */ }
  if (value?.id === demoAccount.id) return demoAccount
  const profile = readDemoProfile(value)
  return profile && value.server === true ? { ...profile, server: true } : profile
}

export function DemoSessionProvider({ children }) {
  const [session, setSession] = useState(readSession)
  const samplePassword = useRef(demoPassword)

  function changeSession(account) {
    setSession(account)
    try {
      if (account) localStorage.setItem(sessionKey, JSON.stringify(account))
      else localStorage.removeItem(sessionKey)
    } catch { /* storage unavailable */ }
  }

  async function changePassword(values) {
    if (!session) return { current: 'Em cần đăng nhập để đổi mật khẩu.' }
    if (!session.server) {
      const errors = validatePasswordChange(values, samplePassword.current)
      if (!Object.keys(errors).length) samplePassword.current = values.password
      return errors
    }
    if (values.password !== values.confirmation) return { confirmation: 'Mật khẩu xác nhận không khớp.' }
    try {
      await api('/api/account', { name: session.name, currentPassword: values.current, newPassword: values.password })
      return {}
    } catch (error) {
      return { [error.message.startsWith('Mật khẩu mới') ? 'password' : 'current']: error.message }
    }
  }

  return <SessionContext.Provider value={{
    session,
    changePassword,
    startServerSession: user => changeSession({ id: user.id, username: user.id, name: user.name, server: true }),
    openSampleAccount: () => { samplePassword.current = demoPassword; changeSession(demoAccount) },
    logout: () => {
      if (session?.server) api('/api/logout', {}).catch(() => { /* already signed out on the server */ })
      changeSession(null)
    },
  }}>{children}</SessionContext.Provider>
}

export function useDemoSession() {
  return useContext(SessionContext)
}
