import { useEffect, useRef, useState } from 'react'
import { ArrowRight, History, RotateCcw, Send, Sparkles, Trophy } from 'lucide-react'
import { Alert, Button, ConfirmationModal, ProgressBar } from '../components'
import { useDemoSession } from '../session'
import { createAnswerDraft } from './answer-draft'
import { AnswerReview } from './answer-review'
import { isAnswered } from './answer-value'
import { findDraft, holdDraft } from './draft-registry'
import { formatPoints } from './model'
import { QuestionList } from './questions'
import { SaveStatus } from './save-status'
import { useStore } from './store'

// Bài tự chấm: làm bài, hoặc kết quả vừa nộp. onOutcome nhận tiến độ mới để cập nhật cả trang.
export function AutoActivity({ activity, onOutcome, onProgress, nextLink, milestone }) {
  const { session } = useDemoSession()
  const [draft, setDraft] = useState(() => findDraft(session.id, activity.activity_id) ?? createAnswerDraft(session.id, activity))
  const [result, setResult] = useState(null)
  const [focusWork, setFocusWork] = useState(false)

  useEffect(() => holdDraft(session.id, activity.activity_id, draft), [session.id, activity.activity_id, draft])

  // Không gỡ khi rời bài: lần lưu cuối còn cập nhật danh sách hoạt động bên cạnh.
  useEffect(() => draft.setSavedHandler(onProgress), [draft, onProgress])

  // Lượt mới. `answers`: các câu đã trả lời ở lượt trước, khi chỉ cần làm nốt câu trống.
  function restart(answers = []) {
    const next = createAnswerDraft(session.id, { ...activity, draft: null })
    for (const { question_id: id, value } of answers) if (value !== null) next.change(id, value)
    setDraft(next)
    setResult(null)
    setFocusWork(true)
  }

  if (result) return <AttemptResult activity={activity} result={result} onRestart={restart} nextLink={nextLink} milestone={milestone} />
  return <AnswerSession key={activity.activity_id} activity={activity} draft={draft} focus={focusWork}
    onSubmitted={next => { setResult(next); onOutcome(next) }} />
}

function AnswerSession({ activity, draft, focus, onSubmitted }) {
  const { questions } = activity
  const { answers } = useStore(draft.store)
  const { error: saveError } = useStore(draft.saver.store)
  const [confirming, setConfirming] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [failure, setFailure] = useState('')
  const root = useRef(null)
  const missing = questions.filter(question => !isAnswered(question, answers[question.question_id]))
  const answered = questions.length - missing.length
  // Lượt này đã nộp ở tab khác, hoặc lần nộp trước thật ra đã tới máy chủ: lấy kết quả đó về.
  const alreadySubmitted = saveError?.code === 'ATTEMPT_SUBMITTED'

  useEffect(() => { if (focus) root.current?.focus() }, [focus])

  async function submit() {
    if (submitting) return
    setConfirming(false)
    setSubmitting(true)
    setFailure('')
    try {
      onSubmitted(await draft.submit())
    } catch (error) {
      setFailure(error.message)
      setSubmitting(false)
    }
  }

  function goToMissing() {
    setConfirming(false)
    const target = document.getElementById(`cau-${missing[0].question_id}`)
    target?.scrollIntoView({ block: 'center' })
    requestAnimationFrame(() => target?.querySelector('input, button')?.focus({ preventScroll: true }))
  }

  if (!questions.length) return <p className="activity-instruction">Bài này chưa có câu hỏi.</p>
  return <div className="live-session" ref={root} tabIndex={-1}>
    {activity.best_score !== null && <p className="live-scores"><Trophy size={16} aria-hidden="true" /> Điểm gần nhất: <strong>{formatPoints(activity.latest_score)}</strong>
      · Cao nhất: <strong>{formatPoints(activity.best_score)}</strong></p>}
    <QuestionList activity={activity} answers={answers} onChange={draft.change} disabled={submitting} />
    <div className="exercise-tracker">
      <div className="exercise-tracker-top"><p><strong>{answered}/{questions.length}</strong> câu đã trả lời</p>
        {!alreadySubmitted && <SaveStatus saver={draft.saver} idleText={activity.draft ? 'Đã mở lại bài đang làm' : ''} />}</div>
      <ProgressBar value={Math.round(answered / questions.length * 100)} label="Số câu đã trả lời" />
      {alreadySubmitted && <Alert type="error">Lượt này đã được nộp trước đó, nên thay đổi mới không được tính.</Alert>}
      {failure && <Alert type="error">Chưa nộp được bài. {failure} Câu trả lời của em vẫn còn trên trang này.</Alert>}
      <div className="live-actions">
        <Button disabled={submitting} onClick={() => missing.length && !alreadySubmitted ? setConfirming(true) : submit()}>
          <Send size={16} aria-hidden="true" /> {submitting ? 'Đang nộp…' : alreadySubmitted ? 'Xem kết quả đã nộp' : 'Nộp bài'}</Button>
      </div>
    </div>
    {confirming && <ConfirmationModal title="Em còn câu chưa trả lời" confirmVariant="primary"
      description={`Còn ${missing.length} câu chưa trả lời đủ. Nếu nộp bây giờ, các câu đó tính 0 điểm và lượt này chưa đủ để hoàn thành bài.`}
      cancelLabel="Làm tiếp" confirmLabel="Vẫn nộp bài" onCancel={goToMissing} onConfirm={submit} />}
  </div>
}

function AttemptResult({ activity, result, onRestart, nextLink, milestone }) {
  const heading = useRef(null)
  const missing = result.total - result.answered
  const done = result.activity.status === 'DONE'
  useEffect(() => {
    heading.current.focus({ preventScroll: true })
    heading.current.closest('section').scrollIntoView() // thấy cả ô điểm ở trên tiêu đề
  }, [])
  return <div className="exercise-result">
    <section className="exercise-result-summary live-summary" aria-label="Kết quả bài làm">
      <div className="result-score-block"><span className="result-score-icon"><Sparkles size={23} aria-hidden="true" /></span>
        <span className="eyebrow">ĐIỂM LẦN NÀY</span><strong>{formatPoints(result.score, result.max_score)}<span> / {result.max_score}</span></strong></div>
      <div className="result-summary-main">
        <h3 ref={heading} tabIndex={-1}>Em đã nộp bài!</h3>
        <p>Em làm đúng <strong>{result.correct}/{result.total}</strong> câu.</p>
        {missing > 0 && <Alert type="error">{done
          ? `Lượt này còn ${missing} câu chưa trả lời đủ. Bài vẫn được tính hoàn thành nhờ lượt trước.`
          : `Bài chưa được tính là hoàn thành vì còn ${missing} câu chưa trả lời đủ.`}</Alert>}
        {done && missing === 0 && <Alert>Em đã hoàn thành bài này. Làm lại cũng không mất kết quả.</Alert>}
        <dl className="result-score-record">
          <div><dt>Điểm gần nhất</dt><dd>{formatPoints(result.activity.latest_score)}</dd></div>
          <div><dt><Trophy size={15} aria-hidden="true" /> Điểm cao nhất</dt><dd>{formatPoints(result.activity.best_score)}</dd></div>
        </dl>
      </div>
    </section>
    {milestone}
    <nav className="exercise-result-actions" aria-label="Sau khi nộp bài">
      {missing > 0 && !done && <Button onClick={() => onRestart(result.results)}>Làm nốt câu còn trống</Button>}
      <Button variant="secondary" onClick={() => onRestart()}><RotateCcw size={16} aria-hidden="true" /> Làm lại từ đầu</Button>
      <Button variant="secondary" to={`/lich-su?hoat-dong=${activity.activity_id}`}><History size={16} aria-hidden="true" /> Các lượt đã nộp</Button>
      <Button to={nextLink.to} variant={missing > 0 && !done ? 'secondary' : 'primary'}>{nextLink.label} <ArrowRight size={17} aria-hidden="true" /></Button>
    </nav>
    <AnswerReview results={result.results} questions={activity.questions} />
  </div>
}

