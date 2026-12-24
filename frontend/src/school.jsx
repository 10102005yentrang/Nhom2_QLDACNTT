import { useEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, ClipboardList, Layers3, LockKeyhole, Sparkles } from 'lucide-react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { Alert, Button, EmptyState, LoadingState, PageIntro, ProgressBar, StatusBadge } from './components'
import { api } from './legacy-api'
import { Table, timeLabel, unitName } from './role-pages'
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

// POST that grades on the server. Returns the reply, or null after showing the server's message;
// a 401 means the session ended, so the student goes back to sign-in.
function useGrade() {
  const { logout } = useDemoSession()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function post(path, body) {
    setBusy(true)
    setError('')
    try { return await api(path, body) }
    catch (failure) {
      if (failure.status === 401) {
        logout()
        navigate(loginPath, { replace: true, state: { signInRequired: true } })
      } else setError(failure.message)
      return null
    } finally { setBusy(false) }
  }
  return { busy, error, post, clearError: () => setError('') }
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

function TermMetrics({ state }) {
  return <div className="home-metric-grid">{terms.map(term => {
    const { done, total } = termCount(state, term)
    return <div className="surface home-metric" key={term}>
      <span className="tile-icon tile-icon--blue"><Layers3 size={21} aria-hidden="true" /></span>
      <div><span className="stat-label">Học kỳ {term}</span><span className="stat-value">{done}<small> / {total} Unit</small></span>
        <ProgressBar value={total ? Math.round(done / total * 100) : 0} label={`Tiến độ học kỳ ${term}`} color={done === total ? 'green' : 'blue'} />
      </div>
    </div>
  })}</div>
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
        <TermMetrics state={state} />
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

const skillTitles = { vocab: 'Từ vựng', grammar: 'Ngữ pháp', reading: 'Đọc hiểu' }

// Answers go to POST /api/submit; only the server knows the keys and decides pass (ADR-003, ADR-005).
// Result copy depends on whether passing changes anything: a review attempt or the last unit of a term opens nothing.
function resultMessage(result, unit, state) {
  if (unitStatus(unit, state) === 'done') return result.passed ? 'Em vẫn đạt Unit này.' : 'Unit này vẫn được tính là hoàn thành. Em có thể làm lại để ôn tập.'
  const hasNext = state.units.some(other => other.term === unit.term && other.id > unit.id)
  if (result.passed) return hasNext ? 'Unit tiếp theo trong học kỳ đã mở.' : 'Em đã hoàn thành Unit cuối của học kỳ.'
  return hasNext ? 'Cần đúng tất cả các câu để mở Unit tiếp theo. Em đọc lại bài rồi làm lại nhé.' : 'Cần đúng tất cả các câu để hoàn thành Unit. Em đọc lại bài rồi làm lại nhé.'
}

function UnitQuiz({ unit, state }) {
  const { busy, error, post } = useGrade()
  const resultBox = useRef(null)
  const firstOption = useRef(null)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const complete = unit.questions.every(question => Number.isInteger(answers[question.id]))

  async function submit(event) {
    event.preventDefault()
    const graded = await post('/api/submit', { unitId: unit.id, answers })
    if (!graded) return
    setResult(graded)
    requestAnimationFrame(() => resultBox.current?.focus()) // the focused submit button is gone now
  }

  function retry() {
    setAnswers({})
    setResult(null)
    requestAnimationFrame(() => firstOption.current?.focus())
  }

  return <form className="surface school-quiz" onSubmit={submit} aria-labelledby="quiz-title">
    <h2 id="quiz-title">Kiểm tra {unit.questions.length} câu</h2>
    {unit.questions.map((question, index) => {
      const feedback = result?.feedback.find(item => item.id === question.id)
      return <fieldset className="school-question" key={question.id}>
        <legend><span className="eyebrow">CÂU {index + 1} · {skillTitles[question.id] ?? question.id}</span><span lang="en">{question.prompt}</span></legend>
        <div className="answer-list">{question.options.map((option, choice) => {
          const selected = answers[question.id] === choice
          const outcome = feedback && selected ? (feedback.correct ? 'correct' : 'incorrect') : ''
          return <button key={option} ref={index === 0 && choice === 0 ? firstOption : undefined} type="button" lang="en" disabled={Boolean(result)} aria-pressed={selected}
            className={`answer-option${selected ? ' is-selected' : ''}${outcome ? ` answer-option--${outcome}` : ''}`}
            onClick={() => setAnswers(current => ({ ...current, [question.id]: choice }))}>
            <span className="answer-letter" aria-hidden="true">{'ABCD'[choice]}</span><span>{option}</span>
          </button>
        })}</div>
        {feedback && <p className="school-feedback">{feedback.correct ? 'Đúng.' : 'Chưa đúng.'} {feedback.explanation}</p>}
      </fieldset>
    })}
    {error && <Alert type="error">{error}</Alert>}
    {result && <div ref={resultBox} tabIndex={-1}><Alert type={result.passed ? 'success' : 'error'}>
      Em đúng {result.correct}/{result.total} câu. {resultMessage(result, unit, state)}
    </Alert></div>}
    <div className="catalog-card-actions">
      {result ? <>
        {!result.passed && <Button onClick={retry}>Làm lại</Button>}
        <Button to="/chuong-trinh" variant={result.passed ? 'primary' : 'secondary'}>Về Chương trình học</Button>
      </> : <Button type="submit" disabled={!complete || busy}>{busy ? 'Đang nộp…' : 'Nộp bài'}</Button>}
    </div>
  </form>
}

// One optional practice question (POST /api/practice). It does not change unit progress.
function PracticeItem({ item, number }) {
  const { busy, error, post } = useGrade()
  const [choice, setChoice] = useState(null)
  const [result, setResult] = useState(null)
  async function pick(index) {
    setChoice(index)
    setResult(null) // the old verdict belongs to the previous choice
    setResult(await post('/api/practice', { id: item.id, choice: index }))
  }
  return <fieldset className="school-question">
    <legend><span className="eyebrow">CÂU {number}</span><span lang="en">{item.prompt}</span></legend>
    <div className="answer-list">{item.options.map((option, index) => {
      const outcome = result && choice === index ? (result.correct ? 'correct' : 'incorrect') : ''
      return <button key={option} type="button" lang="en" disabled={busy} aria-pressed={choice === index}
        className={`answer-option${choice === index ? ' is-selected' : ''}${outcome ? ` answer-option--${outcome}` : ''}`} onClick={() => pick(index)}>
        <span className="answer-letter" aria-hidden="true">{'ABCD'[index]}</span><span>{option}</span>
      </button>
    })}</div>
    <div aria-live="polite">{result && <p className="school-feedback">{result.correct ? 'Đúng.' : 'Chưa đúng, em chọn lại nhé.'} {result.explanation}</p>}</div>
    {error && <Alert type="error">{error}</Alert>}
  </fieldset>
}

// One Unit 1 exercise (POST /api/exercise). The prompt says how to type the answer, e.g. "1|3".
function ExerciseItem({ item, number }) {
  const { busy, error, post, clearError } = useGrade()
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState(null)
  const inputId = `exercise-${item.id}`
  async function submit(event) {
    event.preventDefault()
    setResult(await post('/api/exercise', { id: item.id, answer }))
  }
  return <form className="school-question" onSubmit={submit}>
    <p className="eyebrow">BÀI {number}</p>
    <label htmlFor={inputId}>{item.prompt}</label>
    {item.options.length > 0 && <ol className="school-options" id={`${inputId}-options`}>{item.options.map(option => <li key={option} lang="en">{option}</li>)}</ol>}
    <div className="role-form">
      <span className="input-wrap school-answer"><input id={inputId} value={answer} maxLength={100} autoComplete="off" disabled={busy}
        aria-invalid={Boolean(error)} aria-describedby={[item.options.length ? `${inputId}-options` : '', error ? `${inputId}-error` : ''].filter(Boolean).join(' ') || undefined}
        onChange={event => { setAnswer(event.target.value); setResult(null); clearError() }} /></span>
      <Button type="submit" variant="secondary" disabled={!answer.trim() || busy}>Kiểm tra</Button>
    </div>
    <div aria-live="polite">{result && <p className="school-feedback">{result.correct ? 'Đúng.' : 'Chưa đúng.'} {result.explanation}</p>}</div>
    {error && <div id={`${inputId}-error`}><Alert type="error">{error}</Alert></div>}
  </form>
}

function UnitPractice({ unit, state }) {
  const practice = (state.practice ?? []).filter(item => item.unitId === unit.id)
  const exercises = (state.exercises ?? []).filter(item => item.unitId === unit.id)
  if (!practice.length && !exercises.length) return null
  return <>
    {practice.length > 0 && <section className="surface school-part" aria-labelledby="practice-title">
      <h2 id="practice-title">Luyện tập thêm</h2>
      <p>Không tính vào điểm kiểm tra và không ảnh hưởng việc mở Unit.</p>
      {practice.map((item, index) => <PracticeItem key={item.id} item={item} number={index + 1} />)}
    </section>}
    {exercises.length > 0 && <section className="surface school-part" aria-labelledby="exercise-title">
      <h2 id="exercise-title">Bài tập</h2>
      <p>Nhập đáp án theo hướng dẫn của từng bài. Máy chủ chấm và giải thích.</p>
      {exercises.map((item, index) => <ExerciseItem key={item.id} item={item} number={index + 1} />)}
    </section>}
  </>
}

export function SchoolUnit() {
  const { unitId } = useParams()
  return <WithState>{state => {
    const unit = state.units.find(item => String(item.id) === unitId)
    if (!unit) return <EmptyState page icon={BookOpen} title="Không tìm thấy Unit" description="Unit này không có trong chương trình." action={<Button to="/chuong-trinh">Chương trình học</Button>} />
    const status = unitStatus(unit, state)
    if (status === 'locked') return <EmptyState page icon={LockKeyhole} title={`Unit ${unit.id}: ${unit.title}`}
      description="Unit này đang khóa. Hãy làm đúng 3/3 câu ở các Unit trước trong học kỳ."
      action={<Button to="/chuong-trinh" variant="secondary">Về Chương trình học</Button>} />
    return <div className="school-unit">
      <PageIntro kicker={`HỌC KỲ ${unit.term} · UNIT ${String(unit.id).padStart(2, '0')}`} title={<span lang="en">{unit.title}</span>}
        description={status === 'done' ? 'Em đã hoàn thành Unit này. Có thể làm lại để ôn tập.' : 'Đọc ba phần bên dưới, rồi làm bài kiểm tra.'}
        action={<StatusBadge status={status} />} />
      <section className="surface school-part" aria-labelledby="vocab-title"><h2 id="vocab-title">Từ vựng</h2>
        <ul>{unit.vocabulary.split('•').map(item => <li key={item}>{item.trim()}</li>)}</ul></section>
      <section className="surface school-part" aria-labelledby="grammar-title"><h2 id="grammar-title">Ngữ pháp</h2><p>{unit.grammar}</p></section>
      <section className="surface school-part" aria-labelledby="reading-title"><h2 id="reading-title">Bài đọc</h2><p lang="en">{unit.reading}</p></section>
      <UnitQuiz key={unit.id} unit={unit} state={state} />
      <UnitPractice key={`practice-${unit.id}`} unit={unit} state={state} />
    </div>
  }}</WithState>
}

const statusLabels = { done: 'Hoàn thành', open: 'Đã mở', locked: 'Đã khóa' }

// The server sends the 50 latest attempts (newest first); unit status comes from `completed`, which covers all of them.
export function SchoolProgress() {
  return <WithState>{state => {
    const rows = state.units.map(unit => {
      const attempts = state.history.filter(entry => entry.unitId === unit.id)
      const status = unitStatus(unit, state)
      const total = unit.questions.length
      // A completed unit had a full-score attempt, even when it is older than the 50 entries sent.
      const best = status === 'done' ? total : attempts.reduce((top, entry) => Math.max(top, entry.correct), -1)
      return [`Unit ${unit.id} · ${unit.title}`, statusLabels[status], attempts.length, best < 0 ? 'Chưa làm' : `${best}/${total}`]
    })
    return <div className="school-unit">
      <PageIntro kicker="TIẾN ĐỘ HỌC TẬP" title="Tiến độ học tập" description={`Em đã hoàn thành ${state.completed.length}/${state.units.length} Unit.`} />
      <TermMetrics state={state} />
      <Table caption="Theo từng Unit" head={['Unit', 'Trạng thái', 'Số lượt làm', 'Điểm cao nhất']} rows={rows} empty="Chưa có Unit nào." />
      <p className="sample-notice">Số lượt làm tính trên 50 lượt nộp bài gần nhất. Unit đã hoàn thành luôn có điểm cao nhất là điểm tối đa.</p>
    </div>
  }}</WithState>
}

export function SchoolHistory() {
  return <WithState>{state => <div className="school-unit">
    <PageIntro kicker="LỊCH SỬ LÀM BÀI" title="Lịch sử làm bài" description="Tối đa 50 lượt gần nhất của mỗi loại, mới nhất ở trên." />
    <Table caption="Các lượt nộp bài" head={['Thời gian', 'Unit', 'Kết quả', 'Đánh giá']}
      rows={state.history.map(entry => [timeLabel(entry.at), unitName(state.units, entry.unitId), `${entry.correct}/${entry.total}`, entry.passed ? 'Đạt' : 'Chưa đạt'])}
      empty="Em chưa nộp bài kiểm tra nào. Hãy vào Chương trình học để bắt đầu." />
    <Table caption="Luyện tập và bài tập" head={['Thời gian', 'Unit', 'Loại', 'Kết quả']}
      rows={(state.practiceHistory ?? []).map(entry => [timeLabel(entry.at), unitName(state.units, entry.unitId), entry.kind === 'exercise' ? 'Bài tập' : 'Luyện tập thêm', entry.correct ? 'Đúng' : 'Chưa đúng'])}
      empty="Em chưa làm câu luyện tập nào." />
  </div>}</WithState>
}
