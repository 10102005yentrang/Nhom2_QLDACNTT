export { mockCurriculum, volumes, units, reviews, allWords, publishedUnits, totalLessons, sampleCurriculumNotice } from './mock-curriculum.js'
export { quiz, readAloud } from './lesson-content.js'
export const publishedLessons = unit => unit.lessons.filter(lesson => lesson.published)
export const publishedActivities = lesson => lesson.activities.filter(activity => activity.published)

export const lessonKey = (unit, lesson) => `${unit}/${lesson}`
export const activityKey = (unit, lesson, activity) => `${lessonKey(unit, lesson)}/${activity}`
export const lessonPath = (unit, lesson) => `/chuong-trinh/${unit}/${lesson}`
export const activityPath = (unit, lesson, activity) => `${lessonPath(unit, lesson)}?hoat-dong=${activity}`
export const reviewPath = id => `/chuong-trinh/on-tap/${id}`
export const reviewActivityPath = (id, section, activity) => `${reviewPath(id)}?phan=${section}${activity ? `&hoat-dong=${activity}` : ''}`

export function exerciseFor(unit, lesson, activity, attempt) {
  if (attempt?.exerciseSnapshot) return attempt.exerciseSnapshot
  const exercise = activity.exercise
  // Older Looking Back attempts predate its extra tasks.
  if (exercise && activity.legacyQuestionCount === attempt?.answers?.length && activity.legacyQuestionCount) {
    return { ...exercise, questions: exercise.questions.slice(0, activity.legacyQuestionCount) }
  }
  return exercise
}
