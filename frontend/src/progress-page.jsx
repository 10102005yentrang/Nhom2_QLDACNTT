import { ArrowRight, BookOpen, ChevronDown, ClipboardCheck, Clock3, Layers3, MapPin } from 'lucide-react'
import { Link } from 'react-router'
import { activityPath, publishedActivities, publishedLessons, publishedUnits, totalLessons, units, volumes } from './catalog'
import { ActivityStepMeter, Button, PageIntro, ProgressBar, StatusBadge } from './components'
import { canAccess, getActivityProgress, getCurrentLearningPosition, getLearningOverview, getLessonResumeTarget, getUnitStatus, unitProgress, volumeProgress } from './learning'
import { useStudent } from './store'
import { getLessonProgressRecord } from './student-records'

export function activityStepLabel({ activity, done, total }) {
  if (activity.kind === 'quiz') return `${done}/${total} câu bắt buộc đã trả lời`
  if (activity.practice || activity.task === 'check') return `${done}/${total} mục tự đánh giá`
  return `${done}/${total} bước hoàn thành`
}

function CompletedCounts({ overview }) {
  return <dl className="progress-completed-counts">
    <div><dt>Unit đã hoàn thành</dt><dd>{overview.completedUnits}<span>/{publishedUnits.length}</span></dd></div>
    <div><dt>Bài học đã hoàn thành</dt><dd>{overview.completedLessons}<span>/{totalLessons}</span></dd></div>
    <div><dt>Hoạt động bắt buộc đã hoàn thành</dt><dd>{overview.requiredDone}<span>/{overview.requiredTotal}</span></dd></div>
  </dl>
}

function CurrentPosition({ target }) {
  const draft = target?.draft !== undefined
  return <section className="surface progress-position" aria-labelledby="progress-position-title">
    <header><span className="tile-icon tile-icon--blue"><MapPin size={21} aria-hidden="true" /></span><div>
      <span className="eyebrow">TIẾP TỤC HỌC</span><h2 id="progress-position-title">Vị trí học hiện tại</h2>
    </div></header>
    {target ? <>
      <div className="progress-position-copy">
        <p>{target.review ? <><span lang="en">{target.review.title}</span> · <span lang="en">{target.section.title}</span></>
          : <>Unit {target.unit.id} · <span lang="en">{target.lesson.title}</span></>}</p>
        <h3>{target.activity.title}</h3>
      </div>
      <div className="progress-position-steps">
        <div className="progress-position-flags">
          {draft && <span className="progress-draft-label">Có bản nháp</span>}
          {target.completed && <StatusBadge status="done" />}
        </div>
        <ActivityStepMeter progress={target} label="Tiến độ hoạt động hiện tại" completed={target.completed && !draft}>
          {target.submitted && !draft && !target.completed && 'Lượt đã nộp · '}{activityStepLabel(target)}
        </ActivityStepMeter>
        {draft && <p>Bản nháp không thay đổi số hoạt động đã hoàn thành.</p>}
      </div>
      <Button to={target.to}>Tiếp tục học <ArrowRight size={16} aria-hidden="true" /></Button>
    </> : <>
      <div className="progress-position-copy"><h3>Em đã học xong tất cả Unit đã phát hành!</h3><p>Em có thể ôn lại bài học hoặc thử một bài Review đã mở.</p></div>
      <Button to="/chuong-trinh" variant="secondary">Về chương trình học <ArrowRight size={16} aria-hidden="true" /></Button>
    </>}
  </section>
}

function ActivityList({ unit, lesson, student }) {
  return <ul className="progress-activities">{publishedActivities(lesson).map(activity => {
    const progress = getActivityProgress(student, unit, lesson, activity)
    const draft = progress.draft !== undefined
    const status = progress.completed ? 'done' : draft || progress.submitted ? 'learning' : 'ready'
    return <li key={activity.id}>
      <div>
        <Link to={activityPath(unit.id, lesson.id, activity.id)}>{activity.title}</Link>
        {!activity.required && <span className="progress-optional">Tự chọn</span>}
        {draft && <small className="progress-draft-label">Bản nháp · {activityStepLabel({ ...progress, activity })}</small>}
        {!draft && !progress.completed && progress.submitted && <small>Lượt đã nộp · {activityStepLabel({ ...progress, activity })}</small>}
      </div>
      <StatusBadge status={status} />
    </li>
  })}</ul>
}

function LessonRow({ unit, lesson, student, accessible, current }) {
  const progress = getLessonProgressRecord(student, unit, lesson, accessible)
  const { status } = progress
  const target = accessible && getLessonResumeTarget(student, unit, lesson)
  const to = target ? activityPath(unit.id, lesson.id, target.activity.id) : null
  const meter = <ActivityStepMeter progress={progress} label={`Tiến độ Unit ${unit.id}, ${lesson.title}`} completed={status === 'done'}>
    {progress.done}/{progress.total} hoạt động bắt buộc
  </ActivityStepMeter>
  return <li className="progress-lesson">
    <div className="progress-lesson-row">
      <div className="progress-lesson-name">
        {to ? <Link to={to} lang="en">{lesson.title}</Link> : <strong lang="en">{lesson.title}</strong>}
        {current && <small>Đang học tại đây</small>}
      </div>
      {meter}
      <StatusBadge status={status} />
    </div>
    {to && <details className="progress-activity-detail">
      <summary><ChevronDown size={15} aria-hidden="true" /> Hoạt động trong bài</summary>
      <ActivityList unit={unit} lesson={lesson} student={student} />
    </details>}
  </li>
}

function UnitRow({ unit, student, target }) {
  const status = getUnitStatus(unit, student)
  const accessible = canAccess(status)
  const measured = unitProgress(unit, student)
  const progress = accessible ? measured : { done: 0, total: measured.total, percent: 0 }
  const current = target?.unit?.id === unit.id
  const label = `Unit ${unit.id}`
  const lessons = publishedLessons(unit)
  return <article className="progress-unit" data-current={current || undefined} aria-label={label}>
    <div className="progress-unit-row">
      <span className="progress-unit-number">{String(unit.id).padStart(2, '0')}</span>
      <div className="progress-unit-name">
        <span className="eyebrow">{label.toUpperCase()}</span>
        <h4 lang="en">{unit.title}</h4>
      </div>
      <ActivityStepMeter progress={progress} label={`Tiến độ ${label}`} completed={status === 'done'}>
        {progress.done}/{progress.total} hoạt động bắt buộc
      </ActivityStepMeter>
      <StatusBadge status={status === 'ready' ? 'open' : status} />
      {accessible && <Button variant="secondary" to={`/chuong-trinh/${unit.id}`} aria-label={`Vào ${label}: ${unit.title}`}>Vào Unit <ArrowRight size={15} aria-hidden="true" /></Button>}
    </div>
    <details className="progress-lesson-detail" open={current || undefined}>
      <summary><ChevronDown size={16} aria-hidden="true" /> Tiến độ bài học <span>{lessons.length} bài</span></summary>
      <ul className="progress-lessons">{lessons.map(lesson => <LessonRow key={lesson.id} unit={unit} lesson={lesson} student={student}
        accessible={accessible} current={current && target.lesson.id === lesson.id} />)}</ul>
    </details>
  </article>
}

function VolumeSection({ volume, student, target }) {
  const entries = units.filter(unit => unit.volume.id === volume.id)
  const progress = volumeProgress(volume, student)
  return <section className="surface progress-volume" aria-labelledby={`progress-volume-${volume.id}`}>
    <header className="progress-volume-header">
      <span className={`tile-icon tile-icon--${volume.published ? 'blue' : 'amber'}`}>{volume.published ? <Layers3 size={23} aria-hidden="true" /> : <Clock3 size={23} aria-hidden="true" />}</span>
      <div><span className="eyebrow">UNIT {entries[0].id}–{entries.at(-1).id}</span><h3 id={`progress-volume-${volume.id}`}>Tập {volume.id}</h3></div>
      {volume.published ? <ActivityStepMeter progress={progress} label={`Tiến độ Tập ${volume.id}`} completed={progress.percent === 100}>
        {progress.done}/{progress.total} hoạt động bắt buộc
      </ActivityStepMeter> : <StatusBadge status="upcoming" />}
    </header>
    {volume.published ? <div className="progress-volume-units">{entries.map(unit => <UnitRow key={unit.id} unit={unit} student={student} target={target} />)}</div>
      : <><p className="progress-volume-note">Chưa phát hành, không tính vào tiến độ toàn chương trình.</p>
        <ul className="progress-upcoming">{entries.map(unit => <li key={unit.id}><span>Unit {unit.id} · <strong lang="en">{unit.title}</strong></span><StatusBadge status="upcoming" /></li>)}</ul></>}
  </section>
}

export default function Progress() {
  const student = useStudent()
  const overview = getLearningOverview(student)
  const target = getCurrentLearningPosition(student, overview.unlockedUnit)
  return <div className="learning-progress">
    <PageIntro kicker="KHÔNG GIAN HỌC TẬP" title="Tiến độ học tập" description="Xem em đã hoàn thành những gì, rồi tiếp tục từ bài học đang làm." />
    <div className="progress-overview-grid">
      <section className="surface progress-overview" aria-labelledby="progress-overview-title">
        <header><span className="tile-icon tile-icon--blue"><ClipboardCheck size={23} aria-hidden="true" /></span>
          <div><span className="eyebrow">NỘI DUNG ĐÃ PHÁT HÀNH</span><h2 id="progress-overview-title">Tiến độ toàn chương trình</h2></div></header>
        <div className="progress-overview-figure">
          <strong>{overview.percent}<small>%</small></strong>
          <div><p>{overview.requiredDone}/{overview.requiredTotal} hoạt động bắt buộc đã hoàn thành</p>
            <ProgressBar label="Tiến độ toàn chương trình" color={overview.percent === 100 ? 'green' : 'blue'} value={overview.percent} /></div>
        </div>
        <CompletedCounts overview={overview} />
        <p className="progress-overview-note">Chỉ tính các hoạt động bắt buộc trong Unit đã phát hành. Điểm số, bản nháp, hoạt động tự chọn và Review không làm tăng tỷ lệ này.</p>
      </section>
      <CurrentPosition target={target} />
    </div>
    <section aria-labelledby="progress-curriculum-title" className="progress-curriculum">
      <div className="section-heading"><div><h2 id="progress-curriculum-title">Tiến độ theo Tập, Unit và bài học</h2><p>Mở từng Unit để xem các bài học và hoạt động đã hoàn thành.</p></div>
        <Button to="/chuong-trinh" variant="secondary"><BookOpen size={16} aria-hidden="true" /> Chương trình học</Button></div>
      <div className="progress-volumes">{volumes.map(volume => <VolumeSection key={volume.id} volume={volume} student={student} target={target} />)}</div>
    </section>
  </div>
}
