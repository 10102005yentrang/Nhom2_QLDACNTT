import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, ClipboardList, Layers3, LockKeyhole, Sparkles } from 'lucide-react'
import { Navigate, useParams } from 'react-router'
import { Alert, Button, EmptyState, LoadingState, PageIntro, ProgressBar, StatusBadge } from './components'
import { api } from './api'
import { loginPath } from './demo-auth'
import { useDemoSession } from './session'

// Student pages for an account signed in on the app server, fed by GET /api/state (WBS 1.3.7.1, phase 2).
// The sample account keeps the Figma pages; the server still checks every unit request itself.

const terms = [1, 2]

// Same rule as accessible() in app/school.mjs: within a term, every earlier unit must be completed.
export function unitStatus(unit, state) {
  if (state.completed.includes(unit.id)) return 'done'
  const open = state.units.every(other => other.term !== unit.term || other.id >= unit.id || state.completed.includes(other.id))
  return open ? 'open' : 'locked'
}

function useSchoolState() {
  const { logout } = useDemoSession()
  const [state, setState] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => { api('/api/state').then(setState, setError) }, [])
  // A 401 means the server session ended: clear the local one too.
  useEffect(() => { if (error?.status === 401) logout() }, [error]) // logout changes each render; run once per error
  return { state, error }
}

// Loads the state, then renders `children(state)`; handles signed-out, wrong role, errors and loading.
function WithState({ children }) {
  const { state, error } = useSchoolState()
  if (error?.status === 401) return <Navigate to={loginPath} replace state={{ signInRequired: true }} />
  if (error) return <Alert type="error">{error.message}</Alert>
  if (!state) return <LoadingState />
  if (state.user.role !== 'student') return <Alert type="error">Tài khoản này không phải tài khoản học sinh.</Alert>
  return children(state)
}

function SchoolUnitCard({ unit, state, assigned }) {
  const status = unitStatus(unit, state)
  return <article className={`surface unit-card catalog-unit-card${status === 'locked' ? ' unit-card--blocked' : ''}`}>
    <div className="unit-card-body">
      <div className="unit-meta"><span className="unit-number">UNIT {String(unit.id).padStart(2, '0')}</span><StatusBadge status={status} /></div>
      <h3 lang="en">{unit.title}</h3>
      {assigned && <p className="unit-translation"><ClipboardList size={14} aria-hidden="true" /> Giáo viên đã giao</p>}
      {status === 'locked' && <p className="unit-access-note">Làm đúng 3/3 câu ở các Unit trước trong học kỳ để mở khóa.</p>}
      <div className="catalog-card-actions">
        {status === 'locked'
          ? <Button disabled>Đã khóa</Button>
          : <Button to={`/chuong-trinh/${unit.id}`} variant={status === 'done' ? 'secondary' : 'primary'} aria-label={`${status === 'done' ? 'Ôn lại' : 'Vào học'} Unit ${unit.id}: ${unit.title}`}>{status === 'done' ? 'Ôn lại' : 'Vào học'} <ArrowRight size={16} aria-hidden="true" /></Button>}
      </div>
    </div>
  </article>
}

function termCount(state, term) {
  const ids = state.units.filter(unit => unit.term === term).map(unit => unit.id)
  return { done: ids.filter(id => state.completed.includes(id)).length, total: ids.length }
}

export function SchoolHome() {
  return <WithState>{state => {
    const next = state.units.find(unit => unitStatus(unit, state) === 'open')
    const assigned = state.assignments.map(item => state.units.find(unit => unit.id === item.unitId)).filter(Boolean)
    return <div className="student-home">
      <section className="hero home-hero" aria-labelledby="home-title">
        <div className="hero-orbit" aria-hidden="true" />
        <img className="hero-image" src="/study-hero.webp" alt="" fetchPriority="high" />
        <div className="hero-copy">
          <span className="hero-label"><Sparkles size={14} strokeWidth={2.1} aria-hidden="true" /> TIẾNG ANH 6 · GLOBAL SUCCESS</span>
          <h1 id="home-title">Chào {state.user.name}!</h1>
          <p>Em đã hoàn thành {state.completed.length}/{state.units.length} Unit.</p>
        </div>
      </section>

      <section aria-labelledby="overview-title">
        <div className="section-heading"><h2 id="overview-title">Tổng quan học tập</h2></div>
        <div className="home-metric-grid">{terms.map(term => {
          const { done, total } = termCount(state, term)
          return <div className="surface home-metric" key={term}>
            <span className="tile-icon tile-icon--blue"><Layers3 size={21} aria-hidden="true" /></span>
            <div><span className="stat-label">Học kỳ {term}</span><span className="stat-value">{done}<small> / {total} Unit</small></span>
              <ProgressBar value={total ? Math.round(done / total * 100) : 0} label={`Tiến độ học kỳ ${term}`} color={done === total ? 'green' : 'blue'} />
            </div>
          </div>
        })}</div>
      </section>

      <section aria-labelledby="next-title">
        <div className="section-heading"><h2 id="next-title">Học tiếp</h2></div>
        {next ? <div className="unit-grid"><SchoolUnitCard unit={next} state={state} assigned={assigned.includes(next)} /></div>
          : <EmptyState icon={BookOpen} title="Em đã hoàn thành tất cả các Unit!" description="Hãy vào Chương trình học để ôn lại." action={<Button to="/chuong-trinh" variant="secondary">Chương trình học</Button>} />}
      </section>

      <section aria-labelledby="assigned-title">
        <div className="section-heading"><h2 id="assigned-title">Giáo viên đã giao</h2></div>
        {assigned.length ? <div className="unit-grid">{assigned.map(unit => <SchoolUnitCard key={unit.id} unit={unit} state={state} assigned />)}</div>
          : <p>Chưa có Unit nào được giao.</p>}
      </section>
    </div>
  }}</WithState>
}

export function SchoolCatalog() {
  return <WithState>{state => {
    const assigned = new Set(state.assignments.map(item => item.unitId))
    return <div className="curriculum">
      <PageIntro kicker="GLOBAL SUCCESS · LỚP 6" title="Chương trình học" description={`${state.units.length} Unit chia theo hai học kỳ. Làm đúng 3/3 câu kiểm tra của một Unit để mở Unit tiếp theo trong học kỳ.`} />
      {terms.map(term => {
        const { done, total } = termCount(state, term)
        return <section className="curriculum-group" aria-labelledby={`term-${term}`} key={term}>
          <div className="section-heading"><div><span className="eyebrow">{done}/{total} UNIT HOÀN THÀNH</span><h2 id={`term-${term}`}>Học kỳ {term}</h2></div></div>
          <div className="unit-grid">{state.units.filter(unit => unit.term === term).map(unit =>
            <SchoolUnitCard key={unit.id} unit={unit} state={state} assigned={assigned.has(unit.id)} />)}</div>
        </section>
      })}
    </div>
  }}</WithState>
}

// The lesson itself comes in step 2.2; until then the page only says whether the unit is open.
export function SchoolUnit() {
  const { unitId } = useParams()
  return <WithState>{state => {
    const unit = state.units.find(item => String(item.id) === unitId)
    if (!unit) return <EmptyState page icon={BookOpen} title="Không tìm thấy Unit" description="Unit này không có trong chương trình." action={<Button to="/chuong-trinh">Chương trình học</Button>} />
    const locked = unitStatus(unit, state) === 'locked'
    return <EmptyState page icon={locked ? LockKeyhole : BookOpen} title={`Unit ${unit.id}: ${unit.title}`}
      description={locked ? 'Unit này đang khóa. Hãy làm đúng 3/3 câu ở các Unit trước trong học kỳ.' : 'Bài học và bài kiểm tra của Unit sắp có trên giao diện mới.'}
      action={<Button to="/chuong-trinh" variant="secondary">Về Chương trình học</Button>} />
  }}</WithState>
}
