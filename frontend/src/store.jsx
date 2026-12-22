import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { confirmLearningActivity, emptyLearning, saveLearningResult, updateExerciseDraft, updateReviewActivity, updateStudyDraft, updateTaskDraft, visitActivity, visitReviewActivity } from './learning'
import { createAttemptId, loadStudentData, studentStorageKey } from './student-data'

const StudentContext = createContext(null)

export function StudentProvider({ account, children }) {
  const key = studentStorageKey(account.id)
  const [student, setStudent] = useState(() => {
    let storage
    try { storage = globalThis.localStorage } catch { /* Storage is disabled. */ }
    return loadStudentData(storage, account)
  })
  const [storageAvailable, setStorageAvailable] = useState(true)
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(student)); setStorageAvailable(true) }
    catch { setStorageAvailable(false) }
  }, [key, student])
  const updateProfile = profile => setStudent(current => ({ ...current, profile }))
  const toggleWord = id => setStudent(current => ({ ...current, saved: current.saved.includes(id) ? current.saved.filter(word => word !== id) : [...current.saved, id] }))
  const markNotice = () => setStudent(current => ({ ...current, seenNotice: true }))
  const rememberActivity = useCallback(position => setStudent(current => visitActivity(current, position)), [])
  const rememberReview = useCallback((id, section, activity) => setStudent(current => visitReviewActivity(current, id, section, activity)), [])
  const saveDraft = (unit, lesson, activity, update) => setStudent(current => updateExerciseDraft(current, unit, lesson, activity, update))
  const saveTask = (unit, lesson, activity, response) => setStudent(current => updateTaskDraft(current, unit, lesson, activity, response))
  const saveStudy = (unit, lesson, activity, index, update) => setStudent(current => updateStudyDraft(current, unit, lesson, activity, index, update))
  const confirmActivity = (unit, lesson, activity) => setStudent(current => confirmLearningActivity(current, unit, lesson, activity))
  const recordAttempt = attempt => setStudent(current => saveLearningResult(current, attempt))
  const updateReview = (id, activity, action) => {
    const event = action.type === 'submit' ? { ...action, id: createAttemptId(), date: new Date().toISOString() } : action
    setStudent(current => updateReviewActivity(current, id, activity, event))
  }
  const clearProgress = () => setStudent(current => ({ ...current, ...emptyLearning, saved: [] }))
  return <StudentContext.Provider value={{ ...student, storageAvailable, updateProfile, toggleWord, markNotice, rememberActivity, rememberReview, saveDraft, saveTask, saveStudy, confirmActivity, recordAttempt, updateReview, clearProgress }}>{children}</StudentContext.Provider>
}

export function useStudent() {
  return useContext(StudentContext)
}

export const dateLabel = date => new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(date))
export const attemptDateLabel = date => new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date))

function dayKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

export function studyStreak(attempts) {
  const days = new Set(attempts.map(attempt => dayKey(new Date(attempt.date))))
  const cursor = new Date()
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (days.has(dayKey(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}
