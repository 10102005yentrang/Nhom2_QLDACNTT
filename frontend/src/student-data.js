import { demoAccount } from './demo-auth.js'
import { createDemoStudent, createNewStudent } from './demo-fixtures.js'
import { emptyLearning, migrateExerciseDrafts } from './learning.js'

const storageKey = 'english6-learn-grow-v1'
export const studentStorageKey = id => id === demoAccount.id ? storageKey : `${storageKey}:${id}`
export const createAttemptId = () => globalThis.crypto?.randomUUID?.() ?? `attempt-${Date.now()}-${Math.random().toString(36).slice(2)}`

export function loadStudentData(storage, account) {
  try {
    const stored = storage?.getItem(studentStorageKey(account.id))
    if (stored) {
      const { completed: legacyCompleted, ...saved } = JSON.parse(stored)
      return { ...structuredClone(emptyLearning), ...saved, drafts: migrateExerciseDrafts(saved.drafts) }
    }
  } catch { /* Storage may be unavailable or corrupted. */ }
  return account.id === demoAccount.id ? createDemoStudent() : createNewStudent(account)
}

export function resetDemoData(storage) {
  try {
    storage.removeItem(studentStorageKey(demoAccount.id))
    return true
  } catch { return false }
}
