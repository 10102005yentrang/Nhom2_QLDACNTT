import { ArrowRight, ClipboardList, Clock3, LockKeyhole } from 'lucide-react'
import { Button, ProgressBar, StatusBadge, UnitCover } from '../components'
import { coverOf, formatPercent, lockReason, unitName, unitPath, unitStatus } from './model'

export const comingSoon = 'Bài này chưa được phát hành.'

export function UnitCard({ unit, units }) {
  const status = unitStatus(unit)
  const open = unit.access === 'OPEN'
  const { progress } = unit
  const action = status === 'done' ? 'Ôn lại' : status === 'learning' ? 'Học tiếp' : 'Vào học'
  return <article className={`unit-card catalog-unit-card${open ? '' : ' unit-card--blocked'}`}>
    <UnitCover unit={coverOf(unit)} />
    <div className="unit-card-body">
      <div className="unit-meta"><span className="unit-number">{unitName(unit).toUpperCase()}</span><StatusBadge status={status === 'ready' ? 'open' : status} /></div>
      <h3 lang="en">{unit.title}</h3>
      {open ? <div className="unit-progress">
        <div className="unit-progress-label"><span>{progress.done_activities}/{progress.total_activities} hoạt động bắt buộc</span><b>{formatPercent(progress.percent)}</b></div>
        <ProgressBar label={`Tiến độ ${unitName(unit)}`} value={progress.percent} color={status === 'done' ? 'green' : 'blue'} />
      </div> : <p className="unit-access-note">{status === 'locked' ? lockReason(unit, units) : comingSoon}</p>}
      {open && <div className="catalog-card-actions">
        <Button to={unitPath(unit.unit_id)} variant={status === 'done' ? 'secondary' : 'primary'} aria-label={`${action} ${unitName(unit)}: ${unit.title}`}>{action} <ArrowRight size={16} aria-hidden="true" /></Button>
      </div>}
    </div>
  </article>
}

export function ReviewCard({ unit, units }) {
  const status = unitStatus(unit)
  const open = unit.access === 'OPEN'
  const Icon = open ? ClipboardList : status === 'locked' ? LockKeyhole : Clock3
  return <article className="surface curriculum-review">
    <span className={`tile-icon tile-icon--${open ? 'blue' : 'amber'}`}><Icon size={22} aria-hidden="true" /></span>
    <div className="curriculum-review-copy">
      <span className="eyebrow">BÀI ÔN TẬP</span>
      <h3 lang="en">{unit.title}</h3>
      <p>{status === 'locked' ? lockReason(unit, units) : open ? 'Ôn lại các chủ đề vừa học.' : comingSoon}</p>
    </div>
    <StatusBadge status={status === 'ready' ? 'open' : status} />
    {open && <Button to={unitPath(unit.unit_id)} variant="secondary" aria-label={`Vào ôn tập ${unit.title}`}>Vào ôn tập <ArrowRight size={16} aria-hidden="true" /></Button>}
  </article>
}
