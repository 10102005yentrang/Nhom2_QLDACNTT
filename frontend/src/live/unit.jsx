import { useState } from 'react'
import { ArrowRight, BookOpen, CircleCheck, ListChecks, Target } from 'lucide-react'
import { useParams } from 'react-router'
import { api } from '../api'
import { ActivityCard, Alert, Button, EmptyState, ProgressBar, StatusBadge, TextArrow, UnitCover } from '../components'
import { usePage } from '../page'
import { coverOf, formatPercent, lessonPath, lockReason, progressStatus, unitName, unitPath, unitStatus } from './model'
import { PageState, PartState } from './page-state'
import { useApi } from './use-api'

export function LiveUnit() {
  const { unitId } = useParams()
  const units = useApi('/api/units')
  const lessons = useApi(`/api/units/${encodeURIComponent(unitId)}/lessons`)
  const unit = units.data?.find(item => String(item.unit_id) === unitId)
  const crumbs = [{ label: 'Chương trình học', to: '/chuong-trinh' }, ...(unit ? [{ label: unitName(unit) }] : [])]
  usePage(unit ? `${unitName(unit)}: ${unit.title}` : '', crumbs)
  if (!units.data || !lessons.data) return <PageState requests={[units, lessons]} crumbs={crumbs} lockMessage={unit && lockReason(unit, units.data)} />
  return <UnitDetail key={unit.unit_id} unit={unit} units={units.data} lessons={lessons.data} />
}

function UnitDetail({ unit, units, lessons }) {
  const status = unitStatus(unit)
  const { progress } = unit
  const target = lessons.find(item => item.progress.status === 'IN_PROGRESS') ?? lessons.find(item => item.progress.status !== 'DONE') ?? lessons[0]
  return <div className="unit-detail live-page">
    <section className={`unit-detail-hero unit-banner--${coverOf(unit).color}`} aria-labelledby="unit-detail-title">
      <div className="unit-detail-intro">
        <span className="unit-number">TẬP {unit.volume} · {unitName(unit).toUpperCase()}</span>
        <h1 id="unit-detail-title" lang="en">{unit.title}</h1>
        <StatusBadge status={status} />
      </div>
      <UnitCover unit={coverOf(unit)} />
    </section>
    {status === 'done' && <UnitDone unit={unit} units={units} />}
    <ActivityCard icon={ListChecks} title={`Tiến độ ${unitName(unit)}`}>
      <div className="detail-progress-copy"><span>{progress.done_activities}/{progress.total_activities} hoạt động bắt buộc</span><strong>{formatPercent(progress.percent)}</strong></div>
      <ProgressBar label={`Tiến độ ${unitName(unit)}`} value={progress.percent} color={status === 'done' ? 'green' : 'blue'} />
      {target && <Button className="unit-detail-continue" to={lessonPath(unit.unit_id, target.lesson_id)}>
        {status === 'done' ? 'Ôn lại' : status === 'learning' ? 'Học tiếp' : 'Bắt đầu học'} <ArrowRight size={17} aria-hidden="true" /></Button>}
    </ActivityCard>
    <section aria-labelledby="unit-lessons" className="live-section">
      <div className="section-heading"><div><h2 id="unit-lessons">Bài học trong {unitName(unit)}</h2><p>Em học bài nào trước cũng được.</p></div></div>
      {lessons.length ? <div className="unit-detail-lessons">{lessons.map((lesson, index) => <LessonCard key={lesson.lesson_id} unit={unit} lesson={lesson} number={index + 1} />)}</div>
        : <EmptyState icon={BookOpen} title="Chưa có bài học" description="Bài học của phần này sẽ được thêm sau." />}
      <div className="unit-words-link"><TextArrow to={`/tu-vung?unit=${unit.unit_id}`}>Từ vựng của {unitName(unit)}</TextArrow></div>
    </section>
    <CanDo unit={unit} lessons={lessons} />
  </div>
}

function UnitDone({ unit, units }) {
  const next = units.find(item => item.sort_order > unit.sort_order && item.access === 'OPEN' && item.progress.status !== 'DONE')
  return <section className="unit-milestone" aria-labelledby="unit-done">
    <header className="unit-milestone-header"><span className="tile-icon" aria-hidden="true"><CircleCheck size={29} /></span>
      <div><h2 id="unit-done">Em đã hoàn thành {unitName(unit)}!</h2><p>Em có thể ôn lại bất cứ lúc nào.</p></div></header>
    <div className="unit-milestone-next">{next
      ? <Button to={unitPath(next.unit_id)}>Sang {unitName(next)} <ArrowRight size={16} aria-hidden="true" /></Button>
      : <Button to="/chuong-trinh" variant="secondary">Về chương trình học</Button>}</div>
  </section>
}

function LessonCard({ unit, lesson, number }) {
  const { progress } = lesson
  const status = progressStatus(progress.status)
  const action = { done: 'Ôn lại', learning: 'Học tiếp' }[status] ?? 'Bắt đầu'
  const optional = progress.total_activities === 0 // cả bài học là phần tự chọn, không tính tiến độ
  return <article className="surface lesson-detail-card">
    <div className="lesson-detail-card-header">
      <span className={`tile-icon tile-icon--${status === 'done' ? 'green' : 'blue'}`} aria-hidden="true">{String(number).padStart(2, '0')}</span>
      <div><h3 lang="en">{lesson.title}</h3>{lesson.page_from && <p>Trang {lesson.page_from}{lesson.page_to && lesson.page_to !== lesson.page_from && `–${lesson.page_to}`} trong sách</p>}</div>
      {!optional && <StatusBadge status={status} />}
    </div>
    {optional ? <p className="live-optional">Bài học tự chọn</p> : <div className="lesson-detail-card-progress">
      <div><span>{progress.done_activities}/{progress.total_activities} bắt buộc</span><strong>{formatPercent(progress.percent)}</strong></div>
      <ProgressBar value={progress.percent} color={status === 'done' ? 'green' : 'blue'} label={`Tiến độ ${lesson.title}`} />
    </div>}
    <Button to={lessonPath(unit.unit_id, lesson.lesson_id)} variant={status === 'learning' ? 'primary' : 'secondary'} aria-label={`${action}: ${lesson.title}`}>{action} <ArrowRight size={15} aria-hidden="true" /></Button>
  </article>
}

function CanDo({ unit, lessons }) {
  const request = useApi(`/api/units/${unit.unit_id}/can-do`)
  const [busy, setBusy] = useState(null)
  const [failure, setFailure] = useState('')
  const items = request.data
  if (items && !items.length) return null

  async function toggle(item) {
    setBusy(item.can_do_id)
    setFailure('')
    try {
      const saved = await api.put(`/api/can-do/${item.can_do_id}`, { checked: !item.checked })
      request.setData(old => old.map(other => other.can_do_id === saved.can_do_id ? saved : other))
    } catch (error) { setFailure(error.message) }
    setBusy(null)
  }

  const missing = items?.filter(item => !item.checked).length
  const learned = lessons.filter(lesson => lesson.progress.done_activities > 0)
  return <ActivityCard icon={Target} title="Now I can – Em đã làm được" tone="green">
    {!items ? <PartState request={request} /> : <>
      <p className="exercise-hint">Đánh dấu những điều em tự thấy đã làm được. Phần này không tính vào tiến độ.</p>
      <div className="project-checklist" aria-busy={busy !== null}>{items.map(item => <label key={item.can_do_id}>
        <input type="checkbox" checked={item.checked} disabled={busy !== null} onChange={() => toggle(item)} /> <span lang="en">{item.statement}</span></label>)}</div>
      {failure && <Alert type="error">Chưa lưu được. {failure}</Alert>}
      {missing === 0 ? <Alert>Tuyệt vời, em đã làm được tất cả!</Alert>
        : learned.length > 0 && <div className="live-review-hint"><p>Còn {missing} mục em chưa chắc. Em thử ôn lại nhé:</p>
          <ul>{learned.slice(0, 4).map(lesson => <li key={lesson.lesson_id}><TextArrow to={lessonPath(unit.unit_id, lesson.lesson_id)}><span lang="en">{lesson.title}</span></TextArrow></li>)}
            <li><TextArrow to={`/tu-vung?unit=${unit.unit_id}`}>Từ vựng</TextArrow></li></ul></div>}
    </>}
  </ActivityCard>
}
