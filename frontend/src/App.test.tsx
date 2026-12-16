import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { gradeExercise } from './exercise-engine'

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
  it('sends a visitor without a session to the login page', async () => {
    await renderAt('/hoc')
    expect(await h1('Đăng nhập')).toBeTruthy()
    expect(window.location.pathname).toBe('/dang-nhap')
  })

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

// Stand-in for the app server behind the /api proxy: each route answers [status, body].
type Route = (body?: any) => [number, unknown]
function server(routes: Record<string, Route>) {
  const calls: Array<[string, unknown]> = []
  vi.stubGlobal('fetch', vi.fn(async (path: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    calls.push([path, body])
    const [status, data] = routes[path]?.(body) ?? [404, { error: 'Không tìm thấy chức năng.' }]
    return new Response(JSON.stringify(data), { status })
  }))
  return calls
}
afterEach(() => vi.unstubAllGlobals())

const units = [{ id: 1, term: 1, title: 'My New School' }, { id: 2, term: 1, title: 'My House' }, { id: 9, term: 2, title: 'Cities' }]
const states: Record<string, object> = {
  teacher: { user: { id: 'teacher', role: 'teacher', name: 'Cô Lan' }, units, assignments: [{ unitId: 1 }],
    students: [{ id: 'student', name: 'Minh', completed: [1], history: [{ unitId: 1, correct: 3, total: 3, passed: 1, at: '2026-12-16 10:00:00' }] }] },
  parent: { user: { id: 'parent', role: 'parent', name: 'Phụ huynh Minh' }, units, linked: false, students: [] },
  admin: { user: { id: 'admin', role: 'admin', name: 'Quản trị' }, linked: true,
    users: [{ id: 'admin', name: 'Quản trị', role: 'admin', active: true }, { id: 'student', name: 'Minh', role: 'student', active: true }],
    audit: [{ actor: 'admin', action: 'Đăng nhập', at: '2026-12-16 10:00:00' }] },
  student: { user: { id: 'student', role: 'student', name: 'Minh' }, units, completed: [], assignments: [{ unitId: 2 }], history: [] },
}
const signedIn = (role: string): Route => () => [200, states[role]]
const signedOut: Route = () => [401, { error: 'Vui lòng đăng nhập lại.' }]

async function login(username = 'teacher', password = 'mat-khau-thu') {
  fireEvent.change(await screen.findByLabelText('Tên đăng nhập'), { target: { value: username } })
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: password } })
  fireEvent.click(screen.getByRole('button', { name: /^Đăng nhập/ }))
}

describe('sign-in on the app server', () => {
  it('a teacher signs in and lands on the class page', async () => {
    const calls = server({ '/api/login': () => [200, { ok: true }], '/api/state': signedIn('teacher') })
    await renderAt('/dang-nhap')
    await login()
    expect(await h1('Lớp học của tôi')).toBeTruthy()
    expect(window.location.pathname).toBe('/giao-vien')
    expect(screen.getByText('Unit 1 · My New School: 3/3')).toBeTruthy()
    expect(calls[0]).toEqual(['/api/login', { username: 'teacher', password: 'mat-khau-thu' }])
  })

  it('shows the server message for a wrong password', async () => {
    server({ '/api/login': () => [401, { error: 'Thông tin đăng nhập chưa đúng hoặc tài khoản đang bị khóa.' }] })
    await renderAt('/dang-nhap')
    await login()
    expect((await screen.findByRole('alert')).textContent).toContain('Thông tin đăng nhập chưa đúng')
    expect(window.location.pathname).toBe('/dang-nhap')
  })

  it('says so when the app server is not running', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    await renderAt('/dang-nhap')
    await login()
    expect((await screen.findByRole('alert')).textContent).toContain('cổng 4100')
  })

  it('a student signs in and reaches the student home', async () => {
    server({ '/api/login': () => [200, { ok: true }], '/api/state': signedIn('student') })
    await renderAt('/dang-nhap')
    await login('student')
    expect(await h1('Chào Minh!')).toBeTruthy()
    expect(window.location.pathname).toBe('/hoc')
  })

  it('registration tells students that the school creates accounts', async () => {
    await renderAt('/dang-ky')
    expect(await screen.findByText(/do giáo viên hoặc quản trị viên của trường cấp/)).toBeTruthy()
    expect(screen.queryByLabelText('Mật khẩu')).toBeNull()
  })
})

describe('role pages read /api/state', () => {
  it('without a session they send the visitor to the login page', async () => {
    server({ '/api/state': signedOut })
    await renderAt('/giao-vien')
    expect(await h1('Đăng nhập')).toBeTruthy()
    expect(window.location.pathname).toBe('/dang-nhap')
  })

  it("a teacher opening the admin page is sent to the teacher's own page", async () => {
    server({ '/api/state': signedIn('teacher') })
    await renderAt('/quan-tri')
    expect(await h1('Lớp học của tôi')).toBeTruthy()
    expect(window.location.pathname).toBe('/giao-vien')
  })

  it('a parent without a verified link sees a notice', async () => {
    server({ '/api/state': signedIn('parent') })
    await renderAt('/phu-huynh')
    expect(await h1('Tiến độ của con')).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toContain('chưa được liên kết')
  })

  it('the admin locks an account through /api/user', async () => {
    const calls = server({ '/api/state': signedIn('admin'), '/api/user': () => [200, { ok: true }] })
    await renderAt('/quan-tri')
    fireEvent.click(await screen.findByRole('button', { name: 'Khóa tài khoản Minh' }))
    await vi.waitFor(() => expect(calls).toContainEqual(['/api/user', { id: 'student', active: false }]))
    expect(screen.getByText('Tài khoản của bạn')).toBeTruthy()
  })

  it('the teacher assigns a unit through /api/assign', async () => {
    const calls = server({ '/api/state': signedIn('teacher'), '/api/assign': () => [200, { ok: true }] })
    await renderAt('/giao-vien')
    fireEvent.change(await screen.findByLabelText('Chọn Unit'), { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Giao Unit' }))
    await vi.waitFor(() => expect(calls).toContainEqual(['/api/assign', { unitId: 2 }]))
  })
})

// A student signed in on the app server: the session is the cookie, localStorage only names the account.
const serverStudent = () => localStorage.setItem('english6-demo-session-v1', JSON.stringify({ id: 'student', username: 'student', name: 'Minh', server: true }))
const studentState = (completed: number[]): Route => () => [200, { ...states.student, completed }]

describe('student pages read /api/state', () => {
  it('home shows progress by term, the next unit and the assigned unit', async () => {
    serverStudent()
    server({ '/api/state': studentState([1]) })
    await renderAt('/hoc')
    expect(await h1('Chào Minh!')).toBeTruthy()
    expect(screen.getByText('Em đã hoàn thành 1/3 Unit.')).toBeTruthy()
    expect(screen.getByRole('progressbar', { name: 'Tiến độ học kỳ 1' }).getAttribute('aria-valuenow')).toBe('50')
    expect(screen.getAllByRole('link', { name: 'Vào học Unit 2: My House' })).toHaveLength(2)
    expect(screen.getAllByText('Giáo viên đã giao').length).toBeGreaterThan(0)
  })

  it('the catalog locks a unit until earlier units of its term are done', async () => {
    serverStudent()
    server({ '/api/state': studentState([]) })
    await renderAt('/chuong-trinh')
    expect(await h1('Chương trình học')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Vào học Unit 1: My New School' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Unit 2/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'Vào học Unit 9: Cities' })).toBeTruthy()
  })

  it('a locked unit page says so', async () => {
    serverStudent()
    server({ '/api/state': studentState([]) })
    await renderAt('/chuong-trinh/2')
    expect(await h1('Unit 2: My House')).toBeTruthy()
    expect(screen.getByText(/Unit này đang khóa/)).toBeTruthy()
  })

  it('an ended server session goes back to sign-in', async () => {
    serverStudent()
    server({ '/api/state': signedOut, '/api/logout': () => [200, { ok: true }] })
    await renderAt('/hoc')
    expect(await h1('Đăng nhập')).toBeTruthy()
    expect(localStorage.getItem('english6-demo-session-v1')).toBeNull()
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
