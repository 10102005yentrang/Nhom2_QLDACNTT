import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, FlaskConical, LockKeyhole, Sparkles, UserRound } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { Alert, Button, ConfirmationModal, InputField } from './components'
import { api, rolePaths } from './api'
import { dashboardPath, loginPath, registerPath, validateLogin } from './demo-auth'
import { useDemoSession } from './session'
import { resetDemoData } from './student-data'

const accountNote = 'Tài khoản do giáo viên hoặc quản trị viên cấp. Mật khẩu được kiểm tra trên máy chủ của nhà trường, không lưu trên thiết bị.'

function AuthLayout({ registration = false, children }) {
  return <div className="auth-wrap public-wrap"><div className="auth-grid">
    <aside className="auth-illustration">
      <div className="auth-illustration-copy">
        <span className="welcome-pill"><Sparkles size={14} /> GLOBAL SUCCESS 6</span>
        <p>Từng bước nhỏ,<br />mỗi ngày tiến bộ.</p>
        <small>Góc tự học tiếng Anh dành cho học sinh lớp 6.</small>
      </div>
      <img src="/study-welcome.webp" alt="" width="1000" height="750" />
    </aside>
    <section className="surface auth-card" aria-labelledby="auth-title">
      <h1 id="auth-title">{registration ? 'Tạo tài khoản' : 'Đăng nhập'}</h1>
      <p className="auth-subtitle">{registration ? 'Bắt đầu lộ trình học tiếng Anh của riêng em.' : 'Chào mừng em trở lại góc học tập!'}</p>
      {children}
      <p className="auth-switch">{registration ? 'Em đã có tài khoản?' : 'Em chưa có tài khoản?'}{' '}
        <Link to={registration ? loginPath : registerPath}>{registration ? 'Đăng nhập' : 'Đăng ký'}</Link>
      </p>
    </section>
  </div></div>
}

export function PasswordField({ label, id, ...props }) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  return <InputField id={id} label={label} type={visible ? 'text' : 'password'} icon={LockKeyhole} required {...props}
    trailing={<button type="button" className="icon-button password-toggle" aria-label={`${visible ? 'Ẩn' : 'Hiện'} ${label.toLocaleLowerCase('vi')}`}
      aria-controls={id} aria-pressed={visible} onClick={() => setVisible(!visible)}><Icon size={18} aria-hidden="true" /></button>} />
}

export function focusError(prefix, errors) {
  const first = Object.keys(errors)[0]
  if (first) requestAnimationFrame(() => document.getElementById(`${prefix}-${first}`)?.focus())
}

export function Login() {
  const { session, startServerSession, openSampleAccount } = useDemoSession()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [values, setValues] = useState({ username: '', password: '' })
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetStatus, setResetStatus] = useState(null)
  if (session) return <Navigate to={dashboardPath} replace />

  function update(event) {
    const { name, value } = event.target
    setValues(current => ({ ...current, [name]: value }))
    setErrors(current => ({ ...current, [name]: '' }))
    setFailure('')
  }
  async function submit(event) {
    event.preventDefault()
    const next = validateLogin(values)
    setErrors(next)
    if (Object.keys(next).length) return focusError('login', next)
    setBusy(true)
    try {
      await api('/api/login', { username: values.username.trim(), password: values.password })
      const { user } = await api('/api/state')
      if (user.role === 'student') startServerSession(user)
      navigate(rolePaths[user.role] ?? '/', { replace: true })
    } catch (error) {
      setFailure(error.message)
      setBusy(false)
    }
  }

  function resetDemo() {
    let reset = false
    try { reset = resetDemoData(globalThis.localStorage) } catch { /* Storage is disabled. */ }
    setResetStatus(reset)
    setResetOpen(false)
  }

  return <AuthLayout>
    {state?.signInRequired && <p className="auth-required" role="status">Em cần đăng nhập để mở trang này.</p>}
    {state?.passwordChanged && <Alert>Đã đổi mật khẩu. Hãy đăng nhập lại bằng mật khẩu mới.</Alert>}
    <form className="auth-form" noValidate onSubmit={submit}>
      <InputField id="login-username" name="username" label="Tên đăng nhập" icon={UserRound} placeholder="Nhập tên đăng nhập" autoComplete="username" autoCapitalize="none" spellCheck={false}
        required maxLength={64} value={values.username} onChange={update} error={errors.username} />
      <PasswordField id="login-password" name="password" label="Mật khẩu" placeholder="Nhập mật khẩu" autoComplete="current-password" maxLength={128}
        value={values.password} onChange={update} error={errors.password} />
      {failure && <Alert type="error">{failure}</Alert>}
      <Button type="submit" disabled={busy}>{busy ? 'Đang đăng nhập…' : <>Đăng nhập <ArrowRight size={18} /></>}</Button>
    </form>
    <div className="demo-box">
      <div className="demo-box-title"><span className="tile-icon tile-icon--blue"><FlaskConical size={17} /></span><div><strong>Xem thử không cần tài khoản</strong>
        <p>Dữ liệu mẫu, chỉ lưu trên trình duyệt này.</p></div></div>
      <p>Khám phá Unit đã hoàn thành, Unit đang học, bài còn khóa và Review đã mở.</p>
      <div className="demo-box-actions">
        <Button variant="secondary" onClick={() => { openSampleAccount(); navigate(dashboardPath, { replace: true }) }}>Dùng tài khoản mẫu</Button>
        <Button variant="secondary" onClick={() => setResetOpen(true)}>Đặt lại dữ liệu mẫu</Button>
      </div>
      {resetStatus !== null && <Alert type={resetStatus ? 'success' : 'error'}>{resetStatus ? 'Đã đặt lại dữ liệu mẫu. Dùng tài khoản mẫu để xem tiến độ ban đầu.' : 'Không thể đặt lại dữ liệu vì trình duyệt không cho phép lưu trữ.'}</Alert>}
    </div>
    <p className="auth-note">{accountNote}</p>
    {resetOpen && <ConfirmationModal title="Đặt lại dữ liệu mẫu?" description="Tiến độ, bài đã nộp, bản nháp và từ đã lưu của tài khoản mẫu sẽ trở về trạng thái ban đầu. Hồ sơ học sinh khác không thay đổi."
      confirmLabel="Đặt lại dữ liệu mẫu" onCancel={() => setResetOpen(false)} onConfirm={resetDemo} />}
  </AuthLayout>
}

// The app server has no self sign-up: teachers and admins create accounts.
export function Registration() {
  return <AuthLayout registration>
    <Alert>Tài khoản học sinh do giáo viên hoặc quản trị viên của trường cấp. Em hãy hỏi thầy cô tên đăng nhập và mật khẩu.</Alert>
    <p className="auth-note">{accountNote}</p>
    <Button to={loginPath}>Đến trang đăng nhập <ArrowRight size={18} /></Button>
  </AuthLayout>
}
