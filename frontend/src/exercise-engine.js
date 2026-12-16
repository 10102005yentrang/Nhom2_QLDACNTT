export const questionLabels = {
  choice: 'Trắc nghiệm',
  boolean: 'Đúng / Sai',
  blank: 'Điền vào chỗ trống',
  matching: 'Nối cặp',
  classification: 'Phân loại',
}

export const questionType = question => question.type ?? 'choice'
export const isAssociation = question => ['matching', 'classification'].includes(questionType(question))

export function sanitizeAnswer(question, answer) {
  switch (questionType(question)) {
    case 'choice': return Number.isInteger(answer) && answer >= 0 && answer < question.options.length ? answer : null
    case 'boolean': return typeof answer === 'boolean' ? answer : null
    case 'blank': return typeof answer === 'string' ? answer : null
    case 'matching':
    case 'classification': {
      if (!answer || typeof answer !== 'object' || Array.isArray(answer)) return null
      const used = new Set()
      const pairs = question.items.flatMap(({ id }) => {
        const value = answer[id]
        if (!Object.hasOwn(answer, id) || !question.targets.some(target => target.id === value) || (questionType(question) === 'matching' && used.has(value))) return []
        used.add(value)
        return [[id, value]]
      })
      return pairs.length ? Object.fromEntries(pairs) : null
    }
    default: return null
  }
}

export function isAnswered(question, answer) {
  const value = sanitizeAnswer(question, answer)
  if (value === null) return false
  if (questionType(question) === 'blank') return Boolean(value.trim())
  if (isAssociation(question)) return question.items.every(({ id }) => Object.hasOwn(value, id))
  return true
}

export function assignTarget(question, answer, itemId, targetId) {
  const pairs = Object.entries(sanitizeAnswer(question, answer) ?? {}).filter(([id, target]) =>
    id !== itemId && !(questionType(question) === 'matching' && target === targetId))
  if (targetId) pairs.push([itemId, targetId])
  return sanitizeAnswer(question, Object.fromEntries(pairs))
}

export function isCorrect(question, answer) {
  if (!isAnswered(question, answer)) return false
  if (isAssociation(question)) return question.items.every(({ id }) => answer[id] === question.correct[id])
  if (questionType(question) === 'blank') {
    const normalize = text => {
      const value = text.trim().replace(/\s+/g, ' ').normalize('NFC')
      return question.caseSensitive ? value : value.toLocaleLowerCase('en')
    }
    return question.correct.some(value => normalize(value) === normalize(answer))
  }
  return answer === question.correct
}

export function questionOutcome(question, answer) {
  if (!isAnswered(question, answer)) return 'unanswered'
  if (question.gradable === false) return 'ungraded'
  return isCorrect(question, answer) ? 'correct' : 'incorrect'
}

export function draftFor(questions, draft) {
  const answers = questions.map((question, index) => sanitizeAnswer(question, draft?.answers?.[index]))
  const index = Number.isInteger(draft?.index) ? Math.max(0, Math.min(draft.index, questions.length - 1)) : 0
  return { index, answers }
}

export function exerciseProgress(questions, answers) {
  let answeredCount = 0, requiredAnswered = 0, requiredTotal = 0
  questions.forEach((question, index) => {
    const answered = isAnswered(question, answers?.[index])
    if (answered) answeredCount++
    if (question.required !== false) {
      requiredTotal++
      if (answered) requiredAnswered++
    }
  })
  return { answeredCount, requiredAnswered, requiredTotal, allRequiredAnswered: requiredAnswered === requiredTotal }
}

// shortcut: sample grader kept from the Figma prototype so unit unlocking works offline; display only, nothing trusts it.
// ADR-003: when the API is wired, scores come from the server `scoring` module (POST the answers, never isCorrect) and this goes.
export function gradeExercise(questions, answers, { weighted = false } = {}) {
  let earned = 0, possible = 0, correctCount = 0, incorrectCount = 0, total = 0
  questions.forEach((question, index) => {
    if (question.gradable === false) return
    const weight = weighted && Number.isFinite(question.weight) && question.weight > 0 ? question.weight : 1
    possible += weight
    total++
    const outcome = questionOutcome(question, answers?.[index])
    if (outcome === 'correct') { correctCount++; earned += weight }
    if (outcome === 'incorrect') incorrectCount++
  })
  const { allRequiredAnswered, ...progress } = exerciseProgress(questions, answers)
  return { score: possible ? earned / possible * 100 : 0, correctCount, incorrectCount, unansweredCount: questions.length - progress.answeredCount, total, ...progress, completed: allRequiredAnswered }
}

export function attemptSummary(exercise, attempt) {
  if (attempt.incorrectCount != null) return attempt
  const calculated = gradeExercise(exercise.questions, attempt.answers, exercise.scoring)
  // Earlier attempts stored the count of correct answers instead of a percentage.
  if (attempt.correctCount != null) return { ...calculated, ...attempt }
  return attempt.total > 0 && Number.isFinite(attempt.score)
    ? { ...calculated, score: attempt.score / attempt.total * 100, correctCount: attempt.score }
    : calculated
}

const scoreFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })
export const formatExerciseScore = score => scoreFormat.format(score)
