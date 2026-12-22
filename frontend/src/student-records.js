import { publishedLessons, publishedUnits } from './catalog.js'
import { canAccess, getLessonStatus, getUnitStatus, lessonProgress, selfAttemptComplete } from './learning.js'
import { getSubmittedAttempts } from './student-library.js'
import { attemptSummary } from './exercise-engine.js'
import { demoAccount } from './demo-auth.js'

export function getLessonProgressRecord(student, unit, lesson, accessible = canAccess(getUnitStatus(unit, student))) {
  const progress = lessonProgress(unit, lesson, student)
  return {
    lessonId: lesson.uid,
    done: accessible ? progress.done : 0,
    total: progress.total,
    percent: accessible ? progress.percent : 0,
    status: accessible ? getLessonStatus(unit, lesson, student) : 'locked',
  }
}

// A relational projection of the same local state used by the UI, not a second store.
export function getStudentRecords(account, state) {
  const entries = getSubmittedAttempts(state.attempts, state.reviewAttempts)
  const attempts = [], attemptAnswers = [], selfAssessments = []
  const latestCanDo = new Map()

  for (const { attempt, activity, exercise, score, number } of entries) {
    const foreignKeys = { studentId: account.id, activityId: activity.uid }
    const completed = exercise ? attemptSummary(exercise, attempt).completed : selfAttemptComplete(activity, attempt)
    attempts.push({
      id: attempt.id, ...foreignKeys, submittedAt: attempt.date, number, gradingMode: activity.gradingMode, completed,
      ...(exercise && { score, exerciseSnapshot: exercise }),
    })
    if (exercise) {
      exercise.questions.forEach((question, index) => {
        const questionId = question.id ?? `${activity.uid}/q-${index + 1}`
        attemptAnswers.push({ id: `${attempt.id}:${questionId}`, attemptId: attempt.id, questionId, value: attempt.answers?.[index] ?? null })
      })
    } else {
      selfAssessments.push({ id: `${attempt.id}:self`, ...foreignKeys, attemptId: attempt.id, response: attempt.response ?? null, completed })
      for (const [index, item] of (activity.canDoItems ?? []).entries()) {
        const rating = attempt.response?.[index]
        if (!latestCanDo.has(item.id) && (rating === 'yes' || rating === 'practice')) {
          latestCanDo.set(item.id, {
            id: `${account.id}:${item.id}`, studentId: account.id, canDoItemId: item.id, updatedAt: attempt.date, attemptId: attempt.id, rating,
          })
        }
      }
    }
  }
  return {
    student: { id: account.id, username: account.username, fullName: state.profile.name, isDemo: account.id === demoAccount.id },
    attempts, attemptAnswers, selfAssessments, studentCanDo: [...latestCanDo.values()],
    lessonProgress: publishedUnits.flatMap(unit => publishedLessons(unit).map(lesson => ({
      id: `${account.id}:${lesson.uid}`, studentId: account.id, ...getLessonProgressRecord(state, unit, lesson),
    }))),
  }
}
