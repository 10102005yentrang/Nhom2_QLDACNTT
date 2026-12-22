import { exerciseFor, publishedActivities, publishedLessons, reviews, units } from './catalog.js'
import { demoAccount } from './demo-auth.js'
import { questionType } from './exercise-engine.js'
import {
  confirmLearningActivity, emptyLearning, saveLearningResult, updateExerciseDraft, updateReviewActivity, visitActivity,
} from './learning.js'

export function createNewStudent(account) {
  return { ...structuredClone(emptyLearning), profile: { name: account.name, goal: 15, reminders: true }, saved: [], seenNotice: false }
}

const sampleAnswers = questions => questions.map(question => questionType(question) === 'blank' ? question.correct[0] : question.correct)
const sampleReflection = items => Object.fromEntries(items.map((_, i) => [i, i === 1 ? 'practice' : 'yes']))

export function createDemoStudent(now = new Date()) {
  let student = createNewStudent(demoAccount)
  const date = (daysAgo, step = 0) => new Date(now.valueOf() - daysAgo * 86400000 + step * 60000).toISOString()
  for (const unit of units.slice(0, 3)) {
    let step = 0
    for (const lesson of publishedLessons(unit)) for (const activity of publishedActivities(lesson).filter(item => item.required)) {
      const base = { id: `demo-unit-${activity.uid.replaceAll('/', '-')}`, unit: unit.id, lesson: lesson.id, activity: activity.id, date: date(4 - unit.id, step++) }
      if (activity.gradingMode === 'NONE') student = confirmLearningActivity(student, unit.id, lesson.id, activity.id)
      else if (activity.gradingMode === 'AUTO') student = saveLearningResult(student, { ...base, answers: sampleAnswers(exerciseFor(unit, lesson.id, activity).questions) })
      else {
        const response = activity.practice
          ? { stage: 'reflect', text: unit.words[0].example, checklist: sampleReflection(activity.practice.checklist) }
          : activity.project ? { notes: activity.project.sampleLine, checklist: { 0: true, 1: true }, confirmed: true }
          : activity.statements ? sampleReflection(activity.statements) : undefined
        student = saveLearningResult(student, { ...base, response })
      }
    }
  }

  const [review] = reviews
  const reviewActivity = review.sections[0].activities[0]
  student = updateReviewActivity(student, review.id, reviewActivity.id, {
    type: 'submit', id: 'demo-review-1-vocabulary', date: date(0, -5), answers: sampleAnswers(reviewActivity.exercise.questions),
  })
  const unit = units[3]
  const lesson = unit.lessons[0]
  const [study, self, quiz] = lesson.activities
  student = confirmLearningActivity(student, unit.id, lesson.id, study.id)
  student = saveLearningResult(student, { id: 'demo-active-speaking', date: date(0, -4), unit: unit.id, lesson: lesson.id, activity: self.id })
  const questions = quiz.exercise.questions
  const base = { unit: unit.id, lesson: lesson.id, activity: quiz.id }
  student = saveLearningResult(student, { ...base, id: 'demo-active-first', date: date(0, -3), answers: sampleAnswers(questions) })
  student = saveLearningResult(student, { ...base, id: 'demo-active-retry', date: date(0, -2), answers: [0, null, null] })

  const practice = unit.lessons.find(item => item.id === 'practice')
  const draft = practice.activities.find(item => item.gradingMode === 'AUTO')
  student = updateExerciseDraft(student, unit.id, practice.id, draft.id, () => ({ index: 1, answers: [2, null, null] }))
  student = visitActivity(student, { unit: unit.id, lesson: practice.id, activity: draft.id })
  return { ...student, saved: [units[0], unit].flatMap(item => item.words.slice(0, 2).map(word => word.id)) }
}
