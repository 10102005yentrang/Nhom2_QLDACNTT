import { useEffect, useId, useRef } from 'react'
import { ArrowRight, BookOpen, Check, CircleCheck, ClipboardList, History, Minus, RotateCcw, Sparkles, Trophy } from 'lucide-react'
import { useNavigate } from 'react-router'
import { activityKey, activityPath, exerciseFor, lessonPath, publishedActivities, publishedLessons, units } from './catalog'
import { Button, ProgressBar, StatusBadge } from './components'
import { ComprehensionTranscript } from './comprehension'
import { attemptSummary, formatExerciseScore, isAnswered } from './exercise-engine'
import { ExerciseQuestionCard } from './exercise-question'
import { getExerciseRecord, getNextUnlockedUnit, lessonComplete, unitProgress } from './learning'
import { attemptDateLabel } from './store'

const unitPath = unit => `/chuong-trinh/${unit.id}`

export function UnitCompletion({ unit, student, focus = false }) {
  const nextUnit = getNextUnlockedUnit(unit, student)
  const following = units.find(item => item.id === unit.id + 1)
  const upcoming = following && !following.volume.published ? following : null
  const lessons = publishedLessons(unit)
  const completedLessons = lessons.filter(lesson => lessonComplete(student, unit, lesson)).length
  const progress = unitProgress(unit, student)
  const titleId = useId()
  const heading = useRef(null)

  useEffect(() => {
    if (!focus) return
    const frame = requestAnimationFrame(() => heading.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [focus])

  return <section className="unit-milestone" aria-labelledby={titleId}>
    <header className="unit-milestone-header">
      <span className="tile-icon" aria-hidden="true"><CircleCheck size={29} /></span>
      <div><span className="eyebrow">HOÀN THÀNH UNIT · {progress.percent}%</span>
        <h2 id={titleId} ref={heading} tabIndex={-1}>Chúc mừng em đã hoàn thành Unit {unit.id}!</h2>
        <p>Em đã hoàn thành tất cả hoạt động bắt buộc của <span lang="en">{unit.title}</span>.</p></div>
    </header>
    <dl className="unit-milestone-counts">
      <div><dt>Bài học đã hoàn thành</dt><dd>{completedLessons}/{lessons.length}</dd></div>
      <div><dt>Hoạt động bắt buộc đã hoàn thành</dt><dd>{progress.done}/{progress.total}</dd></div>
    </dl>
    <div className="unit-milestone-next">
      {nextUnit ? <p><strong>Unit {nextUnit.id} · <span lang="en">{nextUnit.title}</span></strong> <StatusBadge status="open" /></p>
        : upcoming ? <p><strong>Unit {upcoming.id} · <span lang="en">{upcoming.title}</span></strong> <StatusBadge status="upcoming" /></p>
          : <p>Em đã hoàn thành tất cả các Unit hiện có.</p>}
      <div className="unit-milestone-actions">
        <Button to="/chuong-trinh" variant="secondary">Về chương trình học</Button>
        {nextUnit && <Button to={unitPath(nextUnit)}>Tiếp tục Unit tiếp theo <ArrowRight size={16} aria-hidden="true" /></Button>}
      </div>
    </div>
  </section>
}

function OutcomeCounts({ summary }) {
  const entries = [
    { label: 'Câu đúng', value: summary.correctCount, tone: 'correct', Icon: Check },
    { label: 'Câu chưa đúng', value: summary.incorrectCount, tone: 'practice', Icon: BookOpen },
    { label: 'Câu chưa trả lời đủ', value: summary.unansweredCount, tone: 'unanswered', Icon: Minus },
  ]
  return <dl className="result-counts">{entries.map(({ label, value, tone, Icon }) =>
    <div key={label} className={`result-count result-count--${tone}`}>
      <dt><Icon size={15} aria-hidden="true" /> {label}</dt><dd>{value}</dd>
    </div>)}</dl>
}

export function ExerciseResult({ attempt, attemptNumber, unit, lesson, activity, student, historical, historyLink = '/lich-su' }) {
  const navigate = useNavigate()
  const heading = useRef(null)
  const exercise = exerciseFor(unit, lesson.id, activity, attempt)
  const summary = attemptSummary(exercise, attempt)
  const record = getExerciseRecord(student, unit, lesson.id, activity)
  const exerciseLink = activityPath(unit.id, lesson.id, activity.id)
  const lessonLink = activityPath(unit.id, lesson.id, publishedActivities(lesson)[0].id)
  const nextUnit = getNextUnlockedUnit(unit, student)
  const lessons = publishedLessons(unit).filter(item => publishedActivities(item).length)
  const followingLesson = lessons[lessons.indexOf(lesson) + 1]
  const pendingLesson = !nextUnit && lessons.find(item => item !== lesson && !lessonComplete(student, unit, item))
  const nextLesson = !attempt.finishedUnit && (followingLesson || pendingLesson)
  const nextLink = nextLesson ? lessonPath(unit.id, nextLesson.id) : nextUnit ? unitPath(nextUnit) : '/chuong-trinh'
  const score = formatExerciseScore(summary.score)

  useEffect(() => { if (!attempt.finishedUnit) heading.current?.focus({ preventScroll: true }) }, [attempt.id, attempt.finishedUnit])

  function retry() {
    student.saveDraft(unit.id, lesson.id, activity.id, () => ({ index: 0, answers: [] }))
    navigate(exerciseLink)
  }

  function fillSkippedAnswers() {
    const key = activityKey(unit.id, lesson.id, activity.id)
    if (!student.drafts[key]) {
      const index = Math.max(0, exercise.questions.findIndex((question, i) => question.required !== false && !isAnswered(question, attempt.answers[i])))
      student.saveDraft(unit.id, lesson.id, activity.id, () => ({ index, answers: attempt.answers }))
    }
    navigate(exerciseLink)
  }

  return <div className="exercise-result">
    <header className="exercise-result-heading">
      <span className="eyebrow">KẾT QUẢ BÀI TẬP</span>
      <h1 ref={heading} tabIndex={-1}>{activity.title}</h1>
      <p>Unit {unit.id} · <span lang="en">{lesson.title}</span> · {attemptNumber ? `Lần ${attemptNumber} · ` : ''}<time dateTime={attempt.date}>{attemptDateLabel(attempt.date)}</time></p>
    </header>
    {attempt.finishedUnit && <UnitCompletion unit={unit} student={student} focus />}
    <section className="surface exercise-result-summary" aria-label="Tổng kết bài làm">
      <div className="result-score-block">
        <span className="result-score-icon"><Sparkles size={23} aria-hidden="true" /></span>
        <span className="eyebrow">ĐIỂM LẦN NÀY</span>
        <strong>{score}<span> / 100</span></strong>
      </div>
      <div className="result-summary-main">
        <h2>Em đã nộp bài!</h2>
        <p>{historical ? 'Đây là câu trả lời và kết quả của lượt nộp này.' : summary.unansweredCount ? 'Em có thể xem lại các câu bên dưới và luyện thêm khi sẵn sàng.' : 'Mỗi lần luyện tập giúp em ghi nhớ tốt hơn. Cùng xem lại câu trả lời nhé!'}</p>
        <OutcomeCounts summary={summary} />
        <dl className="result-score-record">
          <div><dt>Điểm gần nhất</dt><dd>{formatExerciseScore(record.latestScore)} / 100</dd></div>
          <div><dt><Trophy size={15} aria-hidden="true" /> Điểm cao nhất</dt><dd>{formatExerciseScore(record.bestScore)} / 100</dd></div>
        </dl>
      </div>
      <div className="result-activity-progress">
        <div><h3>Tiến độ hoàn thành hoạt động</h3><strong>{record.completionPercent}%</strong>
          {record.completed ? <StatusBadge status="done" /> : <span className="badge badge--learning">Đang luyện tập</span>}</div>
        <ProgressBar value={record.completionPercent} color={record.completed ? 'green' : 'blue'} label="Tiến độ hoàn thành hoạt động" />
        {record.completed ? <p>Kết quả hoàn thành được giữ khi em làm lại.</p> : <p>Trả lời đủ các câu bắt buộc trong một lượt nộp để hoàn thành.</p>}
        {!historical && !summary.completed && <button className="result-supplement" type="button" onClick={fillSkippedAnswers}>Bổ sung câu trả lời <ArrowRight size={15} aria-hidden="true" /></button>}
      </div>
    </section>
    <nav className="surface exercise-result-actions" aria-label="Điều hướng sau bài tập">
      {historical ? <Button variant="secondary" to={exerciseLink}><RotateCcw size={16} aria-hidden="true" /> Mở bài luyện tập</Button>
        : <Button variant="secondary" onClick={retry}><RotateCcw size={16} aria-hidden="true" /> Làm lại bài</Button>}
      <Button variant="secondary" to={lessonLink}><BookOpen size={16} aria-hidden="true" /> Về bài học</Button>
      <Button variant="secondary" to={historyLink}><History size={16} aria-hidden="true" /> Xem lịch sử</Button>
      <Button to={nextLink}>Bài tiếp theo <ArrowRight size={17} aria-hidden="true" /></Button>
    </nav>
    <ComprehensionTranscript material={exercise.material} />
    <section className="result-answer-review" aria-labelledby="result-review-title">
      <div className="review-heading"><ClipboardList size={22} aria-hidden="true" /><h2 id="result-review-title">Xem lại câu trả lời</h2></div>
      <div className="review-list">{exercise.questions.map((question, index) =>
        <ExerciseQuestionCard key={question.id ?? index} question={question} index={index} answer={attempt.answers?.[index]} heading="h3" review showType />)}</div>
    </section>
  </div>
}
