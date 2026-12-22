export const reflectionOptions = [['yes', 'Em làm được'], ['practice', 'Cần luyện thêm']]
export const practiceTextLimit = 3000

export function wordCount(text) {
  return text.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length ?? 0
}

export function reflectionProgress(statements, answers) {
  return { done: statements.filter((_, index) => reflectionOptions.some(([value]) => answers?.[index] === value)).length, total: statements.length }
}

export function reflectionReady(statements, answers) {
  const { done, total } = reflectionProgress(statements, answers)
  return done === total
}

export function practiceDraft(activity, value) {
  const writing = activity.task === 'write'
  const text = writing ? (typeof value === 'string' ? value : typeof value?.text === 'string' ? value.text : '').slice(0, practiceTextLimit) : ''
  const stage = value?.stage === 'reflect' && (!writing || wordCount(text) > 0) ? 'reflect' : 'work'
  const checklist = stage === 'work' ? {} : Object.fromEntries(activity.practice.checklist.flatMap((_, index) => {
    const choice = value?.checklist?.[index]
    return reflectionOptions.some(([option]) => choice === option) ? [[index, choice]] : []
  }))
  return { stage, ...(writing && { text }), checklist }
}

export function practiceReady(activity, value) {
  const draft = practiceDraft(activity, value)
  return draft.stage === 'reflect' && reflectionReady(activity.practice.checklist, draft.checklist)
}
