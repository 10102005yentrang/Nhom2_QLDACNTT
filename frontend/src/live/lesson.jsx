import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleCheck, Clock3, Lightbulb, ListChecks } from 'lucide-react'
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router'
import { api } from '../api'
import { ActivityCard, Button, EmptyState, PageIntro, ProgressBar, StatusBadge } from '../components'
import { usePage } from '../page'
import { useDemoSession } from '../session'
import { AutoActivity } from './auto-activity'
import { Blocks } from './blocks'
import { findDraft } from './draft-registry'
import { LiveAudio, LiveImage } from './media'
import { activityKind, activityPath, formatPercent, lessonPath, lockReason, nextInLesson, progressStatus, unitName, unitPath } from './model'
import { PageState, PartState } from './page-state'
import { ReadActivity, SelfActivity } from './self-activity'
import { useApi } from './use-api'

export function LiveLesson() {
  const { unitId, lessonId } = useParams()
  const { search } = useLocation()
  const units = useApi('/api/units')
  const lesson = useApi(`/api/lessons/${encodeURIComponent(lessonId)}`)
  const siblings = useApi(lesson.data ? `/api/units/${lesson.data.unit_id}/lessons` : null)
  const unit = units.data?.find(item => item.unit_id === (lesson.data?.unit_id ?? Number(unitId)))
  const crumbs = [{ label: 'Chương trình học', to: '/chuong-trinh' }, ...(unit ? [{ label: unitName(unit), to: unitPath(unit.unit_id) }] : [])]
  if (!units.data || !lesson.data || !siblings.data) {
    return <PageState requests={[units, lesson, siblings]} crumbs={crumbs} lockMessage={unit && lockReason(unit, units.data)} />
  }
  if (String(lesson.data.unit_id) !== unitId) return <Navigate to={lessonPath(lesson.data.unit_id, lesson.data.lesson_id) + search} replace />
  return <LessonDetail key={lesson.data.lesson_id} unit={unit} units={units} lesson={lesson} siblings={siblings.data} crumbs={crumbs} />
}

function LessonDetail({ unit, units, lesson: request, siblings, crumbs }) {
  const { data: lesson, setData } = request
  const [params] = useSearchParams()
  const { activities } = lesson
  // Chỉ chọn một lần khi mở trang: làm xong bài thì không tự nhảy sang bài khác.
  const [initialId] = useState(() => (nextInLesson(activities) ?? activities[0])?.activity_id)
  const [opened, setOpened] = useState(null)
  // Unit vừa xong trong lần mở trang này, và hoạt động đã làm xong Unit: lời báo hiện ngay tại đó.
  const [unitWasDone] = useState(unit.progress.status === 'DONE')
  const [lastActivityId, setLastActivityId] = useState(null)
  const announce = useRef(true) // lời báo xong Unit chỉ nhận tiêu điểm một lần, lúc vừa xong
  const requestedId = params.get('hoat-dong')
  const activity = activities.find(item => requestedId ? String(item.activity_id) === requestedId : item.activity_id === initialId)
  const activityId = activity?.activity_id
  const lessonIndex = siblings.findIndex(item => item.lesson_id === lesson.lesson_id)
  usePage(`${lesson.title} · ${unitName(unit)}`, [...crumbs, { label: lesson.title }])

  // Đổi hoạt động thì đưa về đầu bài mới, vì đường dẫn không đổi nên khung trang không tự cuộn.
  const heading = useRef(null)
  const shown = useRef(activityId)
  useEffect(() => {
    if (!activityId || shown.current === activityId) return
    shown.current = activityId
    window.scrollTo(0, 0)
    heading.current?.focus()
  }, [activityId])

  const { reload: reloadUnits } = units
  const updateOutcome = useCallback(outcome => {
    setData(old => ({ ...old, progress: outcome.lesson_progress,
      activities: old.activities.map(item => item.activity_id === activityId ? { ...item, ...outcome.activity } : item) }))
    if (outcome.unlocked_unit_id) setOpened(outcome.unlocked_unit_id)
    if (outcome.lesson_progress.status === 'DONE') {
      setLastActivityId(old => old ?? activityId)
      reloadUnits()
    }
  }, [activityId, setData, reloadUnits])

  // Lưu nháp: bài đã hoàn thành thì giữ nguyên, còn lại hiện phần trăm đang làm.
  const updateProgress = useCallback(({ percent }) => setData(old => ({ ...old,
    activities: old.activities.map(item => item.activity_id === activityId && item.status !== 'DONE' ? { ...item, status: 'IN_PROGRESS', percent } : item) })), [activityId, setData])

  if (!activities.length) return <EmptyState page title="Bài học chưa có hoạt động" description={unavailableText(lesson.unavailable_activity_count) || 'Em chọn bài học khác nhé.'}
    action={<Button to={unitPath(unit.unit_id)}>Về {unitName(unit)}</Button>} />

  const index = activities.indexOf(activity)
  const before = activities[index - 1]
  const after = activities[index + 1]
  const nextLesson = siblings[lessonIndex + 1]
  const linkTo = item => activityPath(unit.unit_id, lesson.lesson_id, item.activity_id)
  const openedUnit = units.data.find(item => item.unit_id === opened)
  const nextLink = openedUnit ? { to: unitPath(opened), label: `Vào ${unitName(openedUnit)}` } : after ? { to: linkTo(after), label: 'Hoạt động tiếp theo' }
    : nextLesson ? { to: lessonPath(unit.unit_id, nextLesson.lesson_id), label: 'Bài học tiếp theo' }
      : { to: unitPath(unit.unit_id), label: `Về ${unitName(unit)}` }
  const optional = lesson.progress.total_activities === 0
  const unitDone = openedUnit || (!unitWasDone && unit.progress.status === 'DONE')
  // Bài chấm máy đã đưa tiêu điểm tới điểm số, ngay trên lời báo này.
  const milestone = unitDone && lastActivityId === activityId && <UnitDoneNotice unit={unit} opened={openedUnit} announce={activity.grading_mode !== 'AUTO' && announce} />
  // Bài tự đánh dấu, bài đọc khi xong đã có nút sang Unit ở cuối bài: thanh chuyển hoạt động ngay dưới không lặp lại.
  const nextIsShown = (openedUnit || !(after || nextLesson)) && activity?.status === 'DONE' && activity.grading_mode !== 'AUTO'
  return <div className="lesson-detail live-page">
    <PageIntro kicker={`${unitName(unit).toUpperCase()}${unit.title === unitName(unit) ? '' : ` · ${unit.title}`}`} title={<span lang="en">{lesson.title}</span>}
      description={`Bài học ${lessonIndex + 1}/${siblings.length}`} action={!optional && <StatusBadge status={progressStatus(lesson.progress.status)} />} />
    <div className="lesson-detail-layout">
      <div className="lesson-detail-main">
        {activity ? <section className="surface lesson-activity" aria-labelledby="lesson-activity-title">
          <div className="lesson-activity-heading">
            <div><p className="eyebrow">HOẠT ĐỘNG {index + 1}/{activities.length}{!activity.required && ' · TỰ CHỌN'}</p>
              <h2 ref={heading} tabIndex={-1} id="lesson-activity-title" lang="en">{activity.instruction}</h2>
              <p className="live-kind">{activityKind(activity)}</p></div>
            {activity.status === 'DONE' && <StatusBadge status="done" />}
          </div>
          <ActivityPanel key={activity.activity_id} summary={activity} onOutcome={updateOutcome} onProgress={updateProgress} nextLink={nextLink} milestone={milestone} />
        </section> : <EmptyState title="Không tìm thấy hoạt động" description="Hoạt động này không có trong bài học. Em chọn hoạt động khác trong danh sách nhé." />}
        {(before || after || nextLesson || !nextIsShown) && <nav className="lesson-step-controls" aria-label="Chuyển hoạt động">
          {before ? <Button to={linkTo(before)} variant="secondary"><ArrowLeft size={17} aria-hidden="true" /> Hoạt động trước</Button>
            : (after || nextLesson) && <Button to={unitPath(unit.unit_id)} variant="secondary"><ArrowLeft size={17} aria-hidden="true" /> Về {unitName(unit)}</Button>}
          {!nextIsShown && <Button to={nextLink.to} variant="secondary">{nextLink.label} <ArrowRight size={17} aria-hidden="true" /></Button>}
        </nav>}
      </div>
      <aside className="lesson-detail-side">
        <ActivityCard icon={ListChecks} title="Hoạt động trong bài">
          {optional ? <p className="live-optional">Bài học này là phần tự chọn.</p> : <><div className="detail-progress-copy"><span>{lesson.progress.done_activities}/{lesson.progress.total_activities} hoạt động bắt buộc</span><strong>{formatPercent(lesson.progress.percent)}</strong></div>
          <ProgressBar value={lesson.progress.percent} color={lesson.progress.status === 'DONE' ? 'green' : 'blue'} label="Tiến độ bài học" /></>}
          <ol className="activity-outline">{activities.map((item, position) => <li key={item.activity_id}>
            <Link className="activity-outline-link" to={linkTo(item)} aria-current={item === activity ? 'step' : undefined}>
              <span className={`activity-outline-number${item.status === 'DONE' ? ' is-done' : ''}`}>{item.status === 'DONE' ? <Check size={15} aria-hidden="true" /> : position + 1}</span>
              <span className="live-outline-text"><span lang="en">{item.instruction}</span>
                <small>{item.status === 'DONE' ? 'Đã xong' : item.status === 'IN_PROGRESS' ? doingText(item) : item.required ? 'Chưa làm' : 'Tự chọn'}</small></span>
            </Link></li>)}</ol>
          <UnavailableNote count={lesson.unavailable_activity_count} />
        </ActivityCard>
      </aside>
    </div>
  </div>
}

// Bài tự đánh dấu không có phần trăm: đã nộp mà chưa đánh dấu vẫn là 0.
const doingText = ({ grading_mode: mode, percent }) => mode !== 'AUTO' ? 'Đang làm' : `Đang làm · ${percent < 100 ? formatPercent(percent) : 'chưa nộp'}`

const unavailableText = count => count > 0 ? `Còn ${count} hoạt động chưa mở vì đang chờ hình hoặc âm thanh.` : ''
function UnavailableNote({ count }) {
  return count > 0 && <p className="live-unavailable"><Clock3 size={16} aria-hidden="true" /> {unavailableText(count)}</p>
}

// Nút đi tiếp nằm ngay dưới lời báo (nextLink), nên ở đây không lặp lại.
function UnitDoneNotice({ unit, opened, announce }) {
  const heading = useRef(null)
  useEffect(() => {
    if (!announce?.current) return
    announce.current = false
    heading.current.focus({ preventScroll: true })
    heading.current.closest('section').scrollIntoView({ block: 'center' })
  }, [announce])
  return <section className="unit-milestone" role="status">
    <header className="unit-milestone-header"><span className="tile-icon" aria-hidden="true"><CircleCheck size={29} /></span>
      <div><h3 ref={heading} tabIndex={-1}>Em đã hoàn thành {unitName(unit)}!</h3>
        <p>{opened ? <><strong>{unitName(opened)} vừa được mở!</strong> Tiếp theo là <strong lang="en">{opened.title}</strong>.</> : 'Em có thể ôn lại bất cứ lúc nào.'}</p></div></header>
  </section>
}

// Hình đã có chỗ trong nội dung; hình còn lại hiện ở đầu bài.
const mediaIdsOf = blocks => blocks.flatMap(block => [block.media_id, ...(Array.isArray(block.blocks) ? mediaIdsOf(block.blocks) : [])])

function ActivityPanel({ summary, onOutcome, onProgress, nextLink, milestone }) {
  const { session } = useDemoSession()
  // Bài này còn phần chưa lưu từ lần mở trước thì lưu xong mới tải, để không thấy bản cũ.
  const load = useMemo(() => async path => {
    await findDraft(session.id, summary.activity_id)?.saver.flush()
    return api.get(path)
  }, [session.id, summary.activity_id])
  const request = useApi(`/api/activities/${summary.activity_id}`, load)
  if (!request.data) return <PartState request={request} />

  // Trạng thái và điểm lấy theo danh sách của bài học, vì nó được cập nhật sau mỗi lần nộp.
  const activity = { ...request.data, status: summary.status, latest_score: summary.latest_score, best_score: summary.best_score }
  const { content, audio, media, questions } = activity
  const placed = new Set([...mediaIdsOf(content.blocks), ...questions.map(question => question.media_id)])
  const loose = media.filter(item => !placed.has(item.media_id) && item.media_id !== audio?.media_id)
  const Body = { AUTO: AutoActivity, SELF: SelfActivity }[activity.grading_mode] ?? ReadActivity
  return <>
    <div className="activity-content">
      {content.self_study_note && <aside className="learning-prompt live-study-note"><Lightbulb size={20} aria-hidden="true" />
        <div><strong>Gợi ý khi em tự học</strong><p>{content.self_study_note}</p></div></aside>}
      <LiveAudio audio={audio} />
      {loose.map(item => item.media_type === 'AUDIO' ? <LiveAudio key={item.media_id} audio={item} /> : <LiveImage key={item.media_id} media={item} />)}
      <Blocks blocks={content.blocks} media={media} />
    </div>
    <Body activity={activity} onOutcome={onOutcome} onProgress={onProgress} nextLink={nextLink} milestone={milestone} />
  </>
}
