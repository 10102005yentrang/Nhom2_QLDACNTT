import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { gradeExercise } from './exercise-engine'

// Public pages and the sample account. Pages of a signed-in student: live-*.test.tsx.

// App.jsx creates its browser router when the module loads, so each test sets the URL,
// then imports a fresh copy of the app. Every test starts with no demo session.
const renderAt = async (path: string) => {
  window.history.pushState({}, '', path)
  vi.resetModules()
  const { default: App } = await import('./App')
  return render(<App />)
}
const h1 = (name: string | RegExp) => screen.findByRole('heading', { level: 1, name })

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('public pages (Figma Make port)', () => {
  it.each([
    ['/', /Học tiếng Anh lớp 6/],
    ['/dang-nhap', 'Đăng nhập'],
    ['/dang-ky', 'Tạo tài khoản'],
  ])('%s has its title', async (path, heading) => {
    await renderAt(path)
    expect(await h1(heading)).toBeTruthy()
  })

  it('unknown path shows a not-found page with an h1 (F-18)', async () => {
    await renderAt('/khong-co-trang-nay')
    expect(await h1('Không tìm thấy trang')).toBeTruthy()
  })
})

describe('student workspace', () => {
  it('opens the sample account and reaches the student home', async () => {
    await renderAt('/dang-nhap')
    fireEvent.click(await screen.findByRole('button', { name: 'Dùng tài khoản mẫu' }))
    expect(await h1('Chào Minh Anh!')).toBeTruthy()
    expect(window.location.pathname).toBe('/hoc')
  })

  it('a locked unit has an h1 (F-18)', async () => {
    localStorage.setItem('english6-demo-session-v1', JSON.stringify({ id: 'demo' }))
    await renderAt('/chuong-trinh/6')
    expect(await h1('Nội dung này chưa được mở khóa')).toBeTruthy()
  })
})

describe('sample grader (stand-in for the server scoring module, ADR-003)', () => {
  const questions = [
    { type: 'choice', options: ['a', 'b'], correct: 1 },
    { type: 'blank', correct: ['Hello'] },
    { type: 'choice', options: ['a', 'b'], correct: 0, gradable: false },
  ]
  it('scores only gradable questions and normalises blanks', () => {
    const result = gradeExercise(questions, [1, '  hello ', 0])
    expect(result.score).toBe(100)
    expect(result.total).toBe(2)
  })
  it('counts wrong and missing answers', () => {
    const result = gradeExercise(questions, [0, null, null])
    expect([result.score, result.incorrectCount, result.unansweredCount]).toEqual([0, 1, 2])
  })
})
