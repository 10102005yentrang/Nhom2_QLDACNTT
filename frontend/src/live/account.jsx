import { useState } from 'react'
import { ChartNoAxesColumnIncreasing, LockKeyhole, LogOut, UserRound } from 'lucide-react'
import { api } from '../api'
import { focusError, PasswordField, useFormFailure } from '../auth-pages'
import { ActivityCard, Alert, Avatar, Button, PageIntro, ProgressBar, TextArrow } from '../components'
import { validateNewPassword } from '../demo-auth'
import { useLogout } from '../logout'
import { usePage } from '../page'
import { useDemoSession } from '../session'
import { formatPercent } from './model'
import { PartState } from './page-state'
import { useApi } from './use-api'

export function LiveAccount() {
  const { session } = useDemoSession()
  const logout = useLogout()
  const progress = useApi('/api/progress')
  usePage('Tài khoản', [{ label: 'Tài khoản' }])
  return <div className="live-page">
    <PageIntro kicker="GÓC CÁ NHÂN" title="Tài khoản" description="Thông tin của em và mật khẩu đăng nhập." />
    <div className="student-account-overview">
      <ActivityCard icon={UserRound} title="Hồ sơ học sinh">
        <div className="student-profile"><Avatar large /><dl>
          <div><dt>Họ và tên</dt><dd className="student-full-name">{session.name}</dd></div>
          <div><dt>Tên đăng nhập</dt><dd>{session.username}</dd></div></dl></div>
        <Button variant="secondary" disabled={logout.busy} onClick={logout.start}><LogOut size={17} aria-hidden="true" /> {logout.label}</Button>
        {logout.dialog}
      </ActivityCard>
      <ActivityCard icon={ChartNoAxesColumnIncreasing} title="Tổng quan học tập" tone="green">
        {!progress.data ? <PartState request={progress} /> : <>
          <div className="account-progress-label"><span>Tiến độ chương trình</span><strong>{formatPercent(progress.data.program.percent)}</strong></div>
          <ProgressBar value={progress.data.program.percent} label="Tiến độ chương trình" />
          <TextArrow to="/tien-do">Xem tiến độ chi tiết</TextArrow></>}
      </ActivityCard>
    </div>
    <ChangePassword />
  </div>
}

const empty = { current: '', password: '', confirmation: '' }
const fields = [
  ['current', 'Mật khẩu hiện tại', 'current-password'],
  ['password', 'Mật khẩu mới', 'new-password'],
  ['confirmation', 'Nhập lại mật khẩu mới', 'new-password'],
]

function validate({ current, password, confirmation }) {
  const errors = { ...(!current && { current: 'Em hãy nhập mật khẩu hiện tại.' }), ...validateNewPassword(password, confirmation) }
  if (!errors.password && password === current) errors.password = 'Mật khẩu mới phải khác mật khẩu hiện tại.'
  return errors
}

function ChangePassword() {
  const [values, setValues] = useState(empty)
  const [errors, setErrors] = useState({})
  const [changed, setChanged] = useState(false)
  const [busy, setBusy] = useState(false)
  const form = useFormFailure()

  function update(event) {
    const { name, value } = event.target
    setValues(old => ({ ...old, [name]: value }))
    setErrors(old => ({ ...old, [name]: '', ...(name === 'password' && { confirmation: '' }) }))
    setChanged(false)
    form.clear()
  }
  function show(next) {
    setErrors(next)
    focusError('account-password', next)
  }
  async function submit(event) {
    event.preventDefault()
    const next = validate(values)
    if (Object.keys(next).length) return show(next)
    setBusy(true)
    try {
      await api.put('/api/auth/password', { current_password: values.current, new_password: values.password })
      setValues(empty)
      setChanged(true)
    } catch (error) {
      const { current_password: current, new_password: password } = error.fields
      if (error.code === 'WRONG_PASSWORD') show({ current: error.message })
      else if (current || password) show({ ...(current && { current }), ...(password && { password }) })
      else form.report(error)
    }
    setBusy(false)
  }

  return <ActivityCard icon={LockKeyhole} title="Đổi mật khẩu">
    <form className="account-password-form" noValidate onSubmit={submit}>
      {fields.map(([name, label, autoComplete]) => <PasswordField key={name} id={`account-password-${name}`} name={name} label={label} autoComplete={autoComplete}
        maxLength={128} value={values[name]} onChange={update} error={errors[name]} placeholder={name === 'password' ? 'Ít nhất 6 ký tự' : undefined} />)}
      {form.failure && <Alert type="error">{form.failure}</Alert>}
      {changed && <Alert>Đã đổi mật khẩu. Lần sau em đăng nhập bằng mật khẩu mới nhé.</Alert>}
      <Button type="submit" disabled={busy || Boolean(form.waiting)}>{form.waiting || (busy ? 'Đang đổi…' : 'Đổi mật khẩu')}</Button>
    </form>
  </ActivityCard>
}
