import { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, AudioLines, BookOpen, Check, ClipboardList, Headphones, Languages, MessageCircle, Pencil, RotateCcw, SpellCheck } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { activityPath, publishedActivities, reviewActivityPath, reviews, sampleCurriculumNotice, units } from './catalog'
import { AccessNotice, Button, EmptyState, PageIntro, ProgressBar, StatusBadge } from './components'
import { ComprehensionTranscript } from './comprehension'
import { ExerciseQuestionCard } from './exercise-question'
import { ExerciseSession } from './exercise-session'
import { formatExerciseScore, isAnswered } from './exercise-engine'
import { canAccess, getReviewProgress, getReviewStatus } from './learning'
import { LessonContent } from './lesson-renderers'
import { SelfPractice } from './self-practice.jsx'
import { attemptDateLabel, useStudent } from './store'
import { PracticeSummary } from './self-practice.jsx'

export const reviewLockMessage = review => `Hoàn thành ${review.prerequisites.map(id => `Unit ${id}`).join(', ')} để mở bài ôn tập.`
const activityIcons = { vocabulary: Languages, pronunciation: AudioLines, grammar: SpellCheck, listening: Headphones, speaking: MessageCircle, reading: BookOpen, writing: Pencil }
const modeLabels = { AUTO: 'Chấm tự động', SELF: 'Tự đánh giá', NONE: 'Không chấm điểm' }

export function Review() {
  const { reviewId } = useParams()
  const student = useStudent()
  const review = reviews.find(item => String(item.id) === reviewId)
  if (!review) return <EmptyState page icon={ClipboardList} title="Không tìm thấy bài ôn tập" description="Hãy chọn một bài ôn tập trong chương trình học." action={<Button to="/chuong-trinh">Về chương trình học</Button>} />
  const status = getReviewStatus(review, student)
  if (!canAccess(status)) return <AccessNotice status={status} description={status === 'locked' ? reviewLockMessage(review) : undefined} />
  return <ReviewDetail key={review.id} review={review} status={status} student={student} />
}

function ReviewDetail({ review, status, student }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const records = student.reviewActivities[review.id] ?? {}
  const requestedSection = review.sections.find(item => item.id === params.get('phan'))
  const sections = review.sections.filter(section => section.published && publishedActivities(section).length)
  const section = sections.find(item => item.id === params.get('phan')) ?? sections[0]
  const activities = section ? publishedActivities(section) : []
  const requestedActivity = section?.activities.find(item => item.id === params.get('hoat-dong'))
  const unpublished = requestedSection?.published === false || requestedActivity?.published === false
  const activity = activities.find(item => item.id === params.get('hoat-dong')) ?? activities[0]
  const progress = getReviewProgress(review, student)
  const catalogPath = `/chuong-trinh${review.volume.id === 1 ? '' : `?tap=${review.volume.id}`}#curriculum-group-${review.id}`
  const path = (part, task) => reviewActivityPath(review.id, part, task)
  const record = records[activity?.id]
  const { rememberReview } = student
  const next = activities[activities.indexOf(activity) + 1]
  const nextSection = sections[sections.indexOf(section) + 1]
  const heading = useRef(null)
  const lastActivity = useRef(activity?.id)

  useEffect(() => {
    if (!section || !activity || unpublished) return
    rememberReview(review.id, section.id, activity.id)
    if (lastActivity.current !== activity.id) heading.current?.focus()
    lastActivity.current = activity.id
  }, [activity, review.id, section, rememberReview, unpublished])

  if (!activity || unpublished) return <AccessNotice status="upcoming" />

  return <div className="review-page">
    <Button className="lesson-back-link" to={catalogPath} variant="secondary"><ArrowLeft size={16} aria-hidden="true" /> Về chương trình học</Button>
    <PageIntro kicker={`TẬP ${review.volume.id} · ÔN TẬP UNIT ${review.unitIds[0]}–${review.unitIds.at(-1)}`} title={<span lang="en">{review.title}</span>}
      description="Ôn lại kiến thức và luyện bốn kỹ năng. Review không ảnh hưởng đến việc mở Unit tiếp theo." action={<StatusBadge status={status === 'ready' ? 'open' : status} />} />
    <section className="surface review-progress-panel" aria-label="Tiến độ Review">
      <div className="review-progress-copy"><span className="tile-icon tile-icon--blue"><ClipboardList size={22} aria-hidden="true" /></span>
        <div><span className="eyebrow">TIẾN ĐỘ REVIEW</span><h2>{progress.done}/{progress.total} hoạt động đã hoàn thành</h2></div>
        <strong>{progress.percent}%</strong>
      </div>
      <ProgressBar label={`Tiến độ ${review.title}`} value={progress.percent} color={progress.done === progress.total ? 'green' : 'blue'} />
      {student.completedReviews.includes(review.id) && progress.done < progress.total && <p>Lượt ôn tập trước vẫn được ghi nhận. Thanh tiến độ hiển thị các hoạt động mới.</p>}
    </section>
    <nav className="review-sections" aria-label="Các phần của Review">
      {sections.map((item, index) => {
        const part = getReviewProgress(review, student, item)
        return <Link to={path(item.id)} key={item.id} className="surface review-section-link" aria-current={section.id === item.id ? 'page' : undefined}>
          <span className="tile-icon tile-icon--blue">{index ? <Headphones size={21} aria-hidden="true" /> : <Languages size={21} aria-hidden="true" />}</span>
          <span><strong lang="en">{item.title}</strong><small>{item.description}</small></span>
          <span className="review-section-count" aria-label={`${part.done} trên ${part.total} hoạt động hoàn thành`}>{part.done}/{part.total}</span>
        </Link>
      })}
    </nav>
    <div className="review-layout">
      <nav className="surface review-outline" aria-label={`Hoạt động ${section.title}`}>
        <h2><span lang="en">{section.title}</span> · Hoạt động</h2>
        {activities.map(item => {
          const Icon = activityIcons[item.id]
          const complete = records[item.id]?.completed
          return <Link to={path(section.id, item.id)} key={item.id} className="review-outline-link" aria-current={activity.id === item.id ? 'step' : undefined}>
            <Icon size={18} aria-hidden="true" /><span><strong>{item.title}</strong><small>{records[item.id]?.draft !== undefined ? 'Có bản nháp' : modeLabels[item.gradingMode]}</small></span>
            {complete && <span className="review-outline-done"><Check size={15} aria-hidden="true" /><span className="sr-only">Hoàn thành</span></span>}
          </Link>
        })}
      </nav>
      <div className="review-work">
        <section className="surface lesson-activity" aria-labelledby="review-activity-heading">
          <header className="lesson-activity-heading">
            <div><span className="eyebrow">{section.title.toUpperCase()} · {modeLabels[activity.gradingMode].toUpperCase()}</span>
              <h2 id="review-activity-heading" tabIndex={-1} ref={heading}>{activity.title}</h2><p className="activity-instruction">{activity.description}</p></div>
            {record?.completed && <StatusBadge status="done" />}
          </header>
          <ReviewActivity key={activity.id} activity={activity} record={record} student={student}
            update={action => student.updateReview(review.id, activity.id, action)} onExit={() => navigate(catalogPath)} />
        </section>
        <div className="review-navigation">
          <Button variant="secondary" to={catalogPath}>Về chương trình học</Button>
          {(next || nextSection) && <Button to={next ? path(section.id, next.id) : path(nextSection.id)}>
            {next ? `Tiếp theo: ${next.title}` : <>Sang phần <span lang="en">{nextSection.title}</span></>} <ArrowRight size={16} aria-hidden="true" />
          </Button>}
        </div>
        <section className="surface review-source" aria-label="Bài học liên quan">
          <h3>Bài học liên quan</h3><p>Mở bài học gốc của kỹ năng này trong từng Unit.</p>
          <ul>{activity.links.map(link => <li key={link.unit}><Button to={activityPath(link.unit, link.lesson, link.activity)} variant="secondary">
            Unit {link.unit} · <span lang="en">{units[link.unit - 1].title}</span><ArrowRight size={15} aria-hidden="true" />
          </Button></li>)}</ul>
        </section>
      </div>
    </div>
    <p className="sample-notice">{sampleCurriculumNotice}</p>
  </div>
}

export function ReviewAttemptResult({ entry, historyLink }) {
  const { activity, attempt, sectionLabel, lesson, number, exercise, score, record, completed, toActivity } = entry
  return <div className="review-page">
    <PageIntro kicker="KẾT QUẢ ÔN TẬP" title={activity.title}
      description={<>{sectionLabel} · <span lang="en">{lesson.title}</span> · Lần {number} · <time dateTime={attempt.date}>{attemptDateLabel(attempt.date)}</time></>} />
    <section className="surface lesson-activity review-answer-result">
      {exercise ? <>
        <div className="review-score"><div><strong>{formatExerciseScore(score)} / 100</strong>
          <p>Điểm gần nhất: {formatExerciseScore(record.latestScore)} / 100 · Điểm cao nhất: {formatExerciseScore(record.bestScore)} / 100</p>
          <p>{attempt.completed ? 'Hoàn thành' : 'Chưa trả lời đủ câu bắt buộc'} · Kết quả của lượt nộp này</p></div></div>
        <ComprehensionTranscript material={exercise.material} />
        <div className="review-list">{exercise.questions.map((question, index) => <ExerciseQuestionCard review showType key={question.id ?? index} question={question}
          index={index} answer={attempt.answers[index]} heading="h3" />)}</div>
      </> : <>
        <p>{completed ? 'Hoàn thành' : 'Chưa hoàn thành'} · Tự đánh giá, không chấm điểm</p>
        <PracticeSummary activity={activity} response={attempt.response} />
      </>}
      <div className="review-navigation"><Button to={historyLink} variant="secondary">Về lịch sử</Button><Button to={toActivity}>Về hoạt động <ArrowRight size={16} aria-hidden="true" /></Button></div>
    </section>
  </div>
}

function ReviewActivity({ activity, record = {}, student, update, onExit }) {
  if (activity.kind === 'self') return <SelfPractice activity={activity} draft={record.draft} recorded={record} completed={record.completed}
    storageAvailable={student.storageAvailable} onChange={response => update({ type: 'draft', response })}
    onComplete={response => update({ type: 'submit', response })} />
  if (activity.kind === 'learn') return <>
    <div className="activity-content"><LessonContent blocks={activity.blocks} saved={student.saved} toggleWord={student.toggleWord}
      studyDraft={record.study} saveStudy={(index, updateBlock) => update({ type: 'study', index, update: updateBlock })} /></div>
    <div className="activity-confirm"><span>Nghe và đọc lại thành tiếng, sau đó xác nhận lượt luyện.</span>
      {record.completed ? <StatusBadge status="done" /> : <Button onClick={() => update({ type: 'submit' })}><Check size={16} aria-hidden="true" /> Đã luyện phát âm</Button>}</div>
  </>

  const { attempt, draft } = record
  const { questions, material } = attempt?.exerciseSnapshot ?? activity.exercise
  const change = updateDraft => update({ type: 'draft', update: updateDraft })
  if (attempt && !draft) return <div className="review-answer-result">
    <div className="review-score" role="status">
      <div><strong>{formatExerciseScore(attempt.score)} / 100</strong>
        <p>{attempt.correctCount} câu đúng · {attempt.incorrectCount} câu chưa đúng · {attempt.unansweredCount} câu chưa trả lời đủ</p>
        {!attempt.completed && <p>Trả lời đủ các câu bắt buộc trong một lượt nộp để ghi nhận hoàn thành.</p>}</div>
      <div className="review-navigation">
        {!attempt.completed && <Button variant="secondary" onClick={() => change(() => ({
          index: activity.exercise.questions.findIndex((question, index) => question.required !== false && !isAnswered(question, attempt.answers[index])), answers: attempt.answers,
        }))}>Bổ sung câu trả lời</Button>}
        <Button variant="secondary" onClick={() => change(() => ({}))}><RotateCcw size={16} aria-hidden="true" /> Làm lại</Button>
      </div>
    </div>
    <ComprehensionTranscript material={material} />
    <div className="review-list">{questions.map((question, index) => <ExerciseQuestionCard review showType key={index} question={question}
      index={index} answer={attempt.answers[index]} heading="h3" />)}</div>
  </div>
  return <ExerciseSession exercise={activity.exercise} draft={draft} completed={record.completed} storageAvailable={student.storageAvailable}
    onChange={change} onSubmit={answers => update({ type: 'submit', answers })} onExit={() => { change(previous => previous); onExit() }} />
}
