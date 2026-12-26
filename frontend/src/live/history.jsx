import { useLayoutEffect } from 'react'
import { ArrowLeft, ArrowRight, ClipboardList } from 'lucide-react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router'
import { api } from '../api'
import { Alert, Button, EmptyState, PageIntro } from '../components'
import { usePage } from '../page'
import { attemptDateLabel } from '../store'
import { AnswerReview } from './answer-review'
import { activityPath, formatScore, unitName } from './model'
import { PageState, PartState } from './page-state'
import { useApi } from './use-api'

const PAGE_SIZE = 20
// Số trên địa chỉ trang; sai dạng (sửa tay, liên kết bị cắt) thì coi như không có.
const numberIn = text => /^[1-9]\d{0,8}$/.test(text ?? '') ? Number(text) : null
const placeOf = attempt => unitName({ unit_type: attempt.unit_type, number: attempt.unit_number })

export function AttemptList({ attempts }) {
  return <ul className="surface history-list" role="list">{attempts.map(attempt => <li key={attempt.attempt_id}>
    <Link className="student-attempt-row live-attempt-row" to={`/lich-su/${attempt.attempt_id}`} state={{ attempt }}>
      <span className="tile-icon tile-icon--blue" aria-hidden="true"><ClipboardList size={22} /></span>
      <span className="history-title"><strong lang="en">{attempt.instruction}</strong><span>{placeOf(attempt)} · <span lang="en">{attempt.lesson_title}</span></span></span>
      <span className="student-attempt-date"><time dateTime={attempt.submitted_at}>{attemptDateLabel(attempt.submitted_at)}</time></span>
      <span className="student-attempt-outcome"><span className="history-score history-score--exercise">Điểm: {formatScore(attempt)}</span></span>
      <ArrowRight className="history-arrow" size={19} aria-hidden="true" />
    </Link></li>)}</ul>
}

export function LiveHistory() {
  const [params, setParams] = useSearchParams()
  const activityId = numberIn(params.get('hoat-dong'))
  const page = numberIn(params.get('trang')) ?? 1
  const query = new URLSearchParams({ page, page_size: PAGE_SIZE, ...(activityId && { activity_id: activityId }) })
  const request = useApi(`/api/attempts?${query}`, api.getPage)
  const crumbs = [{ label: 'Lịch sử làm bài' }]
  usePage('Lịch sử làm bài', crumbs)

  // Sang trang khác thì xem từ đầu danh sách. Bấm Back thì khung trang (App.jsx) trả lại chỗ cũ ngay sau đó.
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [page])
  const goTo = next => setParams({ ...(activityId && { 'hoat-dong': activityId }), ...(next > 1 && { trang: next }) })
  const intro = <PageIntro kicker="NHẬT KÝ HỌC TẬP" title="Lịch sử làm bài" description="Xem lại các bài tập đã nộp và điểm của từng lượt. Bài nói, viết và dự án không có điểm nên không nằm ở đây." />
  if (!request.data) return request.error ? <PageState requests={[request]} crumbs={crumbs} /> : <>{intro}<PartState request={request} /></>
  const { data: attempts, meta } = request.data
  const pages = Math.max(1, Math.ceil(meta.total / meta.page_size))
  return <div className="live-page">
    {intro}
    <div className="library-results-heading"><h2>{activityId ? 'Các lượt của một bài' : 'Lượt đã nộp'}</h2><p role="status">{meta.total} lượt</p>
      {activityId && <Button variant="secondary" to="/lich-su">Xem mọi bài</Button>}</div>
    {attempts.length ? <AttemptList attempts={attempts} />
      : meta.total > 0 ? <EmptyState icon={ClipboardList} title="Trang này không có lượt nào" description="Em quay về trang đầu nhé." action={<Button onClick={() => goTo(1)}>Về trang đầu</Button>} />
        : <EmptyState icon={ClipboardList} title="Chưa có lượt làm bài" description="Kết quả sẽ hiện ở đây sau khi em nộp bài tập." action={<Button to="/chuong-trinh">Chọn bài học <ArrowRight size={17} aria-hidden="true" /></Button>} />}
    {pages > 1 && attempts.length > 0 && <nav className="live-pages" aria-label="Chuyển trang lịch sử">
      <Button variant="secondary" disabled={page <= 1} onClick={() => goTo(page - 1)}><ArrowLeft size={16} aria-hidden="true" /> Mới hơn</Button>
      <span>Trang {page}/{pages}</span>
      <Button variant="secondary" disabled={page >= pages} onClick={() => goTo(page + 1)}>Cũ hơn <ArrowRight size={16} aria-hidden="true" /></Button></nav>}
  </div>
}

export function LiveAttempt() {
  const { attemptId } = useParams()
  const attempt = useApi(`/api/attempts/${encodeURIComponent(attemptId)}`)
  // Lấy đề bài để hiện cạnh câu trả lời. Bài đã gỡ thì vẫn xem được điểm và câu trả lời.
  const activity = useApi(attempt.data ? `/api/activities/${attempt.data.activity_id}` : null)
  const lesson = useApi(activity.data ? `/api/lessons/${activity.data.lesson_id}` : null)
  const crumbs = [{ label: 'Lịch sử làm bài', to: '/lich-su' }, { label: 'Kết quả' }]
  usePage('Kết quả bài làm', crumbs)
  if (!attempt.data) return <PageState requests={[attempt]} crumbs={crumbs} />
  const gone = activity.error && [403, 404].includes(activity.error.status)
  if (!activity.data && !gone) return <PageState requests={[activity]} crumbs={crumbs} />
  const link = lesson.data && activityPath(lesson.data.unit_id, lesson.data.lesson_id, activity.data.activity_id)

  const result = attempt.data
  if (result.status === 'DRAFT') return link ? <Navigate to={link} replace /> : <PageState requests={[lesson]} crumbs={crumbs} />
  const missing = result.total - result.answered
  return <div className="exercise-result live-page">
    <header className="exercise-result-heading"><span className="eyebrow">KẾT QUẢ BÀI TẬP</span>
      <h1 lang={activity.data ? 'en' : 'vi'}>{activity.data?.instruction ?? 'Bài đã nộp'}</h1>
      <p>{lesson.data && <><span lang="en">{lesson.data.title}</span> · </>}<time dateTime={result.submitted_at}>{attemptDateLabel(result.submitted_at)}</time></p></header>
    <section className="surface exercise-result-summary" aria-label="Tổng kết bài làm">
      <div className="result-score-block"><span className="eyebrow">ĐIỂM</span><strong>{formatScore(result)}</strong></div>
      <div className="result-summary-main"><h2>Em làm đúng {result.correct}/{result.total} câu</h2>
        {missing > 0 && <p>Lượt này còn {missing} câu chưa trả lời đủ.</p>}</div>
    </section>
    {gone && <Alert type="error">Bài này hiện không mở được, nên chỉ xem lại được câu trả lời và điểm.</Alert>}
    <nav className="surface exercise-result-actions" aria-label="Sau khi xem kết quả">
      <Button variant="secondary" to="/lich-su"><ArrowLeft size={16} aria-hidden="true" /> Về lịch sử</Button>
      {link && <Button to={link}>Mở lại bài này <ArrowRight size={17} aria-hidden="true" /></Button>}
    </nav>
    <AnswerReview results={result.results} questions={activity.data?.questions ?? []} />
  </div>
}
