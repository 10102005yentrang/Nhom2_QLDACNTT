import { useEffect } from 'react'
import { ArrowRight, BookOpen, ClipboardList, Clock3, Layers3, LockKeyhole } from 'lucide-react'
import { useLocation, useSearchParams } from 'react-router'
import { Button, PageIntro, StatusBadge, UnitCard, comingSoonMessage } from './components'
import { reviewPath, reviews, sampleCurriculumNotice, units, volumes } from './catalog'
import { canAccess, getReviewStatus, getUnitStatus } from './learning'
import { reviewLockMessage } from './review'
import { useStudent } from './store'

function ReviewCard({ review, student }) {
  const status = getReviewStatus(review, student)
  const available = canAccess(status)
  const Icon = status === 'upcoming' ? Clock3 : available ? ClipboardList : LockKeyhole
  return <article className="surface curriculum-review">
    <span className={`tile-icon tile-icon--${available ? 'blue' : 'amber'}`}><Icon size={22} aria-hidden="true" /></span>
    <div className="curriculum-review-copy">
      <span className="eyebrow">BÀI ÔN TẬP · UNIT {review.unitIds.join('–')}</span>
      <h3 lang="en">{review.title}</h3>
      <p>{status === 'upcoming' ? comingSoonMessage : !available ? reviewLockMessage(review) : 'Ôn lại các chủ đề vừa học. Không ảnh hưởng đến việc mở Unit tiếp theo.'}</p>
    </div>
    <StatusBadge status={status === 'ready' ? 'open' : status} />
    {available
      ? <Button to={reviewPath(review.id)} variant="secondary" aria-label={`Vào ôn tập ${review.title}`}>Vào ôn tập <ArrowRight size={16} aria-hidden="true" /></Button>
      : <Button disabled>{status === 'upcoming' ? 'Sắp có' : 'Đã khóa'}</Button>}
  </article>
}

export function Catalog() {
  const student = useStudent()
  const { hash } = useLocation()
  const [params, setParams] = useSearchParams()
  const volume = volumes.find(item => String(item.id) === params.get('tap')) ?? volumes[0]
  const unitIds = volume.groups.flatMap(group => group.unitIds)
  const completed = unitIds.filter(id => getUnitStatus(units[id - 1], student) === 'done').length

  useEffect(() => {
    if (!volume.groups.some(group => hash === `#curriculum-group-${group.reviewId}`)) return
    const frame = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(frame)
  }, [hash, volume])

  function selectVolume(id) {
    if (id === volume.id) return
    const next = new URLSearchParams(params)
    if (id === volumes[0].id) next.delete('tap')
    else next.set('tap', id)
    setParams(next)
  }

  function handleTabKey(event) {
    const index = volumes.findIndex(item => item.id === volume.id)
    const target = { ArrowLeft: volumes.at(index - 1), ArrowRight: volumes[(index + 1) % volumes.length], Home: volumes[0], End: volumes.at(-1) }[event.key]
    if (!target) return
    event.preventDefault()
    selectVolume(target.id)
    document.getElementById(`curriculum-tab-${target.id}`)?.focus()
  }

  return <div className="curriculum">
    <PageIntro kicker="GLOBAL SUCCESS · LỚP 6" title="Chương trình học" description="Khám phá 12 chủ đề qua hai tập. Hoàn thành tất cả hoạt động bắt buộc trong một Unit để mở khóa Unit tiếp theo." />
    <div className="curriculum-tabs" role="tablist" aria-label="Các tập Tiếng Anh 6">
      {volumes.map(item => <Button key={item.id} id={`curriculum-tab-${item.id}`} role="tab" variant="secondary"
        className={`curriculum-tab${item.id === volume.id ? ' is-active' : ''}`} aria-selected={item.id === volume.id}
        aria-controls={item.id === volume.id ? 'curriculum-volume-panel' : undefined} tabIndex={item.id === volume.id ? 0 : -1}
        onClick={() => selectVolume(item.id)} onKeyDown={handleTabKey}>
        <span className="tile-icon tile-icon--blue"><BookOpen size={20} aria-hidden="true" /></span>
        <span className="curriculum-tab-copy"><strong>Tập {item.id}</strong><small>{item.groups.flatMap(group => group.unitIds).length} chủ đề · {item.groups.length} bài ôn tập</small></span>
        {!item.published && <StatusBadge status="upcoming" />}
      </Button>)}
    </div>
    <div id="curriculum-volume-panel" role="tabpanel" aria-labelledby={`curriculum-tab-${volume.id}`} tabIndex={0}>
      <div className="curriculum-guide">
        {volume.published ? <Layers3 size={19} aria-hidden="true" /> : <Clock3 size={19} aria-hidden="true" />}
        <p>{volume.published ? <><strong>{completed}/{unitIds.length} chủ đề hoàn thành.</strong> Em có thể chọn bất kỳ bài học nào trong Unit đã mở.</> : <><strong>Tập {volume.id} sắp có.</strong> Em có thể xem trước lộ trình, nhưng chưa thể vào bài học.</>}</p>
      </div>
      {volume.groups.map(group => <section className="curriculum-group" aria-labelledby={`curriculum-group-${group.reviewId}`} key={group.reviewId}>
        <div className="section-heading">
          <div><span className="eyebrow">UNIT {group.unitIds.at(0)}–{group.unitIds.at(-1)}</span><h2 id={`curriculum-group-${group.reviewId}`}>{group.title}</h2></div>
        </div>
        <div className="unit-grid">{group.unitIds.map(id => <UnitCard catalog key={id} unit={units[id - 1]} student={student} />)}</div>
        <ReviewCard review={reviews.find(item => item.id === group.reviewId)} student={student} />
      </section>)}
    </div>
    <p className="sample-notice">{sampleCurriculumNotice}</p>
  </div>
}
