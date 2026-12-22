import { useState } from 'react'
import { ArrowRight, Bell, Bookmark, ChartNoAxesColumnIncreasing, ClipboardList, LockKeyhole, LogOut, Search, Shield, UserRound } from 'lucide-react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { focusError, PasswordField } from './auth-pages'
import { AccessNotice, ActivityCard, Alert, Avatar, Button, ConfirmationModal, EmptyState, InputField, PageIntro, ProgressBar, SelectField, TextArrow, WordCard } from './components'
import { allWords, publishedUnits, reviews, units } from './catalog'
import { demoPassword, loginPath } from './demo-auth'
import { formatExerciseScore } from './exercise-engine'
import { canAccess, getLearningOverview, getUnitStatus } from './learning'
import { useDemoSession } from './session'
import { filterGlossary, filterSubmittedAttempts, getSubmittedAttempts } from './student-library'
import { attemptDateLabel, useStudent } from './store'

export function Vocabulary() {
  const student = useStudent()
  const { saved, toggleWord } = student
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const savedOnly = params.get('loc') === 'da-luu'
  const availableUnits = units.filter(unit => canAccess(getUnitStatus(unit, student)))
  const requested = units.find(unit => String(unit.id) === params.get('unit'))
  const selectedUnit = requested ? String(requested.id) : 'all'
  const visibleWords = allWords.filter(word => availableUnits.some(unit => unit.id === word.unit))
  const savedCount = visibleWords.filter(word => saved.includes(word.id)).length
  function setFilter(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  const visible = filterGlossary(visibleWords, { query, unit: selectedUnit, savedIds: savedOnly ? saved : undefined })
  if (requested && !availableUnits.includes(requested)) return <AccessNotice status={getUnitStatus(requested, student)} />
  return <>
    <PageIntro kicker="TRA CỨU & ÔN TẬP" title="Từ vựng" description="Tra từ trong các Unit đã mở, nghe phát âm và lưu những từ em muốn ôn lại." />
    <div className="library-controls surface">
      <div className="filter-group" aria-label="Lọc từ vựng">
        <button type="button" className={!savedOnly ? 'is-active' : ''} aria-pressed={!savedOnly} onClick={() => setFilter('loc')}>Tất cả từ</button>
        <button type="button" className={savedOnly ? 'is-active' : ''} aria-pressed={savedOnly} onClick={() => setFilter('loc', 'da-luu')}><Bookmark size={16} /> Đã lưu ({savedCount})</button>
      </div>
      <div className="field-row">
        <InputField id="word-query" label="Tìm từ vựng" icon={Search} type="search" placeholder="Ví dụ: classroom hoặc phòng học" value={query} onChange={event => setQuery(event.target.value)} />
        <SelectField id="word-unit" label="Unit" value={selectedUnit} onChange={event => setFilter('unit', event.target.value === 'all' ? undefined : event.target.value)}>
          <option value="all">Tất cả Unit đã mở</option>{availableUnits.map(unit => <option key={unit.id} value={unit.id}>Unit {unit.id} – {unit.title}</option>)}
        </SelectField>
      </div>
    </div>
    <div className="library-results-heading"><h2>{savedOnly ? 'Từ đã lưu' : 'Danh sách từ vựng'}</h2><p role="status">{visible.length} từ</p></div>
    {visible.length ? <div className="word-grid word-grid--library">{visible.map(word => <WordCard key={word.id} word={word} saved={saved.includes(word.id)} onToggle={() => toggleWord(word.id)} subtitle={`UNIT ${String(word.unit).padStart(2, '0')}`} rich recordedOnly />)}</div> :
      <EmptyState icon={savedOnly && !savedCount ? Bookmark : Search} title={savedOnly && !savedCount ? 'Em chưa lưu từ vựng nào' : 'Không tìm thấy từ phù hợp'} description={savedOnly && !savedCount ? 'Nhấn biểu tượng dấu trang bên cạnh một từ để lưu lại.' : 'Thử từ khóa khác hoặc chọn một Unit khác.'} action={<Button variant="secondary" onClick={() => { setQuery(''); setParams({}, { replace: true }) }}>Xem tất cả từ</Button>} />}
  </>
}

export function History() {
  const { attempts, reviewAttempts } = useStudent()
  const { search } = useLocation()
  const [params, setParams] = useSearchParams()
  const entries = getSubmittedAttempts(attempts, reviewAttempts)
  const publishedReviews = reviews.filter(review => review.published)
  const selectedUnit = publishedUnits.find(item => String(item.id) === params.get('unit'))
  const selectedReview = publishedReviews.find(item => `review-${item.id}` === params.get('unit'))
  const selected = selectedReview ? `review-${selectedReview.id}` : selectedUnit ? String(selectedUnit.id) : 'all'
  const lessons = new Map([
    ...(!selectedReview ? (selectedUnit ? [selectedUnit] : publishedUnits).flatMap(item => item.lessons)
      .filter(item => item.published && item.activities.some(activity => activity.published && activity.gradingMode !== 'NONE'))
      .map(item => [item.id, item.title]) : []),
    ...(!selectedUnit ? (selectedReview ? [selectedReview] : publishedReviews).flatMap(item => item.sections)
      .filter(item => item.published && item.activities.some(activity => activity.published && activity.gradingMode !== 'NONE'))
      .map(item => [`review-${item.id}`, `${item.title} (Review)`]) : []),
  ])
  const lesson = lessons.has(params.get('lesson')) ? params.get('lesson') : 'all'
  const type = ['auto', 'self'].includes(params.get('type')) ? params.get('type') : 'all'
  const filtered = selected !== 'all' || lesson !== 'all' || type !== 'all'
  const visible = filterSubmittedAttempts(entries, { unit: selected, lesson, type })

  function setFilter(key, value) {
    const next = new URLSearchParams(params)
    if (value === 'all') next.delete(key)
    else next.set(key, value)
    if (key === 'unit') next.delete('lesson')
    setParams(next, { replace: true })
  }

  return <>
    <PageIntro kicker="NHẬT KÝ HỌC TẬP" title="Lịch sử làm bài" description="Xem lại bài đã nộp, đối chiếu câu trả lời và theo dõi điểm của từng bài tập." />
    <div className="library-controls surface history-filters">
      <SelectField id="history-unit" label="Unit / Review" value={selected} onChange={event => setFilter('unit', event.target.value)}>
        <option value="all">Tất cả Unit và Review</option>
        <optgroup label="Các Unit">{publishedUnits.map(item => <option key={item.id} value={item.id}>Unit {item.id} – {item.title}</option>)}</optgroup>
        <optgroup label="Bài ôn tập">{publishedReviews.map(item => <option key={item.id} value={`review-${item.id}`}>{item.title}</option>)}</optgroup>
      </SelectField>
      <SelectField id="history-lesson" label="Bài học" value={lesson} onChange={event => setFilter('lesson', event.target.value)}>
        <option value="all">Tất cả bài học</option>{[...lessons].map(([id, title]) => <option key={id} value={id} lang="en">{title}</option>)}
      </SelectField>
      <SelectField id="history-type" label="Loại hoạt động" value={type} onChange={event => setFilter('type', event.target.value)}>
        <option value="all">Tất cả hoạt động</option><option value="auto">Chấm điểm tự động</option><option value="self">Tự đánh giá</option>
      </SelectField>
    </div>
    <div className="library-results-heading">
      <h2>Lượt đã nộp</h2><p role="status">{visible.length} lượt làm bài</p>
      {filtered && <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>Xóa bộ lọc</Button>}
    </div>
    {visible.length ? <ul className="surface history-list" role="list">
      {visible.map(({ attempt, sectionLabel, lesson: entryLesson, activity, number, type: entryType, score, completed, record }) =>
        <li key={attempt.id}>
          <Link className="student-attempt-row" to={`/lich-su/${encodeURIComponent(attempt.id)}`} state={{ historySearch: search }}>
            <span className={`tile-icon tile-icon--${entryType === 'auto' ? 'blue' : 'green'}`} aria-hidden="true"><ClipboardList size={22} /></span>
            <span className="history-title"><strong>{activity.title}</strong><span>{sectionLabel} · <span lang="en">{entryLesson.title}</span></span></span>
            <span className="student-attempt-date"><strong>Lần {number}</strong><time dateTime={attempt.date}>{attemptDateLabel(attempt.date)}</time></span>
            <span className="student-attempt-outcome">
              {entryType === 'auto' ? <>
                <span className="history-score history-score--exercise">Điểm: {formatExerciseScore(score)} / 100</span>
                <span className="student-score-record"><span>Gần nhất: <b>{formatExerciseScore(record.latestScore)}</b></span><span>Cao nhất: <b>{formatExerciseScore(record.bestScore)}</b></span></span>
              </> : <span className={`history-score${completed ? ' history-score--pass' : ''}`}>{completed ? 'Hoàn thành' : 'Chưa hoàn thành'}</span>}
            </span>
            <ArrowRight className="history-arrow" size={19} aria-hidden="true" />
          </Link>
        </li>
      )}
    </ul> : <EmptyState icon={ClipboardList} title={filtered ? 'Không có lượt làm bài phù hợp' : 'Chưa có lượt làm bài'}
      description={filtered ? 'Thử chọn Unit, bài học hoặc loại hoạt động khác.' : 'Kết quả sẽ xuất hiện ở đây sau khi em nộp bài hoặc lưu phần tự đánh giá.'}
      action={filtered ? undefined : <Button to="/chuong-trinh">Khám phá bài học <ArrowRight size={17} /></Button>} />}
  </>
}

const emptyPasswords = { current: '', password: '', confirmation: '' }
const passwordFields = [
  ['current', 'Mật khẩu hiện tại'],
  ['password', 'Mật khẩu mới'],
  ['confirmation', 'Xác nhận mật khẩu mới'],
]

function ChangePassword() {
  const { session, changePassword, logout } = useDemoSession()
  const navigate = useNavigate()
  const [values, setValues] = useState(emptyPasswords)
  const [errors, setErrors] = useState({})
  const [changed, setChanged] = useState(false)

  function update(event) {
    const { name, value } = event.target
    setValues(previous => ({ ...previous, [name]: value }))
    setErrors(previous => ({ ...previous, [name]: '', ...(name === 'password' && { confirmation: '' }) }))
    setChanged(false)
  }

  async function submit(event) {
    event.preventDefault()
    const next = await changePassword(values)
    setErrors(next)
    if (Object.keys(next).length) return focusError('account-password', next)
    if (session.server) {
      // The server ends every session after a password change.
      navigate(loginPath, { replace: true, state: { passwordChanged: true } })
      return logout()
    }
    setValues(emptyPasswords)
    setChanged(true)
  }

  return <ActivityCard icon={LockKeyhole} title={session.server ? 'Đổi mật khẩu' : 'Đổi mật khẩu thử nghiệm'}>
    <p id="demo-password-note" className="card-copy">{session.server
      ? 'Mật khẩu mới cần 12–128 ký tự. Sau khi đổi, em đăng nhập lại bằng mật khẩu mới.'
      : <>Tài khoản mẫu: mật khẩu chỉ đổi trong tab này. Sau khi tải lại trang, mật khẩu trở về <code>{demoPassword}</code>.</>}</p>
    <form className="account-password-form" noValidate onSubmit={submit}>
      {passwordFields.map(([name, label]) => <PasswordField key={name} id={`account-password-${name}`} name={name} label={label}
        autoComplete="off" maxLength={128} value={values[name]} onChange={update} error={errors[name]}
        placeholder={name === 'password' ? (session.server ? 'Ít nhất 12 ký tự' : 'Ít nhất 6 ký tự') : undefined} aria-describedby={name === 'current' ? 'demo-password-note' : undefined} />)}
      {changed && <Alert>Đã đổi mật khẩu thử nghiệm. Em có thể dùng mật khẩu mới để đăng nhập lại trong tab này.</Alert>}
      <Button type="submit">Đổi mật khẩu</Button>
    </form>
  </ActivityCard>
}

export function Account() {
  const student = useStudent()
  const { profile, updateProfile, clearProgress, saved } = student
  const { session, logout } = useDemoSession()
  const navigate = useNavigate()
  const [draft, setDraft] = useState(profile)
  const [message, setMessage] = useState('')
  const [confirm, setConfirm] = useState(false)
  const overview = getLearningOverview(student)
  function update(field, value) {
    setDraft(current => ({ ...current, [field]: value }))
    setMessage('')
  }
  function save(event) {
    event.preventDefault()
    const name = draft.name.trim()
    if (!name) return setMessage('empty')
    updateProfile({ ...draft, name })
    setDraft({ ...draft, name })
    setMessage('saved')
  }
  return <>
    <PageIntro kicker="GÓC CÁ NHÂN" title="Tài khoản" description="Xem hồ sơ, tiến độ và cài đặt học tập của em." />
    <div className="student-account-overview">
      <ActivityCard icon={UserRound} title="Hồ sơ học sinh">
        <div className="student-profile">
          <Avatar large />
          <dl>
            <div><dt>Họ và tên</dt><dd className="student-full-name">{profile.name}</dd></div>
            <div><dt>Tên đăng nhập</dt><dd>{session.username}</dd></div>
          </dl>
        </div>
        <Button variant="secondary" onClick={() => { logout(); navigate(loginPath, { replace: true }) }}><LogOut size={17} aria-hidden="true" /> Đăng xuất</Button>
      </ActivityCard>
      <ActivityCard icon={ChartNoAxesColumnIncreasing} title="Tổng quan học tập" tone="green">
        <div className="account-progress-label"><span>Tiến độ chương trình</span><strong>{overview.percent}%</strong></div>
        <ProgressBar value={overview.percent} label="Tiến độ chương trình" />
        <dl className="account-learning-stats">
          <div><dt>Unit hoàn thành</dt><dd>{overview.completedUnits}</dd></div>
          <div><dt>Bài học hoàn thành</dt><dd>{overview.completedLessons}</dd></div>
          <div><dt>Từ đã lưu</dt><dd>{saved.length}</dd></div>
        </dl>
        <TextArrow to="/tien-do">Xem tiến độ chi tiết</TextArrow>
      </ActivityCard>
    </div>
    <div className="student-account-settings">
      <form onSubmit={save}>
        <ActivityCard icon={Bell} title="Cài đặt học tập">
          <div className="account-fields">
            <InputField id="student-name" label="Họ và tên hiển thị" value={draft.name} maxLength={36} required onChange={event => update('name', event.target.value)} />
            <SelectField id="student-goal" label="Mục tiêu học mỗi ngày" value={draft.goal} onChange={event => update('goal', Number(event.target.value))}>
              {[5, 10, 15, 20, 30].map(goal => <option value={goal} key={goal}>{goal} phút</option>)}
            </SelectField>
          </div>
          <label className="reminder-label"><Bell size={18} /><span>Hiện lời nhắc học tập<small>Xem mục tiêu của em trong mục thông báo.</small></span><input type="checkbox" checked={draft.reminders} onChange={event => update('reminders', event.target.checked)} /></label>
          {message === 'empty' && <Alert type="error">Hãy nhập tên hiển thị của em.</Alert>}
          {message === 'saved' && <Alert>Đã lưu thay đổi hồ sơ.</Alert>}
          <Button type="submit">Lưu thay đổi</Button>
        </ActivityCard>
      </form>
      <ChangePassword />
      <div className="account-device-data">
        <ActivityCard icon={Shield} title="Dữ liệu trên thiết bị" tone="green">
          <p className="card-copy">Tiến độ, lịch sử làm bài và từ vựng đã lưu chỉ được giữ trên trình duyệt này.</p>
          {message === 'cleared' && <Alert>Đã xóa dữ liệu học tập.</Alert>}
          <Button variant="secondary" className="reset-button" onClick={() => setConfirm(true)}>Xóa dữ liệu học tập</Button>
        </ActivityCard>
      </div>
    </div>
    {confirm && <ConfirmationModal title="Xóa dữ liệu học tập?" description="Tiến độ, lịch sử làm bài và từ vựng đã lưu sẽ bị xóa trên thiết bị này. Hồ sơ của em vẫn được giữ lại." onCancel={() => setConfirm(false)} onConfirm={() => { clearProgress(); setConfirm(false); setMessage('cleared') }} />}
  </>
}
