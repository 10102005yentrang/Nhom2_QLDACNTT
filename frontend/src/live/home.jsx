import { ArrowRight, Bookmark, ClipboardList, Play, Sparkles, Target } from 'lucide-react'
import { Button, EmptyState, ProgressBar, TextArrow } from '../components'
import { usePage } from '../page'
import { useDemoSession } from '../session'
import { AttemptList } from './history'
import { activityPath, formatPercent, nextInLesson, unitName, unitPath, unitStatus } from './model'
import { PageState, PartState } from './page-state'
import { UnitCard } from './unit-card'
import { useApi } from './use-api'
import { api } from '../api'

export function LiveHome() {
  const { session } = useDemoSession()
  const progress = useApi('/api/progress')
  const units = useApi('/api/units')
  const recent = useApi('/api/attempts?page_size=3', api.getPage)
  const crumbs = [{ label: 'Trang chủ' }]
  usePage('Trang chủ', crumbs)
  if (!progress.data || !units.data) return <PageState requests={[progress, units]} crumbs={crumbs} />

  const { program, resume } = progress.data
  const learning = units.data.filter(unit => unit.unit_type === 'UNIT')
  // Ba Unit quanh chỗ đang học: chưa xong đầu tiên, Unit trước và Unit sau.
  const current = learning.findIndex(unit => unit.access === 'OPEN' && unit.progress.status !== 'DONE')
  const start = Math.max(0, Math.min(learning.length - 3, (current < 0 ? learning.length : current) - 1))
  return <div className="student-home live-page">
    <section className="hero home-hero" aria-labelledby="home-title">
      <div className="hero-orbit" aria-hidden="true" />
      <img className="hero-image" src="/study-hero.webp" alt="" fetchPriority="high" />
      <div className="hero-copy">
        <span className="hero-label"><Sparkles size={14} strokeWidth={2.1} aria-hidden="true" /> TIẾNG ANH 6 · GLOBAL SUCCESS</span>
        <h1 id="home-title">Chào {session.name}!</h1>
        <p>{resume ? 'Mỗi ngày một chút, em sẽ tự tin hơn khi dùng tiếng Anh!' : 'Sẵn sàng chưa? Cùng bắt đầu bài học đầu tiên nhé!'}</p>
      </div>
    </section>
    <div className="home-focus-grid">
      <ContinueCard resume={resume} units={units.data} />
      <section className="surface home-focus-card" aria-labelledby="program-title">
        <header className="home-card-heading"><span className="tile-icon tile-icon--green"><Target size={21} aria-hidden="true" /></span><h2 id="program-title">Tiến độ chung</h2></header>
        <div className="home-resume-lesson"><h3>{formatPercent(program.percent)}</h3><p>{program.done_activities}/{program.total_activities} hoạt động bắt buộc đã hoàn thành</p></div>
        <div className="home-focus-footer"><div className="home-focus-progress"><ProgressBar value={program.percent} label="Tiến độ chung" /></div>
          <Button to="/tien-do" variant="secondary">Xem tiến độ <ArrowRight size={17} aria-hidden="true" /></Button></div>
      </section>
    </div>
    <section aria-labelledby="home-units" className="live-section">
      <div className="section-heading"><h2 id="home-units">Các Unit của em</h2><TextArrow to="/chuong-trinh">Xem tất cả</TextArrow></div>
      <div className="unit-grid live-unit-grid">{learning.slice(start, start + 3).map(unit => <UnitCard key={unit.unit_id} unit={unit} units={units.data} />)}</div>
    </section>
    <section aria-labelledby="home-recent" className="live-section">
      <div className="section-heading"><h2 id="home-recent">Kết quả gần đây</h2><TextArrow to="/lich-su">Xem lịch sử</TextArrow></div>
      {!recent.data ? <PartState request={recent} /> : recent.data.data.length ? <AttemptList attempts={recent.data.data} />
        : <EmptyState icon={ClipboardList} title="Chưa có kết quả" description="Kết quả sẽ hiện ở đây sau khi em nộp bài tập đầu tiên." />}
    </section>
  </div>
}

function ContinueCard({ resume, units }) {
  const lesson = useApi(resume ? `/api/lessons/${resume.lesson_id}` : null)
  const heading = <header className="home-card-heading"><span className="tile-icon tile-icon--blue"><Play size={21} aria-hidden="true" /></span>
    <h2 id="continue-title">{resume ? 'Tiếp tục học' : 'Bắt đầu học'}</h2>
    {resume?.has_draft && <span className="home-draft"><Bookmark size={13} aria-hidden="true" /> Có bài đang làm dở</span>}</header>

  function body() {
    if (resume && !lesson.data) return <PartState request={lesson} />
    const target = resume ? targetOf(resume, lesson.data) : null
    const unit = units.find(item => item.unit_id === resume?.unit_id)
      ?? units.find(item => unitStatus(item) === 'learning') ?? units.find(item => unitStatus(item) === 'ready')
    if (target && unit) return <>
      <div className="home-resume-lesson"><p>{unitName(unit)} · <span lang="en">{unit.title}</span></p><h3 lang="en">{lesson.data.title}</h3><p lang="en">{target.instruction}</p></div>
      <Button to={activityPath(unit.unit_id, lesson.data.lesson_id, target.activity_id)}>Tiếp tục học <ArrowRight size={17} aria-hidden="true" /></Button></>
    // Bài học gần nhất đã xong: chỉ sang Unit còn dở, có thể là Unit vừa mở.
    const next = unit && unitStatus(unit) !== 'done' ? unit : units.find(item => ['learning', 'ready'].includes(unitStatus(item)))
    if (next) return <>
      <div className="home-resume-lesson"><p>{unitName(next)}</p><h3 lang="en">{next.title}</h3></div>
      <Button to={unitPath(next.unit_id)}>{next.progress.status === 'NOT_STARTED' ? 'Vào học' : 'Học tiếp'} {unitName(next)} <ArrowRight size={17} aria-hidden="true" /></Button></>
    return <><div className="home-resume-lesson"><h3>Em đã học xong các Unit hiện có!</h3><p>Quay lại ôn những chủ đề em thích nhé.</p></div>
      <Button to="/chuong-trinh" variant="secondary">Ôn tập <ArrowRight size={17} aria-hidden="true" /></Button></>
  }
  return <section className="surface home-focus-card home-resume" aria-labelledby="continue-title">{heading}{body()}</section>
}

// Hoạt động gần nhất, nếu còn dở; đã xong thì hoạt động nên làm tiếp trong cùng bài học.
function targetOf(resume, { activities }) {
  const last = activities.find(item => item.activity_id === resume.activity_id)
  if (last && (resume.has_draft || last.status !== 'DONE')) return last
  return nextInLesson(activities)
}
