import { useState } from 'react'
import { ArrowRight, BookOpen, ChevronDown, ClipboardCheck } from 'lucide-react'
import { Link } from 'react-router'
import { Button, PageIntro, ProgressBar, StatusBadge } from '../components'
import { usePage } from '../page'
import { formatPercent, lessonPath, lockReason, progressStatus, unitName, unitPath, unitStatus } from './model'
import { PageState, PartState } from './page-state'
import { comingSoon } from './unit-card'
import { useApi } from './use-api'

export function LiveProgress() {
  const progress = useApi('/api/progress')
  const units = useApi('/api/units')
  const crumbs = [{ label: 'Tiến độ học tập' }]
  usePage('Tiến độ học tập', crumbs)
  if (!progress.data || !units.data) return <PageState requests={[progress, units]} crumbs={crumbs} />
  const { program } = progress.data
  const counted = units.data.filter(unit => unit.access !== 'COMING_SOON')
  return <div className="learning-progress live-page">
    <PageIntro kicker="KHÔNG GIAN HỌC TẬP" title="Tiến độ học tập" description="Xem em đã hoàn thành những gì và còn những bài nào." />
    <section className="surface progress-overview" aria-labelledby="progress-overview-title">
      <header><span className="tile-icon tile-icon--blue"><ClipboardCheck size={23} aria-hidden="true" /></span><h2 id="progress-overview-title">Toàn chương trình</h2></header>
      <div className="progress-overview-figure"><strong>{formatPercent(program.percent).slice(0, -1)}<small>%</small></strong>
        <div><p>{program.done_activities}/{program.total_activities} hoạt động bắt buộc · {counted.filter(unit => unit.progress.status === 'DONE').length}/{counted.length} Unit và Review</p>
          <ProgressBar value={program.percent} label="Tiến độ toàn chương trình" color={program.percent === 100 ? 'green' : 'blue'} /></div></div>
      <p className="progress-overview-note">Chỉ tính hoạt động bắt buộc đã hoàn thành. Điểm cao hay thấp không làm thay đổi tiến độ.</p>
    </section>
    <section className="progress-curriculum" aria-labelledby="progress-units">
      <div className="section-heading"><h2 id="progress-units">Theo từng Unit</h2><Button to="/chuong-trinh" variant="secondary"><BookOpen size={16} aria-hidden="true" /> Chương trình học</Button></div>
      <div className="progress-volume-units">{units.data.map(unit => <UnitRow key={unit.unit_id} unit={unit} units={units.data} current={progress.data.resume?.unit_id === unit.unit_id} />)}</div>
    </section>
  </div>
}

function UnitRow({ unit, units, current }) {
  const [open, setOpen] = useState(current)
  const status = unitStatus(unit)
  const { progress } = unit
  return <article className="surface progress-unit live-progress-unit" data-current={current || undefined} aria-label={unitName(unit)}>
    <div className="live-progress-row">
      <div className="progress-unit-name"><span className="eyebrow">{unitName(unit).toUpperCase()}</span><h3 lang="en">{unit.title}</h3></div>
      <StatusBadge status={status === 'ready' ? 'open' : status} />
      {status === 'upcoming' ? <p>{comingSoon}</p> : progress.total_activities === 0 ? <p>Chưa có bài để làm</p> : <div className="activity-step-meter"><div><span>{progress.done_activities}/{progress.total_activities} hoạt động bắt buộc</span><strong>{formatPercent(progress.percent)}</strong></div>
        <ProgressBar value={progress.percent} label={`Tiến độ ${unitName(unit)}`} color={status === 'done' ? 'green' : 'blue'} /></div>}
      {status === 'locked' && <p>{lockReason(unit, units)}</p>}
      {unit.access === 'OPEN' && <Button variant="secondary" to={unitPath(unit.unit_id)}>Vào {unitName(unit)} <ArrowRight size={15} aria-hidden="true" /></Button>}
    </div>
    {unit.access === 'OPEN' && <details className="progress-lesson-detail" open={open} onToggle={event => setOpen(event.currentTarget.open)}>
      <summary><ChevronDown size={16} aria-hidden="true" /> Tiến độ từng bài học</summary>
      {open && <LessonRows unit={unit} />}
    </details>}
  </article>
}

function LessonRows({ unit }) {
  const request = useApi(`/api/units/${unit.unit_id}/lessons`)
  if (!request.data) return <PartState request={request} />
  return <ul className="progress-lessons">{request.data.map(lesson => <li className="progress-lesson" key={lesson.lesson_id}><div className="progress-lesson-row">
    <div className="progress-lesson-name"><Link to={lessonPath(unit.unit_id, lesson.lesson_id)} lang="en">{lesson.title}</Link></div>
    {lesson.progress.total_activities === 0 ? <p className="live-optional">Bài học tự chọn</p> : <><div className="activity-step-meter"><div><span>{lesson.progress.done_activities}/{lesson.progress.total_activities} bắt buộc</span><strong>{formatPercent(lesson.progress.percent)}</strong></div>
      <ProgressBar value={lesson.progress.percent} label={`Tiến độ ${lesson.title}`} color={lesson.progress.status === 'DONE' ? 'green' : 'blue'} /></div>
    <StatusBadge status={progressStatus(lesson.progress.status)} /></>}</div></li>)}</ul>
}
