import { activityKey, activityPath, exerciseFor, lessonKey, publishedActivities, publishedLessons, publishedUnits, quiz, reviewActivityPath, reviews, units } from './catalog.js'
import { attemptSummary, draftFor, exerciseProgress, gradeExercise } from './exercise-engine.js'
import { practiceDraft, practiceReady, reflectionProgress, reflectionReady } from './self-practice.js'
import { projectDraft } from './unit-wrap-up.js'

export const emptyLearning = { attempts: [], reviewAttempts: [], drafts: {}, positions: [], reviewPosition: null, completedReviews: [], reviewActivities: {}, confirmedActivities: [], taskDrafts: {}, studyDrafts: {} }
export const percentage = (count, total) => !total ? 0 : count >= total ? 100 : Math.min(99, Math.round(count / total * 100))
const progressCounts = (done, total) => ({ done, total, percent: percentage(done, total) })
export const resultActivity = result => units[result.unit - 1]?.lessons.find(lesson => lesson.id === result.lesson)?.activities.find(activity => activity.id === (result.activity ?? quiz.id))
const isActivityAttempt = (attempt, unitId, lessonId, activityId) => attempt.unit === unitId && attempt.lesson === lessonId && (attempt.activity ?? quiz.id) === activityId
const hasConfirmation = (student, unitId, lessonId, activity) => student.confirmedActivities.includes(activityKey(unitId, lessonId, activity.id))

export function selfAttemptComplete(activity, { response }) {
  // Older self-activities recorded completion without a structured response.
  if (activity.practice && response && typeof response === 'object') return practiceReady(activity, response)
  if (activity.task === 'check' && response != null) return reflectionReady(activity.statements, response)
  // A saved project was already confirmed before its notes and checklist were stored.
  return true
}

export function activityComplete(student, unitId, lessonId, activity) {
  if (activity.published === false) return false
  if (activity.kind === 'learn') return hasConfirmation(student, unitId, lessonId, activity)
  if (activity.acceptLegacyConfirmation && hasConfirmation(student, unitId, lessonId, activity)) return true
  return student.attempts.some(result => {
    if (!isActivityAttempt(result, unitId, lessonId, activity.id)) return false
    if (activity.kind === 'self') return selfAttemptComplete(activity, result)
    return exerciseProgress(exerciseFor(units[unitId - 1], lessonId, activity, result).questions, result.answers).allRequiredAnswered
  })
}

export function selfTaskProgress(activity, response, completed) {
  const checklist = activity.practice ? reflectionProgress(activity.practice.checklist, practiceDraft(activity, response).checklist)
    : activity.task === 'check' ? reflectionProgress(activity.statements, response?.choices ?? response) : { done: 0, total: 1 }
  return progressCounts(completed ? checklist.total : checklist.done, checklist.total)
}

function activitySteps(activity, { draft, submitted, completed, exercise }) {
  if (activity.kind === 'quiz') {
    const { requiredAnswered, requiredTotal } = exerciseProgress(exercise.questions, draft?.answers ?? submitted?.answers)
    return progressCounts(draft === undefined && completed ? requiredTotal : requiredAnswered, requiredTotal)
  }
  if (activity.kind === 'self') return selfTaskProgress(activity, draft ?? submitted?.response, completed && draft === undefined)
  return progressCounts(Number(completed), 1)
}

export function getActivityProgress(student, unit, lesson, activity) {
  const completed = activityComplete(student, unit.id, lesson.id, activity)
  const key = activityKey(unit.id, lesson.id, activity.id)
  const draft = activity.kind === 'quiz' ? student.drafts[key] : activity.kind === 'self' ? getTaskDraft(student, unit.id, lesson.id, activity) : undefined
  const submitted = student.attempts.find(result => isActivityAttempt(result, unit.id, lesson.id, activity.id))
  const exercise = activity.kind === 'quiz' ? exerciseFor(unit, lesson.id, activity, draft === undefined ? submitted : undefined) : undefined
  return { ...activitySteps(activity, { draft, submitted, completed, exercise }), draft, completed, submitted: Boolean(submitted) }
}

export function getExerciseRecord(student, unit, lessonId, activity) {
  let latest, bestScore = 0, completionPercent = 0
  let completed = Boolean(activity.acceptLegacyConfirmation && hasConfirmation(student, unit.id, lessonId, activity))
  for (const attempt of student.attempts) {
    if (!isActivityAttempt(attempt, unit.id, lessonId, activity.id)) continue
    const exercise = exerciseFor(unit, lessonId, activity, attempt)
    const summary = attemptSummary(exercise, attempt)
    const { allRequiredAnswered, requiredAnswered, requiredTotal } = exerciseProgress(exercise.questions, attempt.answers)
    if (!latest || Date.parse(attempt.date) > Date.parse(latest.date)) latest = { date: attempt.date, score: summary.score }
    bestScore = Math.max(bestScore, summary.score)
    completed ||= allRequiredAnswered
    completionPercent = Math.max(completionPercent, percentage(requiredAnswered, requiredTotal))
  }
  return { latestScore: latest?.score ?? 0, bestScore, completed, completionPercent: completed ? 100 : completionPercent }
}

export function lessonProgress(unit, lesson, student) {
  const required = publishedActivities(lesson).filter(activity => activity.required)
  const done = required.filter(activity => activityComplete(student, unit.id, lesson.id, activity)).length
  return progressCounts(done, required.length)
}

export const lessonComplete = (student, unit, lesson) => {
  const { done, total } = lessonProgress(unit, lesson, student)
  return total > 0 && done === total
}

export function getLessonStatus(unit, lesson, student) {
  const { done, total } = lessonProgress(unit, lesson, student)
  if (total > 0 && done === total) return 'done'
  return done || student.positions.some(position => position.unit === unit.id && position.lesson === lesson.id) ? 'learning' : 'ready'
}

export function unitProgress(unit, student) {
  const required = publishedLessons(unit).flatMap(lesson => publishedActivities(lesson).filter(activity => activity.required).map(activity => ({ lesson, activity })))
  const done = required.filter(({ lesson, activity }) => activityComplete(student, unit.id, lesson.id, activity)).length
  return progressCounts(done, required.length)
}

export function volumeProgress(volume, student) {
  if (!volume.published) return progressCounts(0, 0)
  const { done, total } = publishedUnits.filter(unit => unit.volume.id === volume.id).reduce((counts, unit) => {
    const progress = unitProgress(unit, student)
    return { done: counts.done + (canAccess(getUnitStatus(unit, student)) ? progress.done : 0), total: counts.total + progress.total }
  }, { done: 0, total: 0 })
  return progressCounts(done, total)
}

export const canAccess = status => status === 'ready' || status === 'learning' || status === 'done'

export function getUnitStatus(unit, student) {
  if (!unit?.published) return 'upcoming'
  if (units.slice(0, unit.id - 1).some(previous => {
    const { done, total } = unitProgress(previous, student)
    return !previous.published || !total || done !== total
  })) return 'locked'
  const { done, total } = unitProgress(unit, student)
  if (total > 0 && done === total) return 'done'
  if (done || student.positions.some(position => position.unit === unit.id) || unit.lessons.some(lesson => activityWithDraft(student, unit, lesson))) return 'learning'
  return 'ready'
}

export function getNextUnlockedUnit(unit, student) {
  const next = publishedUnits.find(item => item.id > unit.id)
  return next && canAccess(getUnitStatus(next, student)) ? next : undefined
}

export function getReviewStatus(review, student) {
  if (!review.published) return 'upcoming'
  if (review.prerequisites.some(id => getUnitStatus(units[id - 1], student) !== 'done')) return 'locked'
  const { total, done } = getReviewProgress(review, student)
  if ((total && done === total) || student.completedReviews.includes(review.id)) return 'done'
  return Object.keys(student.reviewActivities[review.id] ?? {}).length ? 'learning' : 'ready'
}

export function getReviewProgress(review, student, section) {
  const activities = section ? publishedActivities(section) : review.sections.filter(entry => entry.published).flatMap(publishedActivities)
  const records = student.reviewActivities[review.id]
  const done = activities.filter(activity => records?.[activity.id]?.completed).length
  return progressCounts(done, activities.length)
}

export function getReviewActivityProgress(student, review, activity) {
  const { completed = false, draft, attempt: submitted } = student.reviewActivities[review.id]?.[activity.id] ?? {}
  return { ...activitySteps(activity, { draft, submitted, completed, exercise: activity.exercise }), draft, completed, submitted: Boolean(submitted) }
}

export function visitReviewActivity(student, reviewId, sectionId, activityId) {
  const review = reviews.find(item => item.id === reviewId)
  if (!review || !canAccess(getReviewStatus(review, student))) return student
  if (!review.sections.find(section => section.published && section.id === sectionId)?.activities.some(activity => activity.published && activity.id === activityId)) return student
  const current = student.reviewPosition
  if (current?.review === reviewId && current.section === sectionId && current.activity === activityId) return student
  return { ...student, reviewPosition: { review: reviewId, section: sectionId, activity: activityId } }
}

export function updateReviewActivity(student, reviewId, activityId, action) {
  const review = reviews.find(item => item.id === reviewId)
  if (!review || !canAccess(getReviewStatus(review, student))) return student
  const section = review.sections.find(item => item.published && item.activities.some(activity => activity.published && activity.id === activityId))
  const activity = section?.activities.find(item => item.id === activityId)
  if (!activity) return student
  const records = student.reviewActivities[reviewId] ?? {}
  const record = records[activityId] ?? {}
  let next, submitted
  function reviewAttempt(values) {
    return {
      id: action.id ?? `${activity.uid.replaceAll('/', '-')}-${student.reviewAttempts?.length ?? 0}`,
      date: action.date ?? new Date().toISOString(),
      review: reviewId, section: section.id, activity: activityId, ...values,
    }
  }
  if (activity.kind === 'quiz') {
    const { questions, scoring } = activity.exercise
    if (action.type === 'draft') {
      next = { ...record, draft: draftFor(questions, action.update(draftFor(questions, record.draft))) }
    } else if (action.type === 'submit') {
      const answers = submittedAnswers(questions, action.answers)
      if (!answers) return student
      submitted = reviewAttempt({ answers, exerciseSnapshot: structuredClone(activity.exercise), ...gradeExercise(questions, answers, scoring) })
      next = { attempt: submitted, completed: Boolean(record.completed || submitted.completed) }
    }
  } else if (activity.kind === 'self') {
    if (action.type === 'draft') next = { ...record, draft: practiceDraft(activity, action.response) }
    else if (action.type === 'submit' && practiceReady(activity, action.response)) {
      const response = practiceDraft(activity, action.response)
      submitted = reviewAttempt({ response })
      next = { completed: true, response }
    }
  } else if (activity.kind === 'learn') {
    if (action.type === 'study' && activity.blocks[action.index]) {
      const study = record.study ?? {}
      next = { ...record, study: { ...study, [action.index]: action.update(study[action.index] ?? {}) } }
    } else if (action.type === 'submit') next = { ...record, completed: true }
  }
  if (!next || (submitted && student.reviewAttempts?.some(attempt => attempt.id === submitted.id))) return student
  return { ...student, ...(submitted && { reviewAttempts: [submitted, ...(student.reviewAttempts ?? [])] }),
    reviewActivities: { ...student.reviewActivities, [reviewId]: { ...records, [activityId]: next } } }
}

export function visitActivity(student, position) {
  const unit = units[position.unit - 1]
  const activity = unit?.lessons.find(lesson => lesson.id === position.lesson)?.activities.find(item => item.id === position.activity)
  if (!activity?.published || !canAccess(getUnitStatus(unit, student))) return student
  const [latest] = student.positions
  if (!student.reviewPosition && latest?.unit === position.unit && latest.lesson === position.lesson && latest.activity === position.activity) return student
  return { ...student, reviewPosition: null, positions: [position, ...student.positions.filter(item => item.unit !== position.unit || item.lesson !== position.lesson)] }
}

export function migrateExerciseDrafts(drafts) {
  const migrated = {}
  for (const [key, draft] of Object.entries(drafts ?? {})) {
    if (!draft) continue
    const [unitId, lesson, activityId] = key.split('/')
    const unit = units[Number(unitId) - 1]
    const activity = unit?.lessons.find(item => item.id === lesson)?.activities.find(item => item.id === (activityId ?? quiz.id))
    if (!activity?.published || activity.kind !== 'quiz') continue
    const fullKey = activityKey(unit.id, lesson, activity.id)
    if (!activityId && drafts[fullKey]) continue
    const answers = Array.isArray(draft.answers) ? [...draft.answers] : []
    if (!activityId && Number.isInteger(draft.index) && draft.index >= 0 && draft.index < exerciseFor(unit, lesson, activity).questions.length && draft.choice != null) answers[draft.index] = draft.choice
    migrated[fullKey] = draftFor(exerciseFor(unit, lesson, activity).questions, { index: draft.index, answers })
  }
  return migrated
}

export function updateExerciseDraft(student, unit, lesson, activityId, update) {
  const item = units[unit - 1]
  const activity = item?.lessons.find(entry => entry.id === lesson)?.activities.find(entry => entry.id === activityId)
  if (!activity?.published || activity.kind !== 'quiz' || !canAccess(getUnitStatus(item, student))) return student
  const key = activityKey(unit, lesson, activityId)
  const { questions } = exerciseFor(item, lesson, activity)
  const draft = update(draftFor(questions, student.drafts[key]))
  return {
    ...visitActivity(student, { unit, lesson, activity: activityId }),
    drafts: { ...student.drafts, [key]: draftFor(questions, draft) },
  }
}

export function getTaskDraft(student, unit, lesson, activity) {
  const draft = student.taskDrafts[activityKey(unit, lesson, activity.id)]
  // Old self-tasks kept their submitted response in the draft map.
  if (((activity.practice || activity.project) && typeof draft === 'string') || (activity.assessment && draft && !draft.choices)) {
    const attempt = student.attempts.find(attempt => isActivityAttempt(attempt, unit, lesson, activity.id))
    if (attempt && (activity.assessment || attempt.response === draft)) return undefined
  }
  return draft
}

export function updateTaskDraft(student, unit, lesson, activityId, response) {
  const item = units[unit - 1]
  const activity = item?.lessons.find(entry => entry.id === lesson)?.activities.find(entry => entry.id === activityId)
  if (!activity?.published || activity.kind !== 'self' || !canAccess(getUnitStatus(item, student)) || (!supportsTaskResume(activity) && activityComplete(student, unit, lesson, activity))) return student
  return {
    ...visitActivity(student, { unit, lesson, activity: activityId }),
    taskDrafts: { ...student.taskDrafts, [activityKey(unit, lesson, activityId)]: activity.practice ? practiceDraft(activity, response)
      : activity.project ? projectDraft(activity.project, response) : activity.assessment ? { choices: response } : response },
  }
}

export function updateStudyDraft(student, unitId, lessonId, activityId, index, update) {
  const unit = units[unitId - 1]
  const activity = unit?.lessons.find(lesson => lesson.id === lessonId)?.activities.find(item => item.id === activityId)
  const block = activity?.blocks[index]
  if (!activity?.published || activity.kind !== 'learn' || !['vocabulary', 'pronunciation', 'grammar'].includes(block?.type) || !canAccess(getUnitStatus(unit, student))) return student
  const key = activityKey(unitId, lessonId, activityId)
  const draft = student.studyDrafts[key] ?? {}
  return { ...student, studyDrafts: { ...student.studyDrafts, [key]: { ...draft, [index]: update(draft[index] ?? {}) } } }
}

export function confirmLearningActivity(student, unitId, lessonId, activityId) {
  const unit = units[unitId - 1]
  const lesson = unit?.lessons.find(item => item.id === lessonId)
  const activity = lesson?.activities.find(item => item.id === activityId)
  if (!activity?.published || activity.kind !== 'learn' || !canAccess(getUnitStatus(unit, student)) || activityComplete(student, unitId, lessonId, activity)) return student
  return advancePosition({
    ...student,
    confirmedActivities: [...student.confirmedActivities, activityKey(unitId, lessonId, activityId)],
  }, unit, lesson)
}

export const taskReady = (activity, response) => {
  if (activity.practice) return practiceReady(activity, response)
  if (activity.project) return response?.confirmed === true
  if (activity.task === 'write') return typeof response === 'string' && Boolean(response.trim())
  if (activity.task === 'check') return reflectionReady(activity.statements, response)
  return true
}

function submittedAnswers(questions, answers) {
  if (!Array.isArray(answers) || answers.length !== questions.length) return null
  const normalized = draftFor(questions, { answers }).answers
  return normalized.some((answer, index) => answer === null && answers[index] != null) ? null : normalized
}

export function saveLearningResult(student, result) {
  const { unit, lesson } = result
  const item = units[unit - 1]
  const lessonItem = item?.lessons.find(entry => entry.id === lesson)
  const activity = resultActivity(result)
  const previousUnitStatus = getUnitStatus(item, student)
  if (!activity?.published || activity.kind === 'learn' || !canAccess(previousUnitStatus)) return student
  if (student.attempts.some(item => item.id === result.id)) return student
  if (activity.kind === 'self' && (!taskReady(activity, result.response) || (!supportsTaskResume(activity) && activityComplete(student, unit, lesson, activity)))) return student

  let { drafts, taskDrafts } = student
  if (activity.kind === 'quiz') {
    const exercise = exerciseFor(item, lesson, activity)
    const { questions, scoring } = exercise
    const answers = submittedAnswers(questions, result.answers)
    if (!answers) return student
    result = { ...result, answers, exerciseSnapshot: structuredClone(exercise), ...gradeExercise(questions, answers, scoring) }
    drafts = { ...drafts }
    delete drafts[activityKey(unit, lesson, activity.id)]
  } else {
    const { id, date } = result
    const response = activity.practice ? practiceDraft(activity, result.response) : activity.project ? projectDraft(activity.project, result.response)
      : activity.statements ? Object.fromEntries(activity.statements.map((_, index) => [index, result.response[index]])) : result.response
    result = { id, date, unit, lesson, activity: activity.id, response }
    taskDrafts = { ...taskDrafts }
    delete taskDrafts[activityKey(unit, lesson, activity.id)]
  }
  const next = { ...student, attempts: [{ ...result, finishedUnit: false }, ...student.attempts], drafts, taskDrafts }
  if (activity.required && previousUnitStatus !== 'done' && getUnitStatus(item, next) === 'done') next.attempts[0].finishedUnit = true
  return advancePosition(next, item, lessonItem)
}

const supportsTaskResume = activity => activity.practice || activity.project || activity.assessment

function activityWithDraft(student, unit, lesson, preferredId) {
  const hasDraft = activity => activity.kind === 'quiz' ? student.drafts[activityKey(unit.id, lesson.id, activity.id)]
    : supportsTaskResume(activity) && getTaskDraft(student, unit.id, lesson.id, activity) !== undefined
  const activities = publishedActivities(lesson)
  return activities.find(item => item.id === preferredId && hasDraft(item)) || activities.find(hasDraft)
}

function nextRequiredActivity(student, unit, lesson) {
  return publishedActivities(lesson).find(item => item.required && !activityComplete(student, unit.id, lesson.id, item))
}

function advancePosition(student, unit, lesson) {
  const next = activityWithDraft(student, unit, lesson) || nextRequiredActivity(student, unit, lesson)
  if (next) return visitActivity(student, { unit: unit.id, lesson: lesson.id, activity: next.id })
  return { ...student, positions: student.positions.filter(item => item.unit !== unit.id || item.lesson !== lesson.id) }
}

export function getLearningOverview(student) {
  const accessible = publishedUnits.filter(unit => canAccess(getUnitStatus(unit, student)))
  const unlockedUnit = accessible.find(unit => {
    const status = getUnitStatus(unit, student)
    return status === 'ready' || status === 'learning'
  })
  const completedLessons = accessible.reduce((sum, unit) => sum + publishedLessons(unit).filter(lesson => lessonComplete(student, unit, lesson)).length, 0)
  const activities = publishedUnits.flatMap(unit => publishedLessons(unit).flatMap(lesson => publishedActivities(lesson).map(activity => ({ unit, lesson, activity }))))
  const accessibleIds = new Set(accessible.map(unit => unit.id))
  const completedActivities = activities.filter(({ unit, lesson, activity }) => accessibleIds.has(unit.id) && activityComplete(student, unit.id, lesson.id, activity))
  const requiredTotal = activities.filter(({ activity }) => activity.required).length
  const requiredDone = completedActivities.filter(({ activity }) => activity.required).length
  return {
    unlockedUnit,
    completedUnits: accessible.filter(unit => getUnitStatus(unit, student) === 'done').length,
    completedLessons,
    completedActivities: completedActivities.length,
    totalActivities: activities.length,
    requiredDone,
    requiredTotal,
    percent: percentage(requiredDone, requiredTotal),
  }
}

function resumeTarget(student, unit, lesson, activity) {
  return { unit, lesson, activity, ...getActivityProgress(student, unit, lesson, activity) }
}

export function getLessonResumeTarget(student, unit, lesson) {
  const recent = student.positions.find(item => item.unit === unit.id && item.lesson === lesson.id)
  const activity = activityWithDraft(student, unit, lesson, recent?.activity)
    || publishedActivities(lesson).find(item => item.id === recent?.activity && !activityComplete(student, unit.id, lesson.id, item))
    || nextRequiredActivity(student, unit, lesson)
    || publishedActivities(lesson)[0]
  return activity ? resumeTarget(student, unit, lesson, activity) : null
}

function resolveResume(student, unlockedUnit, positions) {
  for (const position of positions) {
    const unit = units.find(item => item.id === position.unit)
    if (!unit || !canAccess(getUnitStatus(unit, student))) continue
    const lesson = publishedLessons(unit).find(item => item.id === position.lesson)
    if (!lesson || (lessonComplete(student, unit, lesson) && !activityWithDraft(student, unit, lesson))) continue
    const target = getLessonResumeTarget(student, unit, lesson)
    if (target) return target
  }
  const lesson = unlockedUnit && publishedLessons(unlockedUnit).find(item => publishedActivities(item).length && !lessonComplete(student, unlockedUnit, item))
  if (!lesson) return null
  return getLessonResumeTarget(student, unlockedUnit, lesson)
}

export const getResumeTarget = (student, unlockedUnit) => resolveResume(student, unlockedUnit, student.positions)
export const getUnitResumeTarget = (student, unit) => resolveResume(student, unit, student.positions.filter(position => position.unit === unit.id))

export function getCurrentLearningPosition(student, unlockedUnit) {
  const position = student.reviewPosition
  const review = reviews.find(item => item.id === position?.review)
  if (review && canAccess(getReviewStatus(review, student))) {
    const section = review.sections.find(item => item.published && item.id === position.section)
    const activity = section && publishedActivities(section).find(item => item.id === position.activity)
    if (activity) return { review, section, activity, to: reviewActivityPath(review.id, section.id, activity.id), ...getReviewActivityProgress(student, review, activity) }
  }
  const target = getResumeTarget(student, unlockedUnit)
  return target && { ...target, to: activityPath(target.unit.id, target.lesson.id, target.activity.id) }
}
