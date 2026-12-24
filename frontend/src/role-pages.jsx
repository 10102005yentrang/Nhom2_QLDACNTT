import { useCallback, useEffect, useState } from 'react'
import { BookOpen, ChartNoAxesColumnIncreasing, Link2, LogOut, ShieldCheck, Users } from 'lucide-react'
import { Navigate, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router'
import { Alert, Brand, Button, LoadingState, PageIntro, ProgressBar } from './components'
import { api, rolePaths } from './legacy-api'
import { loginPath } from './demo-auth'

// Teacher, parent and admin homes in the Figma style, fed by GET /api/state of the app server.
// The server decides what each role may see and do (SEC-001); the role check here only picks the page.

export function RoleLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [state, setState] = useState(null)
  const [error, setError] = useState(null)
  const reload = useCallback(() => api('/api/state').then(setState, setError), [])
  useEffect(() => { reload() }, [reload])

  async function logout() {
    await api('/api/logout', {}).catch(() => { /* already signed out */ })
    navigate(loginPath, { replace: true })
  }

  let content
  if (error?.status === 401) return <Navigate to={loginPath} replace state={{ signInRequired: true }} />
  if (error) content = <Alert type="error">{error.message}</Alert>
  else if (!state) content = <LoadingState />
  else if (rolePaths[state.user.role] !== pathname) return <Navigate to={rolePaths[state.user.role] ?? loginPath} replace />
  else content = <Outlet context={{ state, reload }} />

  return <div className="public-shell">
    <a className="skip-link" href="#role-main">Đến nội dung chính</a>
    <header className="public-header">
      <div className="public-wrap public-header-row">
        <Brand />
        <div className="public-header-actions">
          {state && <span className="role-user">{state.user.name}</span>}
          <Button variant="secondary" onClick={logout}><LogOut size={17} aria-hidden="true" /> Đăng xuất</Button>
        </div>
      </div>
    </header>
    <main className="public-main public-wrap role-main" id="role-main" tabIndex={-1}>{content}</main>
  </div>
}

// Runs a POST that changes data, then reloads the state; the server's message is shown on failure.
function useAction() {
  const { reload } = useOutletContext()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function run(path, body) {
    setBusy(true)
    setError('')
    try { await api(path, body); await reload() }
    catch (failure) { setError(failure.message) }
    setBusy(false)
  }
  return { busy, error, run }
}

function Metrics({ items }) {
  return <div className="home-metric-grid">{items.map(([Icon, tone, name, value, suffix]) =>
    <div className="surface home-metric" key={name}>
      <span className={`tile-icon tile-icon--${tone}`}><Icon size={21} strokeWidth={1.9} aria-hidden="true" /></span>
      <div><span className="stat-label">{name}</span><span className="stat-value">{value}{suffix && <small>{suffix}</small>}</span></div>
    </div>)}</div>
}

export function Table({ caption, head, rows, empty }) {
  return <section className="surface role-table">
    <h2>{caption}</h2>
    {rows.length ? <table>
      <thead><tr>{head.map(cell => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
      <tbody>{rows.map((row, r) => <tr key={r}>{row.map((cell, i) => i ? <td key={i}>{cell}</td> : <th key={i} scope="row">{cell}</th>)}</tr>)}</tbody>
    </table> : <p>{empty}</p>}
  </section>
}

const percent = ({ correct, total }) => total ? Math.round(correct / total * 100) : 0
export const unitName = (units, id) => {
  const unit = units.find(item => item.id === id)
  return unit ? `Unit ${id} · ${unit.title}` : `Unit ${id}`
}
// SQLite CURRENT_TIMESTAMP is UTC without a zone.
export const timeLabel = at => new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(`${at.replace(' ', 'T')}Z`))

export function TeacherHome() {
  const { state: { students, units, assignments } } = useOutletContext()
  const { busy, error, run } = useAction()
  const [unitId, setUnitId] = useState('')
  const assigned = new Set(assignments.map(item => item.unitId))
  const open = units.filter(unit => !assigned.has(unit.id))
  const latest = students.map(student => student.history[0]).filter(Boolean)
  const average = latest.length ? `${Math.round(latest.reduce((sum, attempt) => sum + percent(attempt), 0) / latest.length)}%` : '–'

  async function assign(event) {
    event.preventDefault()
    await run('/api/assign', { unitId: Number(unitId) })
    setUnitId('')
  }

  return <>
    <title>Lớp học của tôi · English 6</title>
    <PageIntro kicker="GIÁO VIÊN" title="Lớp học của tôi" description="Theo dõi tiến độ cả lớp theo Unit và giao Unit mới cho lớp." />
    <Metrics items={[[Users, 'blue', 'Học sinh trong lớp', students.length], [BookOpen, 'green', 'Unit đã giao', assigned.size, ` / ${units.length}`],
      [ChartNoAxesColumnIncreasing, 'amber', 'Điểm trung bình lần nộp gần nhất', average]]} />
    <Table caption="Tiến độ học sinh" head={['Học sinh', 'Unit hoàn thành', 'Lần nộp gần nhất']} empty="Lớp chưa có học sinh."
      rows={students.map(({ name, completed, history: [last] }) => [name, `${completed.length}/${units.length}`,
        last ? `${unitName(units, last.unitId)}: ${last.correct}/${last.total}` : 'Chưa nộp bài'])} />
    <section className="surface role-table">
      <h2>Giao Unit cho lớp</h2>
      <p>Đã giao: {assigned.size ? [...assigned].sort((a, b) => a - b).map(id => `Unit ${id}`).join(', ') : 'chưa có Unit nào'}.</p>
      {open.length ? <form className="role-form" onSubmit={assign}>
        <label className="field-label" htmlFor="assign-unit">Chọn Unit</label>
        <select id="assign-unit" className="select" value={unitId} onChange={event => setUnitId(event.target.value)} required>
          <option value="">Chọn Unit</option>
          {open.map(unit => <option key={unit.id} value={unit.id}>{unitName(units, unit.id)}</option>)}
        </select>
        <Button type="submit" disabled={busy || !unitId}>Giao Unit</Button>
      </form> : <p>Đã giao tất cả Unit.</p>}
      {error && <Alert type="error">{error}</Alert>}
    </section>
  </>
}

export function ParentHome() {
  const { state: { students, units, linked } } = useOutletContext()
  const terms = [...new Set(units.map(unit => unit.term))]
  return <>
    <title>Tiến độ của con · English 6</title>
    <PageIntro kicker="PHỤ HUYNH" title="Tiến độ của con" description="Xem kết quả tổng hợp của con. Bài làm chi tiết chỉ giáo viên và học sinh xem được." />
    {!linked && <Alert type="error">Tài khoản chưa được liên kết với học sinh nào, hoặc liên kết đã bị thu hồi. Hãy liên hệ nhà trường để xác minh.</Alert>}
    {students.map(student => <section className="surface role-table" key={student.id}>
      <h2>{student.name}</h2>
      <p>Đã hoàn thành {student.completed.length}/{units.length} Unit.</p>
      {terms.map(term => {
        const inTerm = units.filter(unit => unit.term === term)
        const done = inTerm.filter(unit => student.completed.includes(unit.id)).length
        return <div key={term}><p>Học kỳ {term}: {done}/{inTerm.length} Unit</p>
          <ProgressBar value={percent({ correct: done, total: inTerm.length })} label={`Tiến độ học kỳ ${term} của ${student.name}`} /></div>
      })}
    </section>)}
  </>
}

const roleNames = { student: 'Học sinh', teacher: 'Giáo viên', parent: 'Phụ huynh', admin: 'Quản trị viên' }

export function AdminHome() {
  const { state: { user, users, audit, linked } } = useOutletContext()
  const { busy, error, run } = useAction()
  const count = role => users.filter(account => account.role === role).length
  return <>
    <title>Quản trị · English 6</title>
    <PageIntro kicker="QUẢN TRỊ VIÊN" title="Quản trị" description="Tổng quan tài khoản, khóa hoặc mở tài khoản và liên kết phụ huynh với học sinh." />
    <Metrics items={[[Users, 'blue', 'Học sinh', count('student')], [Users, 'green', 'Giáo viên', count('teacher')], [Users, 'amber', 'Phụ huynh', count('parent')],
      [ShieldCheck, 'blue', 'Tài khoản đang khóa', users.filter(account => !account.active).length]]} />
    {error && <Alert type="error">{error}</Alert>}
    <Table caption="Tài khoản" head={['Tên', 'Vai trò', 'Trạng thái', 'Thao tác']} empty="Chưa có tài khoản."
      rows={users.map(account => [account.name, roleNames[account.role] ?? account.role, account.active ? 'Đang hoạt động' : 'Đang khóa',
        account.id === user.id ? 'Tài khoản của bạn' : <Button variant="secondary" disabled={busy} onClick={() => run('/api/user', { id: account.id, active: !account.active })}
          aria-label={`${account.active ? 'Khóa' : 'Mở khóa'} tài khoản ${account.name}`}>{account.active ? 'Khóa' : 'Mở khóa'}</Button>])} />
    <section className="surface role-table">
      <h2>Liên kết phụ huynh – học sinh</h2>
      <p className="role-note"><Link2 size={16} aria-hidden="true" /> Liên kết giữa tài khoản phụ huynh và học sinh mẫu: {linked ? 'đang hoạt động' : 'đã thu hồi'}.</p>
      <Button variant="secondary" disabled={busy} onClick={() => run('/api/link', { active: !linked })}>{linked ? 'Thu hồi liên kết' : 'Xác minh liên kết'}</Button>
    </section>
    <Table caption="Nhật ký gần đây" head={['Thời gian', 'Người thực hiện', 'Thao tác']} empty="Chưa có nhật ký."
      rows={audit.slice(0, 15).map(entry => [timeLabel(entry.at), entry.actor, entry.action])} />
  </>
}
