import { activityPath, exerciseFor, reviewActivityPath, reviews, units } from './catalog.js'
import { attemptSummary } from './exercise-engine.js'
import { resultActivity, selfAttemptComplete } from './learning.js'

export function getSubmittedAttempts(attempts, reviewAttempts = []) {
  const entries = [...attempts, ...reviewAttempts].flatMap(attempt => {
    const review = attempt.review && reviews.find(item => item.id === attempt.review && item.published)
    const unit = !attempt.review ? units[attempt.unit - 1] : undefined
    const lesson = review ? review.sections.find(item => item.id === attempt.section) : unit?.lessons.find(item => item.id === attempt.lesson)
    const activity = review ? lesson?.activities.find(item => item.id === attempt.activity) : resultActivity(attempt)
    const timestamp = Date.parse(attempt.date)
    if (!(review ?? unit)?.published || !lesson?.published || !activity?.published || activity.gradingMode === 'NONE' || !Number.isFinite(timestamp)) return []
    const auto = activity.gradingMode === 'AUTO'
    const exercise = auto ? exerciseFor(unit, lesson.id, activity, attempt) : undefined
    return [{
      attempt, unit, review, lesson, activity, exercise, timestamp, type: auto ? 'auto' : 'self',
      sectionLabel: review?.title ?? `Unit ${unit.id}`,
      sourceId: review ? `review-${review.id}` : String(unit.id),
      lessonFilter: review ? `review-${lesson.id}` : lesson.id,
      toActivity: review ? reviewActivityPath(review.id, lesson.id, activity.id) : activityPath(unit.id, lesson.id, activity.id),
      score: auto ? attemptSummary(exercise, attempt).score : undefined,
      completed: auto ? undefined : selfAttemptComplete(activity, attempt),
    }]
  }).sort((a, b) => b.timestamp - a.timestamp)

  const records = new Map()
  for (let index = entries.length - 1; index >= 0; index--) {
    const entry = entries[index]
    const key = entry.activity.uid
    const record = records.get(key) ?? { count: 0 }
    entry.number = ++record.count
    if (entry.type === 'auto') {
      record.latestScore = entry.score
      record.bestScore = Math.max(record.bestScore ?? 0, entry.score)
    }
    entry.record = record
    records.set(key, record)
  }
  return entries
}

export function filterSubmittedAttempts(entries, { unit = 'all', lesson = 'all', type = 'all' } = {}) {
  return entries.filter(entry => (unit === 'all' || entry.sourceId === unit) &&
    (lesson === 'all' || entry.lessonFilter === lesson) && (type === 'all' || entry.type === type))
}

const normalizeWord = text => text.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')

export function filterGlossary(words, { query = '', unit = 'all', savedIds } = {}) {
  const needle = normalizeWord(query.trim().replace(/\s+/g, ' '))
  return words.filter(word => (unit === 'all' || String(word.unit) === unit) &&
    (!savedIds || savedIds.includes(word.id)) &&
    (normalizeWord(word.word).includes(needle) || normalizeWord(word.meaning).includes(needle)))
}
