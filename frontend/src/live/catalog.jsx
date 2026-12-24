import { BookOpen, Layers3 } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { Button, EmptyState, PageIntro } from '../components'
import { usePage } from '../page'
import { PageState } from './page-state'
import { ReviewCard, UnitCard } from './unit-card'
import { useApi } from './use-api'

// Chia theo thứ tự học: các Unit liền nhau thành một nhóm, bài ôn tập đứng riêng sau nhóm.
function toGroups(units) {
  const groups = []
  for (const unit of units) {
    const last = groups.at(-1)
    if (unit.unit_type === 'REVIEW') groups.push({ review: unit })
    else if (last?.units) last.units.push(unit)
    else groups.push({ units: [unit] })
  }
  return groups
}

export function LiveCatalog() {
  const request = useApi('/api/units')
  const [params, setParams] = useSearchParams()
  const crumbs = [{ label: 'Chương trình học' }]
  usePage('Chương trình học', crumbs)
  if (!request.data) return <PageState requests={[request]} crumbs={crumbs} />
  const units = request.data
  if (!units.length) return <EmptyState page icon={BookOpen} title="Chưa có bài học" description="Bài học sẽ xuất hiện ở đây khi được phát hành." />

  const volumes = [...new Set(units.map(unit => unit.volume))].sort()
  const volume = volumes.find(item => String(item) === params.get('tap')) ?? volumes[0]
  const shown = units.filter(unit => unit.volume === volume)
  const lessons = shown.filter(unit => unit.unit_type === 'UNIT')
  const done = lessons.filter(unit => unit.progress.status === 'DONE').length

  return <div className="curriculum live-page">
    <PageIntro kicker="TIẾNG ANH 6 · GLOBAL SUCCESS" title="Chương trình học" description="Hoàn thành mọi hoạt động bắt buộc của một Unit để mở Unit tiếp theo. Điểm thấp vẫn được tính là hoàn thành." />
    {volumes.length > 1 && <div className="curriculum-tabs" role="group" aria-label="Chọn tập sách">{volumes.map(item =>
      <Button key={item} variant="secondary" className={`curriculum-tab${item === volume ? ' is-active' : ''}`} aria-pressed={item === volume} onClick={() => setParams({ tap: item })}>
        <span className="tile-icon tile-icon--blue"><BookOpen size={20} aria-hidden="true" /></span><strong>Tập {item}</strong></Button>)}</div>}
    <section aria-labelledby="volume-title">
      <h2 className="live-volume-title" id="volume-title">Tập {volume}</h2>
      <div className="curriculum-guide"><Layers3 size={19} aria-hidden="true" /><p><strong>{done}/{lessons.length} Unit đã hoàn thành.</strong> Trong Unit đã mở, em học bài nào trước cũng được.</p></div>
      {toGroups(shown).map((group, index) => group.review
        ? <ReviewCard key={index} unit={group.review} units={units} />
        : <div key={index} className="unit-grid live-unit-grid">{group.units.map(unit => <UnitCard key={unit.unit_id} unit={unit} units={units} />)}</div>)}
    </section>
  </div>
}
