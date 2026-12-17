import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleCheck, ClipboardList, FileQuestion, ListChecks, Target } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { AccessNotice, ActivityCard, ActivityStepMeter, Breadcrumb, Button, EmptyState, LessonCard, PageIntro, ProgressBar, StatusBadge, TextArrow, UnitCover } from './components'
import { activityKey, activityPath, exerciseFor, lessonKey, publishedActivities, publishedLessons, sampleCurriculumNotice, units } from './catalog'
import { ComprehensionReviewLinks } from './comprehension'
import { ExerciseResult, UnitCompletion } from './exercise-result'
import { ExerciseSession } from './exercise-session'
import { activityComplete, canAccess, getActivityProgress, getLessonResumeTarget, getLessonStatus, getTaskDraft, getUnitResumeTarget, getUnitStatus, lessonProgress, unitProgress } from './learning'
import { LessonContent, SelfTask } from './lesson-renderers'
import { PracticeSummary, SelfPractice } from './self-practice.jsx'
import { getSubmittedAttempts } from './student-library'
import { ReviewAttemptResult } from './review'
import { createAttemptId } from './student-data'
import { attemptDateLabel, useStudent } from './store'
import { AssessmentActivity, AssessmentChecklist, LookingBackGuide, ProjectActivity, ProjectSummary } from './unit-wrap-up.jsx'

const unitPath = id => `/chuong-trinh/${id}`
const linkToActivity = (unit, lesson, activity) => activityPath(unit.id, lesson.id, activity.id)

function MissingContent() {
  return <EmptyState page icon={FileQuestion} title="Không tìm thấy nội dung" description="Hãy chọn một bài học hoặc chủ đề trong chương trình." action={<Button to="/chuong-trinh">Về chương trình học</Button>} />
}

function Objectives({ title, items }) {
  return <ActivityCard icon={Target} title={title}>
    <ul className="learning-objectives">{items.map(goal => <li key={goal}>{goal}</li>)}</ul>
  </ActivityCard>
}

export function Unit() {
  const { unitId } = useParams()
  const student = useStudent()
  const unit = units.find(item => String(item.id) === unitId)
  if (!unit) return <MissingContent />
  const status = getUnitStatus(unit, student)
  if (!canAccess(status)) return <AccessNotice status={status} />
  const progress = unitProgress(unit, student)
  const lessons = publishedLessons(unit).filter(lesson => publishedActivities(lesson).length)
  const resume = getUnitResumeTarget(student, unit) ?? (lessons[0] && getLessonResumeTarget(student, unit, lessons[0]))
  return <div className="unit-detail">
    <section className={`unit-detail-hero unit-banner--${unit.color}`} aria-labelledby="unit-detail-title">
      <div className="unit-detail-intro">
        <span className="unit-number">TẬP {unit.volume.id} · UNIT {String(unit.id).padStart(2, '0')}</span>
        <h1 id="unit-detail-title" lang="en">{unit.title}</h1>
        <p>{unit.translation}</p>
        <StatusBadge status={status} />
      </div>
      {unit.illustration
        ? <figure className="unit-detail-picture"><img src={unit.illustration.src} alt={unit.illustration.alt} width="508" height="508" /></figure>
        : <UnitCover unit={unit} />}
    </section>
    {status === 'done' && <UnitCompletion unit={unit} student={student} />}
    <div className="unit-detail-summary">
      <Objectives title="Mục tiêu của Unit" items={unit.objectives} />
      <ActivityCard icon={ListChecks} title="Tiến độ Unit">
        <div className="detail-progress-copy"><span>{progress.done}/{progress.total} hoạt động bắt buộc</span><strong>{progress.percent}%</strong></div>
        <ProgressBar label={`Tiến độ Unit ${unit.id}`} value={progress.percent} color={status === 'done' ? 'green' : 'blue'} />
        {resume && <Button className="unit-detail-continue" to={linkToActivity(unit, resume.lesson, resume.activity)}>
          {status === 'done' ? 'Ôn lại Unit' : 'Tiếp tục học'} <ArrowRight size={17} aria-hidden="true" />
        </Button>}
      </ActivityCard>
    </div>
    <section aria-labelledby="unit-lessons">
      <div className="section-heading">
        <div><h2 id="unit-lessons">Bài học trong Unit</h2><p>Em có thể chọn bài học theo bất kỳ thứ tự nào.</p></div>
        <span className="muted small">{lessons.length} bài học</span>
      </div>
      <div className="unit-detail-lessons">{lessons.map((lesson, index) => {
        const target = getLessonResumeTarget(student, unit, lesson)
        return <LessonCard key={lesson.id} lesson={lesson} number={index + 1} to={linkToActivity(unit, lesson, target.activity)}
          status={getLessonStatus(unit, lesson, student)} progress={lessonProgress(unit, lesson, student)} />
      })}</div>
      <div className="unit-words-link"><TextArrow to={`/tu-vung?unit=${unit.id}`}>Khám phá từ vựng của Unit</TextArrow></div>
    </section>
    <p className="sample-notice">{sampleCurriculumNotice}</p>
  </div>
}

export function Lesson() {
  const { unitId, lessonId } = useParams()
  const student = useStudent()
  const unit = units.find(item => String(item.id) === unitId)
  if (!unit) return <MissingContent />
  const status = getUnitStatus(unit, student)
  if (!canAccess(status)) return <AccessNotice status={status} />
  const lesson = unit.lessons.find(item => item.id === lessonId)
  if (!lesson) return <MissingContent />
  if (!lesson.published || !publishedActivities(lesson).length) return <AccessNotice status="upcoming" />
  return <LessonDetail key={lessonKey(unit.id, lesson.id)} unit={unit} lesson={lesson} student={student} />
}

function ActivityOutline({ unit, lesson, current, student }) {
  const progress = lessonProgress(unit, lesson, student)
  return <ActivityCard icon={ListChecks} title="Hoạt động trong bài">
    <div className="detail-progress-copy"><span>{progress.done}/{progress.total} hoạt động bắt buộc</span><strong>{progress.percent}%</strong></div>
    <ProgressBar value={progress.percent} color={progress.percent === 100 ? 'green' : 'blue'} label="Tiến độ bài học" />
    <ol className="activity-outline">{publishedActivities(lesson).map((activity, index) => {
      const done = activityComplete(student, unit.id, lesson.id, activity)
      return <li key={activity.id}><Link className="activity-outline-link" to={linkToActivity(unit, lesson, activity)} aria-current={current.id === activity.id ? 'step' : undefined}>
        <span className={`activity-outline-number${done ? ' is-done' : ''}`}>{done ? <Check size={15} aria-hidden="true" /> : index + 1}</span>
        <span>{activity.title}{done && <span className="sr-only">, đã hoàn thành</span>}</span>
      </Link></li>
    })}</ol>
  </ActivityCard>
}

function LessonDetail({ unit, lesson, student }) {
  const [params] = useSearchParams()
  const [initialActivity] = useState(() => getLessonResumeTarget(student, unit, lesson).activity)
  const [unitWasComplete] = useState(() => getUnitStatus(unit, student) === 'done')
  const activities = publishedActivities(lesson)
  const lessons = publishedLessons(unit).filter(item => publishedActivities(item).length)
  const requested = lesson.activities.find(item => item.id === params.get('hoat-dong'))
  const activity = requested?.published ? requested : initialActivity
  const done = activityComplete(student, unit.id, lesson.id, activity)
  const { rememberActivity } = student
  const surface = useRef(null)
  const previousActivity = useRef(activity.id)
  const activityIndex = activities.indexOf(activity)
  const lessonIndex = lessons.indexOf(lesson)
  const before = activities[activityIndex - 1]
  const after = activities[activityIndex + 1]
  const previousLesson = lessons[lessonIndex - 1]
  const nextLesson = lessons[lessonIndex + 1]

  useEffect(() => {
    if (requested?.published === false) return
    rememberActivity({ unit: unit.id, lesson: lesson.id, activity: activity.id })
    if (previousActivity.current !== activity.id) {
      previousActivity.current = activity.id
      surface.current?.focus()
    }
  }, [requested, activity.id, lesson.id, unit.id, rememberActivity])

  if (requested?.published === false) return <AccessNotice status="upcoming" />

  function moveToAdjacent(item, otherLesson, previous) {
    if (item) return linkToActivity(unit, lesson, item)
    if (otherLesson) return linkToActivity(unit, otherLesson, publishedActivities(otherLesson).at(previous ? -1 : 0))
    return unitPath(unit.id)
  }

  const isExercise = activity.kind === 'quiz'
  const hasMaterial = Boolean(activity.exercise?.material)
  return <div className={`lesson-detail${isExercise ? ' lesson-detail--exercise' : ''}${hasMaterial ? ' lesson-detail--comprehension' : ''}${activity.practice || activity.revision || activity.project || activity.assessment ? ' lesson-detail--self-practice' : ''}`}>
    {isExercise ? <div className="exercise-breadcrumb"><Breadcrumb label="Đường dẫn bài tập" items={[
      { label: `Unit ${unit.id}`, to: unitPath(unit.id) },
      { label: lesson.title, to: linkToActivity(unit, lesson, activities[0]) },
      { label: 'Bài tập' },
    ]} /></div> : <Button className="lesson-back-link" to={unitPath(unit.id)} variant="secondary"><ArrowLeft size={17} aria-hidden="true" /> Về Unit {unit.id}</Button>}
    <PageIntro kicker={`UNIT ${String(unit.id).padStart(2, '0')} · ${unit.title}`} title={<span lang="en">{lesson.title}</span>}
      description={`Bài ${lessonIndex + 1}/${lessons.length} · ${lesson.skill}`} action={<StatusBadge status={getLessonStatus(unit, lesson, student)} />} />
    {!unitWasComplete && getUnitStatus(unit, student) === 'done' && <UnitCompletion unit={unit} student={student} focus />}
    <div className="lesson-detail-layout">
      <div className="lesson-detail-main">
        <section className="surface lesson-activity" aria-labelledby="lesson-activity-title" key={activity.id}>
          <div className="lesson-activity-heading">
            <div><p className="eyebrow">HOẠT ĐỘNG {activityIndex + 1}/{activities.length}{!activity.required && ' · TỰ CHỌN'}</p><h2 ref={surface} tabIndex={-1} id="lesson-activity-title">{activity.title}</h2></div>
            {done && <StatusBadge status="done" />}
          </div>
          {isExercise
            ? <LessonQuiz unit={unit} lesson={lesson} activity={activity} student={student} done={done} />
            : <ActivityBody unit={unit} lesson={lesson} activity={activity} done={done} student={student} />}
        </section>
        <nav className="lesson-step-controls" aria-label="Điều hướng hoạt động">
          <Button to={moveToAdjacent(before, previousLesson, true)} variant="secondary"><ArrowLeft size={17} aria-hidden="true" />{before ? 'Hoạt động trước' : previousLesson ? 'Bài học trước' : 'Về Unit'}</Button>
          <Button to={moveToAdjacent(after, nextLesson, false)}>{after ? 'Hoạt động tiếp theo' : nextLesson ? 'Bài học tiếp theo' : 'Về Unit'}<ArrowRight size={17} aria-hidden="true" /></Button>
        </nav>
        {lesson.id === 'looking-back' && <ComprehensionReviewLinks units={[unit]} student={student} />}
        <p className="sample-notice">{sampleCurriculumNotice}</p>
      </div>
      <aside className="lesson-detail-side">
        <ActivityOutline unit={unit} lesson={lesson} current={activity} student={student} />
        <Objectives title="Mục tiêu bài học" items={lesson.objectives} />
      </aside>
    </div>
  </div>
}

function resultFor(unit, lesson, activity, values = {}) {
  return {
    id: createAttemptId(),
    date: new Date().toISOString(), unit: unit.id, lesson: lesson.id, activity: activity.id, ...values,
  }
}

function ActivityBody({ unit, lesson, activity, done, student }) {
  const key = activityKey(unit.id, lesson.id, activity.id)
  const recorded = student.attempts.find(result => result.unit === unit.id && result.lesson === lesson.id && result.activity === activity.id)
  const draft = getTaskDraft(student, unit.id, lesson.id, activity)
  const response = draft ?? recorded?.response
  const saveTask = value => student.saveTask(unit.id, lesson.id, activity.id, value)
  const submitTask = response => student.recordAttempt(resultFor(unit, lesson, activity, { response }))
  const confirmStudy = () => student.confirmActivity(unit.id, lesson.id, activity.id)
  if (activity.revision) return <LookingBackGuide unit={unit} revision={activity.revision} student={student} done={done} onConfirm={confirmStudy} />
  if (activity.project) return <ProjectActivity unit={unit} project={activity.project} draft={draft} recorded={recorded?.response}
    done={done} storageAvailable={student.storageAvailable} onChange={saveTask} onComplete={submitTask} />
  if (activity.assessment) return <AssessmentActivity unit={unit} activity={activity} draft={draft} recorded={recorded?.response}
    done={done} storageAvailable={student.storageAvailable} onChange={saveTask} onComplete={submitTask} />
  if (activity.practice) return <SelfPractice activity={activity} draft={draft} recorded={recorded} completed={done} storageAvailable={student.storageAvailable}
    onChange={saveTask} onComplete={submitTask} />
  return <>
    <div className="activity-content"><LessonContent blocks={activity.blocks} saved={student.saved} toggleWord={student.toggleWord}
      studyDraft={student.studyDrafts[key]} saveStudy={(index, update) => student.saveStudy(unit.id, lesson.id, activity.id, index, update)} /></div>
    {activity.kind === 'learn' ? <>
      <ActivityStepMeter progress={getActivityProgress(student, unit, lesson, activity)} label="Tiến độ hoạt động" completed={done}>
        {done ? '1/1 xác nhận đã lưu' : '0/1 xác nhận đã lưu'}
      </ActivityStepMeter>
      <div className="activity-confirm">
        <span>Đọc hoặc nghe xong, em hãy xác nhận để lưu tiến độ.</span>
        {done ? <StatusBadge status="done" /> : <Button onClick={confirmStudy}><Check size={17} aria-hidden="true" /> Đã học xong</Button>}
      </div>
    </> : <SelfTask activity={activity} response={response} done={done} onChange={saveTask} onComplete={() => submitTask(response)} />}
  </>
}

function LessonQuiz({ unit, lesson, activity, student, done }) {
  const navigate = useNavigate()
  const key = activityKey(unit.id, lesson.id, activity.id)
  const update = change => student.saveDraft(unit.id, lesson.id, activity.id, change)
  function submit(answers) {
    const result = resultFor(unit, lesson, activity, { answers })
    student.recordAttempt(result)
    navigate(`/lich-su/${result.id}`)
  }
  return <ExerciseSession exercise={exerciseFor(unit, lesson.id, activity)} draft={student.drafts[key]} completed={done}
    storageAvailable={student.storageAvailable} onChange={update} onSubmit={submit}
    onExit={() => { update(current => current); navigate(unitPath(unit.id)) }} />
}

export function Result() {
  const { attemptId } = useParams()
  const { state } = useLocation()
  const student = useStudent()
  const entry = getSubmittedAttempts(student.attempts, student.reviewAttempts).find(item => item.attempt.id === attemptId)
  if (!entry) return <EmptyState page icon={ClipboardList} title="Không tìm thấy kết quả" description="Hãy mở lịch sử để xem những lần làm bài đã lưu." action={<Button to="/lich-su">Về lịch sử làm bài</Button>} />
  const { attempt, unit, lesson, activity, number: attemptNumber, completed } = entry
  const historical = typeof state?.historySearch === 'string'
  const historyLink = { pathname: '/lich-su', search: historical ? state.historySearch : '' }
  if (entry.review) return <ReviewAttemptResult entry={entry} historyLink={historyLink} />
  if (activity.kind === 'quiz') return <ExerciseResult key={attempt.id} attempt={attempt} attemptNumber={attemptNumber}
    unit={unit} lesson={lesson} activity={activity} student={student} historical={historical} historyLink={historyLink} />
  const when = `Unit ${unit.id} · ${lesson.title} · ${attemptNumber ? `Lần ${attemptNumber} · ` : ''}${attemptDateLabel(attempt.date)}`
  const activityLink = linkToActivity(unit, lesson, activity)
  return <>
    <PageIntro title={activity.title} description={when} />
    {attempt.finishedUnit && <UnitCompletion unit={unit} student={student} focus />}
    <div className="result-panel surface">
      <span className="tile-icon tile-icon--green"><CircleCheck size={27} /></span>
      <h2>{completed ? 'Em đã hoàn thành hoạt động!' : 'Lượt này chưa hoàn thành hoạt động'}</h2>
      <p>Hoạt động này được tự đánh giá, không chấm điểm.</p>
      {!activity.practice && !activity.project && typeof attempt.response === 'string' && <p className="self-result-response" lang="en">{attempt.response}</p>}
      {activity.task === 'check' && !activity.assessment && attempt.response && <ul className="self-result-response">{activity.statements.map((statement, i) =>
        <li key={statement}><span lang="en">{statement}</span> · {attempt.response[i] === 'yes' ? 'Em làm được' : attempt.response[i] === 'practice' ? 'Cần luyện thêm' : 'Chưa chọn'}</li>)}</ul>}
      <div className="result-actions"><Button variant="secondary" to={historyLink}>Về lịch sử</Button><Button to={activityLink}>Về hoạt động <ArrowRight size={17} /></Button></div>
    </div>
    {activity.practice && <div className="practice-history"><PracticeSummary activity={activity} response={attempt.response} /></div>}
    {activity.project && <div className="practice-history"><ProjectSummary project={activity.project} response={attempt.response} showChecklist /></div>}
    {activity.assessment && attempt.response && <div className="practice-history"><AssessmentChecklist unit={unit} activity={activity} choices={attempt.response} readOnly /></div>}
  </>
}
