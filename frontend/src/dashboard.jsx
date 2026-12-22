import { useState } from 'react'
import { ArrowRight, Bookmark, BookOpen, ChartNoAxesColumnIncreasing, ChevronRight, CircleCheck, ClipboardList, Layers3, MapPin, Play, Sparkles, Target, Volume2 } from 'lucide-react'
import { Link } from 'react-router'
import { Button, EmptyState, ProgressBar, StatusBadge, TextArrow, UnitCard, UnitCover } from './components'
import { publishedUnits, totalLessons, units } from './catalog'
import { formatExerciseScore } from './exercise-engine'
import { getCurrentLearningPosition, getLearningOverview, unitProgress } from './learning'
import { activityStepLabel } from './progress-page'
import { getSubmittedAttempts } from './student-library'
import { attemptDateLabel, useStudent } from './store'

function ContinueCard({ target, started, to }) {
  return <section className="surface home-focus-card home-resume" aria-labelledby="continue-title">
    <header className="home-card-heading">
      <span className="tile-icon tile-icon--blue"><Play size={21} aria-hidden="true" /></span>
      <h2 id="continue-title">Tiếp tục học</h2>
      {target?.draft && <span className="home-draft"><Bookmark size={13} aria-hidden="true" /> Có bản nháp</span>}
    </header>
    {target ? <>
      <div className="home-resume-lesson">
        {target.review ? <p lang="en">{target.review.title}</p> : <p>Unit {target.unit.id} · <span lang="en">{target.unit.title}</span></p>}
        <h3 lang="en">{target.section?.title ?? target.lesson.title}</h3>
        <p>{target.activity.title}</p>
      </div>
      <div className="home-focus-footer">
        <div className="home-focus-progress"><div><span>{activityStepLabel(target)}</span><strong>{target.percent}%</strong></div>
          <ProgressBar value={target.percent} label="Tiến độ hoạt động hiện tại" color={target.completed && target.draft === undefined ? 'green' : 'blue'} />
        </div>
        <Button to={to}>{started ? 'Tiếp tục học' : 'Bắt đầu học'} <ArrowRight size={17} aria-hidden="true" /></Button>
      </div>
    </> : <>
      <div className="home-resume-lesson"><h3>Em đã học xong các Unit đã phát hành!</h3><p>Hãy quay lại ôn những chủ đề em yêu thích.</p></div>
      <Button variant="secondary" to="/chuong-trinh">Ôn tập bài học <ArrowRight size={17} aria-hidden="true" /></Button>
    </>}
  </section>
}

function CurrentUnit({ unit, student, finished }) {
  const { done, total, percent: value } = unitProgress(unit, student)
  return <section className="surface home-focus-card home-current" aria-labelledby="current-unit-title">
    <div className="home-current-main">
      <div>
        <h2 id="current-unit-title">{finished ? 'Chủ đề cuối cùng' : 'Chủ đề hiện tại'}</h2>
        <span className="unit-number">UNIT {String(unit.id).padStart(2, '0')}</span>
        <h3 lang="en">{unit.title}</h3>
        <p>{unit.translation}</p>
      </div>
      <UnitCover unit={unit} />
    </div>
    <div className="home-focus-footer">
      <div className="home-focus-progress"><div><span>{done}/{total} hoạt động</span><strong>{value}%</strong></div>
        <ProgressBar value={value} color={value === 100 ? 'green' : 'blue'} label={`Tiến độ Unit ${unit.id}`} />
      </div>
      <Button to={`/chuong-trinh/${unit.id}`} variant="secondary">Vào học <ArrowRight size={17} aria-hidden="true" /></Button>
    </div>
  </section>
}

function LearningMetrics({ overview }) {
  const metrics = [
    { icon: Target, tone: 'blue', name: 'Tiến độ toàn chương trình', value: `${overview.percent}%`, detail: 'Tỷ lệ hoàn thành các hoạt động bắt buộc' },
    { icon: Layers3, tone: 'green', name: 'Chủ đề đã hoàn thành', value: overview.completedUnits, suffix: ` / ${publishedUnits.length}` },
    { icon: BookOpen, tone: 'blue', name: 'Bài học đã hoàn thành', value: overview.completedLessons, suffix: ` / ${totalLessons}` },
    { icon: CircleCheck, tone: 'amber', name: 'Hoạt động bắt buộc đã hoàn thành', value: overview.requiredDone, suffix: ` / ${overview.requiredTotal}` },
  ]
  return <div className="home-metric-grid">{metrics.map(({ icon: Icon, tone, name, value, suffix, detail }) =>
    <div className="surface home-metric" key={name}>
      <span className={`tile-icon tile-icon--${tone}`}><Icon size={21} strokeWidth={1.9} aria-hidden="true" /></span>
      <div><span className="stat-label">{name}</span><span className="stat-value">{value}{suffix && <small>{suffix}</small>}</span>
        {detail && <ProgressBar value={overview.percent} label={detail} />}
      </div>
    </div>)}</div>
}

function RecentResults({ results, to }) {
  return <section aria-labelledby="recent-results-title">
    <div className="section-heading"><h2 id="recent-results-title">Kết quả gần đây</h2><TextArrow to="/lich-su">Xem lịch sử</TextArrow></div>
    {results.length ? <ul className="surface home-result-list">{results.map(({ attempt, sectionLabel, lesson, activity, type, completed, score }) =>
      <li className="home-result" key={attempt.id}>
        <span className={`tile-icon tile-icon--${type === 'self' ? 'green' : 'blue'}`}>{type === 'self' ? <Volume2 size={19} /> : <ClipboardList size={19} />}</span>
        <div className="home-result-copy"><h3>{activity.title}</h3><p>{sectionLabel} · <span lang="en">{lesson.title}</span></p><time dateTime={attempt.date}>{attemptDateLabel(attempt.date)}</time></div>
        {type === 'auto' ? <span className="history-score history-score--exercise"><span className="sr-only">Điểm: </span>{formatExerciseScore(score)} / 100</span>
          : completed ? <StatusBadge status="done" /> : <span className="history-score">Chưa hoàn thành</span>}
        <Button variant="secondary" to={`/lich-su/${encodeURIComponent(attempt.id)}`} state={{ historySearch: '' }} aria-label={`Xem kết quả: ${activity.title}, ${sectionLabel}, ${lesson.title}`}>Xem kết quả <ChevronRight size={15} aria-hidden="true" /></Button>
      </li>)}</ul> : <EmptyState icon={ClipboardList} title="Chưa có kết quả học tập"
      description="Lượt làm mới nhất sẽ xuất hiện ở đây sau khi em nộp bài."
      action={<Button to={to} variant="secondary">Đến hoạt động <ArrowRight size={17} aria-hidden="true" /></Button>} />}
  </section>
}

const shortcuts = [
  ['Chương trình học', '/chuong-trinh', BookOpen, 'blue'],
  ['Tiến độ học tập', '/tien-do', ChartNoAxesColumnIncreasing, 'green'],
  ['Lịch sử làm bài', '/lich-su', ClipboardList, 'amber'],
  ['Từ vựng', '/tu-vung', Bookmark, 'blue'],
]

export function Home() {
  const student = useStudent()
  const [showAllUnits, setShowAllUnits] = useState(false)
  const overview = getLearningOverview(student)
  const target = getCurrentLearningPosition(student, overview.unlockedUnit)
  const current = target?.unit ?? overview.unlockedUnit ?? publishedUnits.at(-1)
  const destination = target?.to ?? '/chuong-trinh'
  const journeyStart = Math.max(0, Math.min(units.length - 3, (overview.unlockedUnit?.id ?? current.id) - 2))
  const journeyUnits = showAllUnits ? units : units.slice(journeyStart, journeyStart + 3)
  const started = Boolean(student.reviewPosition || student.positions.length || student.attempts.length)
  const results = getSubmittedAttempts(student.attempts, student.reviewAttempts).filter(entry => entry.number === entry.record.count).slice(0, 3)

  return <div className="student-home">
    <section className="hero home-hero" aria-labelledby="home-title">
      <div className="hero-orbit" aria-hidden="true" />
      <img className="hero-image" src="/study-hero.webp" alt="" fetchPriority="high" />
      <div className="hero-copy">
        <span className="hero-label"><Sparkles size={14} strokeWidth={2.1} aria-hidden="true" /> TIẾNG ANH 6 · GLOBAL SUCCESS</span>
        <h1 id="home-title">Chào {student.profile.name}!</h1>
        <p>{started ? 'Mỗi ngày một chút, em sẽ tự tin hơn khi dùng tiếng Anh!' : 'Sẵn sàng chưa? Cùng khám phá bài học tiếng Anh đầu tiên nhé!'}</p>
        <div className="home-position"><MapPin size={16} aria-hidden="true" />
          {target ? <span>{started ? 'Em đang ở' : 'Bắt đầu từ'} <strong>{target.review?.title ?? `Unit ${target.unit.id}`}</strong> · <strong lang="en">{target.section?.title ?? target.lesson.title}</strong></span> : <span>Em đã hoàn thành các Unit đã phát hành</span>}
        </div>
      </div>
    </section>

    <div className="home-focus-grid">
      <ContinueCard target={target} started={started} to={destination} />
      <CurrentUnit unit={current} student={student} finished={!overview.unlockedUnit && !target} />
    </div>

    <section aria-labelledby="overview-title">
      <div className="section-heading"><h2 id="overview-title">Tổng quan học tập</h2><TextArrow to="/tien-do">Xem tiến độ</TextArrow></div>
      <LearningMetrics overview={overview} />
    </section>

    <section aria-labelledby="roadmap-title">
      <div className="section-heading"><div><h2 id="roadmap-title">Lộ trình học tập</h2><p>Hoàn thành một chủ đề để mở khóa chủ đề tiếp theo.</p></div><Button variant="secondary" className="all-units-button" aria-expanded={showAllUnits} aria-controls="home-journey-units" onClick={() => setShowAllUnits(open => !open)}>{showAllUnits ? 'Thu gọn' : 'Xem tất cả'} <ArrowRight size={17} aria-hidden="true" /></Button></div>
      <div className="unit-grid" id="home-journey-units">{journeyUnits.map(unit => <div className="home-journey-unit" key={unit.id} data-current={unit.id === overview.unlockedUnit?.id}><UnitCard unit={unit} student={student} /></div>)}</div>
    </section>

    <div className="home-end-grid">
      <RecentResults results={results} to={destination} />
      <section aria-labelledby="shortcuts-title">
        <div className="section-heading"><h2 id="shortcuts-title">Truy cập nhanh</h2></div>
        <ul className="surface home-shortcut-list">{shortcuts.map(([name, path, Icon, tone]) => <li key={path}><Link to={path}>
          <span className={`tile-icon tile-icon--${tone}`}><Icon size={19} aria-hidden="true" /></span><span>{name}</span><ChevronRight size={17} aria-hidden="true" />
        </Link></li>)}</ul>
      </section>
    </div>
  </div>
}
