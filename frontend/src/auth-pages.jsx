import { useEffect, useState } from 'react'
import { ArrowRight, Eye, EyeOff, FlaskConical, IdCard, LockKeyhole, Sparkles, UserRound } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { Alert, Button, ConfirmationModal, InputField } from './components'
import { api } from './api'
import { dashboardPath, loginPath, normalizeUsername, registerPath, validateLogin, validateRegistration } from './demo-auth'
import { usePageTitle } from './page'
import { appText } from './platform'
import { useDemoSession } from './session'
import { resetDemoData } from './student-data'

function AuthLayout({ registration = false, children }) {
  const { state } = useLocation()
  usePageTitle(registration ? 'Tạo tài khoản' : 'Đăng nhập')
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
        <Link to={registration ? loginPath : registerPath} state={state}>{registration ? 'Đăng nhập' : 'Đăng ký'}</Link>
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

// Lỗi của máy chủ khi gửi form. Khi nhập sai quá nhiều lần thì khóa nút cho tới hết thời gian chờ.
// Máy chủ đếm theo tên đăng nhập, nên chỉ khóa khi `username` còn là tên đã bị chặn.
export function useFormFailure(username = '') {
  const [failure, setFailure] = useState('')
  const [block, setBlock] = useState(null) // { username, message, until }
  const [now, setNow] = useState(0)
  const waitUntil = block?.until ?? 0
  const blocked = block?.username === username
  const seconds = blocked ? Math.max(0, Math.ceil((waitUntil - now) / 1000)) : 0
  useEffect(() => {
    if (!waitUntil) return
    const timer = setInterval(() => {
      setNow(Date.now())
      if (Date.now() >= waitUntil) setBlock(null)
    }, 1000)
    return () => clearInterval(timer)
  }, [waitUntil])
  return {
    failure: blocked ? block.message : failure,
    waiting: seconds > 0 ? `Chờ ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : '',
    clear: () => setFailure(''),
    report(error) {
      if (!error.retryAfter) return setFailure(error.message)
      setNow(Date.now())
      setBlock({ username, message: error.message, until: Date.now() + error.retryAfter * 1000 })
    },
  }
}

// Vào trang học sau khi đăng nhập: trang đang mở dở lúc hết phiên, hoặc Trang chủ.
function SignedIn() {
  const { state } = useLocation()
  return <Navigate to={state?.from ?? dashboardPath} replace />
}

export function Login() {
  const { session, startServerSession, openSampleAccount } = useDemoSession()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [values, setValues] = useState({ username: '', password: '' })
  const [errors, setErrors] = useState({})
  const form = useFormFailure(normalizeUsername(values.username))
  const [busy, setBusy] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetStatus, setResetStatus] = useState(null)
  if (session?.server) return <SignedIn />

  function update(event) {
    const { name, value } = event.target
    setValues(current => ({ ...current, [name]: value }))
    setErrors(current => ({ ...current, [name]: '' }))
    form.clear()
  }
  async function submit(event) {
    event.preventDefault()
    const next = validateLogin(values)
    setErrors(next)
    if (Object.keys(next).length) return focusError('login', next)
    setBusy(true)
    try {
      startServerSession(await api.post('/api/auth/login', values))
    } catch (error) {
      form.report(error)
      setErrors(error.fields)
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
    {state?.signInRequired && <p className="auth-required" role="status">{state.expired
      ? 'Em đã hết phiên đăng nhập. Đăng nhập lại để học tiếp nhé.' : 'Em cần đăng nhập để mở trang này.'}</p>}
    <form className="auth-form" noValidate onSubmit={submit}>
      <InputField id="login-username" name="username" label="Tên đăng nhập" icon={UserRound} placeholder="Nhập tên đăng nhập" autoComplete="username" autoCapitalize="none" spellCheck={false}
        required maxLength={64} value={values.username} onChange={update} error={errors.username} />
      <PasswordField id="login-password" name="password" label="Mật khẩu" placeholder="Nhập mật khẩu" autoComplete="current-password" maxLength={128}
        value={values.password} onChange={update} error={errors.password} />
      {form.failure && <Alert type="error">{form.failure}</Alert>}
      <Button type="submit" disabled={busy || Boolean(form.waiting)}>{form.waiting || busy ? form.waiting || 'Đang đăng nhập…' : <>Đăng nhập <ArrowRight size={18} /></>}</Button>
    </form>
    <div className="demo-box">
      <div className="demo-box-title"><span className="tile-icon tile-icon--blue"><FlaskConical size={17} /></span><div><strong>Xem thử không cần tài khoản</strong>
        <p>{appText('Dữ liệu mẫu, chỉ lưu trên trình duyệt này.')}</p></div></div>
      <p>Khám phá Unit đã hoàn thành, Unit đang học, bài còn khóa và Review đã mở.</p>
      <div className="demo-box-actions">
        <Button variant="secondary" onClick={() => { openSampleAccount(); navigate(dashboardPath, { replace: true }) }}>Dùng tài khoản mẫu</Button>
        <Button variant="secondary" onClick={() => setResetOpen(true)}>Đặt lại dữ liệu mẫu</Button>
      </div>
      {resetStatus !== null && <Alert type={resetStatus ? 'success' : 'error'}>{resetStatus ? 'Đã đặt lại dữ liệu mẫu. Dùng tài khoản mẫu để xem tiến độ ban đầu.' : appText('Không thể đặt lại dữ liệu vì trình duyệt không cho phép lưu trữ.')}</Alert>}
    </div>
    {resetOpen && <ConfirmationModal title="Đặt lại dữ liệu mẫu?" description="Tiến độ, bài đã nộp, bản nháp và từ đã lưu của tài khoản mẫu sẽ trở về trạng thái ban đầu. Hồ sơ học sinh khác không thay đổi."
      confirmLabel="Đặt lại dữ liệu mẫu" onCancel={() => setResetOpen(false)} onConfirm={resetDemo} />}
  </AuthLayout>
}

export function Registration() {
  const { session, startServerSession } = useDemoSession()
  const [values, setValues] = useState({ full_name: '', username: '', password: '', confirmation: '' })
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  if (session?.server) return <SignedIn />

  function update(event) {
    const { name, value } = event.target
    setValues(current => ({ ...current, [name]: value }))
    setErrors(current => ({ ...current, [name]: '', ...(name === 'password' && { confirmation: '' }) }))
    setFailure('')
  }
  function show(next) {
    setErrors(next)
    focusError('register', next)
  }
  async function submit(event) {
    event.preventDefault()
    const next = validateRegistration(values)
    if (Object.keys(next).length) return show(next)
    setBusy(true)
    const { confirmation: _, ...body } = values
    try {
      startServerSession(await api.post('/api/auth/register', body))
    } catch (error) {
      setBusy(false)
      if (error.code === 'USERNAME_TAKEN') return show({ username: 'Tên này đã có bạn dùng. Em chọn tên khác nhé.' })
      show(error.fields)
      if (!Object.keys(error.fields).length) setFailure(error.message)
    }
  }

  return <AuthLayout registration>
    <form className="auth-form" noValidate onSubmit={submit}>
      <InputField id="register-full_name" name="full_name" label="Họ và tên" icon={IdCard} placeholder="Ví dụ: Nguyễn Minh Anh" autoComplete="name"
        required maxLength={150} value={values.full_name} onChange={update} error={errors.full_name} />
      <InputField id="register-username" name="username" label="Tên đăng nhập" icon={UserRound} placeholder="Ví dụ: minhanh6a" autoComplete="username" autoCapitalize="none" spellCheck={false}
        required maxLength={32} value={values.username} onChange={update} error={errors.username} aria-describedby="register-username-hint" />
      <p className="auth-hint" id="register-username-hint">3–32 ký tự: chữ không dấu, số, dấu chấm hoặc gạch dưới.</p>
      <PasswordField id="register-password" name="password" label="Mật khẩu" placeholder="Ít nhất 6 ký tự" autoComplete="new-password" maxLength={128}
        value={values.password} onChange={update} error={errors.password} />
      <PasswordField id="register-confirmation" name="confirmation" label="Nhập lại mật khẩu" placeholder="Nhập lại mật khẩu" autoComplete="new-password" maxLength={128}
        value={values.confirmation} onChange={update} error={errors.confirmation} />
      {failure && <Alert type="error">{failure}</Alert>}
      <Button type="submit" disabled={busy}>{busy ? 'Đang tạo tài khoản…' : <>Tạo tài khoản <ArrowRight size={18} /></>}</Button>
    </form>
    <p className="auth-note">Em ghi lại mật khẩu ở nơi an toàn nhé: hiện chưa có cách lấy lại khi quên.</p>
  </AuthLayout>
}
