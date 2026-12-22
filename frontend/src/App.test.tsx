import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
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

const questions = ['vocab', 'grammar', 'reading'].map(id => ({ id, prompt: `Question ${id}`, options: ['one', 'two', 'three'] }))
const units = [{ id: 1, term: 1, title: 'My New School', vocabulary: 'uniform – đồng phục • compass – com-pa', grammar: 'Hiện tại đơn', reading: 'Mai walks to school.', questions }, { id: 2, term: 1, title: 'My House', vocabulary: 'shelf – kệ', grammar: 'on, under', reading: 'My bedroom.', questions },
  { id: 9, term: 2, title: 'Cities', vocabulary: 'city – thành phố', grammar: 'So sánh hơn', reading: 'Tokyo is big.', questions }]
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

  it('shows the message of a structured backend error', async () => {
    server({ '/api/login': () => [404, { error: { code: 'NOT_FOUND', message: 'Không có route POST /api/login' } }] })
    await renderAt('/dang-nhap')
    await login()
    expect((await screen.findByRole('alert')).textContent).toBe('Không có route POST /api/login')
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

  it('the unit page sends answers to the server and shows its result', async () => {
    serverStudent()
    const calls = server({ '/api/state': studentState([]), '/api/submit': () => [200, { correct: 2, total: 3, passed: false,
      feedback: [{ id: 'vocab', correct: true, explanation: 'Giải thích 1' }, { id: 'grammar', correct: false, explanation: 'Giải thích 2' }, { id: 'reading', correct: true, explanation: 'Giải thích 3' }] }] })
    await renderAt('/chuong-trinh/1')
    expect(await h1('My New School')).toBeTruthy()
    expect(screen.getByText('compass – com-pa')).toBeTruthy()
    const submit = screen.getByRole('button', { name: 'Nộp bài' }) as HTMLButtonElement
    expect(submit.disabled).toBe(true)
    for (const [question, option] of [['CÂU 1', 'two'], ['CÂU 2', 'one'], ['CÂU 3', 'three']]) {
      const group = screen.getByRole('group', { name: new RegExp(question) })
      fireEvent.click(within(group).getByRole('button', { name: new RegExp(option) }))
    }
    fireEvent.click(submit)
    expect((await screen.findByText(/Em đúng 2\/3 câu/)).textContent).toContain('Cần đúng tất cả')
    expect(calls).toContainEqual(['/api/submit', { unitId: 1, answers: { vocab: 1, grammar: 0, reading: 2 } }])
    expect(screen.getByText(/Chưa đúng\. Giải thích 2/)).toBeTruthy()
    await vi.waitFor(() => expect(document.activeElement?.textContent).toContain('Em đúng 2/3 câu'))
    fireEvent.click(screen.getByRole('button', { name: 'Làm lại' }))
    await vi.waitFor(() => expect(document.activeElement?.textContent).toBe('Aone'))
    expect((screen.getByRole('button', { name: 'Nộp bài' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('progress counts attempts and the best score per unit', async () => {
    serverStudent()
    // Newest attempt is the worst; Unit 9 counts as completed though its attempt is outside the 50 sent.
    const history = [{ unitId: 2, correct: 1, total: 3, passed: 0, at: '2026-12-16 10:10:00' }, { unitId: 2, correct: 2, total: 3, passed: 0, at: '2026-12-16 10:05:00' },
      { unitId: 1, correct: 3, total: 3, passed: 1, at: '2026-12-16 10:00:00' }]
    server({ '/api/state': () => [200, { ...states.student, completed: [1, 9], history }] })
    await renderAt('/tien-do')
    expect(await h1('Tiến độ học tập')).toBeTruthy()
    const row = (name: string) => screen.getByRole('rowheader', { name }).closest('tr')!.textContent
    expect(row('Unit 1 · My New School')).toBe('Unit 1 · My New SchoolHoàn thành13/3')
    expect(row('Unit 2 · My House')).toBe('Unit 2 · My HouseĐã mở22/3')
    expect(row('Unit 9 · Cities')).toBe('Unit 9 · CitiesHoàn thành03/3')
  })

  it('history lists attempts newest first', async () => {
    serverStudent()
    const history = [{ unitId: 2, correct: 2, total: 3, passed: 0, at: '2026-12-16 11:00:00' }, { unitId: 1, correct: 3, total: 3, passed: 1, at: '2026-12-16 10:00:00' }]
    server({ '/api/state': () => [200, { ...states.student, completed: [1], history }] })
    await renderAt('/lich-su')
    expect(await h1('Lịch sử làm bài')).toBeTruthy()
    const rows = screen.getAllByRole('row').slice(1).map(row => row.textContent)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toContain('Unit 2 · My House2/3Chưa đạt')
    expect(rows[1]).toContain('Unit 1 · My New School3/3Đạt')
  })

  it('history says when there are no attempts yet', async () => {
    serverStudent()
    server({ '/api/state': studentState([]) })
    await renderAt('/lich-su')
    expect(await screen.findByText(/Em chưa nộp bài kiểm tra nào/)).toBeTruthy()
  })

  it('passing the last unit of a term or redoing a done unit does not claim a unit opened', async () => {
    serverStudent()
    const pass = { correct: 3, total: 3, passed: true, feedback: ['vocab', 'grammar', 'reading'].map(id => ({ id, correct: true, explanation: '' })) }
    server({ '/api/state': studentState([1, 2]), '/api/submit': () => [200, pass] })
    for (const [path, text] of [['/chuong-trinh/9', 'Em đã hoàn thành Unit cuối của học kỳ.'], ['/chuong-trinh/1', 'Em vẫn đạt Unit này.']]) {
      await renderAt(path)
      await screen.findByRole('button', { name: 'Nộp bài' })
      for (const question of ['CÂU 1', 'CÂU 2', 'CÂU 3']) fireEvent.click(within(screen.getByRole('group', { name: new RegExp(question) })).getAllByRole('button')[0])
      fireEvent.click(screen.getByRole('button', { name: 'Nộp bài' }))
      expect((await screen.findByText(/Em đúng 3\/3 câu/)).textContent).toContain(text)
      cleanup()
    }
  })

  it('an expired session on submit goes back to sign-in', async () => {
    serverStudent()
    server({ '/api/state': studentState([]), '/api/submit': signedOut, '/api/logout': () => [200, { ok: true }] })
    await renderAt('/chuong-trinh/1')
    await h1('My New School')
    for (const question of ['CÂU 1', 'CÂU 2', 'CÂU 3']) fireEvent.click(within(screen.getByRole('group', { name: new RegExp(question) })).getAllByRole('button')[0])
    fireEvent.click(screen.getByRole('button', { name: 'Nộp bài' }))
    expect(await h1('Đăng nhập')).toBeTruthy()
    expect(localStorage.getItem('english6-demo-session-v1')).toBeNull()
  })

  it('practice and exercises are graded by the server and shown per unit', async () => {
    serverStudent()
    const practice = [{ id: 'u1-p01', unitId: 1, prompt: 'Pick ruler', options: ['globe', 'ruler', 'bag'] }, { id: 'u2-p01', unitId: 2, prompt: 'Other unit', options: ['a', 'b'] }]
    const exercises = [{ id: 'fill', unitId: 1, type: 'fill', prompt: 'Linh ___ (go) to school.', options: [] }]
    const calls = server({ '/api/state': () => [200, { ...states.student, completed: [], practice, exercises }],
      '/api/practice': (body: any) => [200, { correct: body.choice === 1, explanation: 'Ruler là thước kẻ.' }],
      '/api/exercise': () => [400, { error: 'Đáp án không hợp lệ.' }] })
    await renderAt('/chuong-trinh/1')
    await h1('My New School')
    expect(screen.queryByText('Other unit')).toBeNull()
    const question = screen.getByRole('group', { name: /Pick ruler/ })
    fireEvent.click(within(question).getByRole('button', { name: /globe/ }))
    expect((await within(question).findByText(/Chưa đúng, em chọn lại nhé/)).textContent).toContain('Ruler là thước kẻ.')
    expect(calls).toContainEqual(['/api/practice', { id: 'u1-p01', choice: 0 }])
    fireEvent.click(within(question).getByRole('button', { name: /ruler/ }))
    expect(within(question).getByRole('button', { name: /globe/ }).className).not.toContain('incorrect') // old verdict cleared at once
    expect((await within(question).findByText(/^Đúng\./))).toBeTruthy()
    expect(within(question).getByRole('button', { name: /ruler/ }).className).toContain('answer-option--correct')
    fireEvent.change(screen.getByLabelText('Linh ___ (go) to school.'), { target: { value: 'go1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }))
    expect((await screen.findByText('Đáp án không hợp lệ.'))).toBeTruthy()
    expect(calls).toContainEqual(['/api/exercise', { id: 'fill', answer: 'go1' }])
    const input = screen.getByLabelText('Linh ___ (go) to school.')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    fireEvent.change(input, { target: { value: 'goes' } })
    expect(screen.queryByText('Đáp án không hợp lệ.')).toBeNull()
  })

  it('an expired session during practice goes back to sign-in', async () => {
    serverStudent()
    const practice = [{ id: 'u1-p01', unitId: 1, prompt: 'Pick ruler', options: ['globe', 'ruler'] }]
    server({ '/api/state': () => [200, { ...states.student, completed: [], practice, exercises: [] }], '/api/practice': signedOut, '/api/logout': () => [200, { ok: true }] })
    await renderAt('/chuong-trinh/1')
    fireEvent.click(within(await screen.findByRole('group', { name: /Pick ruler/ })).getByRole('button', { name: /globe/ }))
    expect(await h1('Đăng nhập')).toBeTruthy()
  })

  it('a unit without practice shows no practice section', async () => {
    serverStudent()
    server({ '/api/state': () => [200, { ...states.student, completed: [], practice: [], exercises: [] }] })
    await renderAt('/chuong-trinh/1')
    await h1('My New School')
    expect(screen.queryByRole('heading', { name: 'Luyện tập thêm' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Bài tập' })).toBeNull()
  })

  it('history also lists practice attempts', async () => {
    serverStudent()
    const practiceHistory = [{ id: 2, unitId: 1, kind: 'exercise', itemId: 'fill', correct: true, at: '2026-12-16 11:00:00' }, { id: 1, unitId: 1, kind: 'practice', itemId: 'u1-p01', correct: false, at: '2026-12-16 10:00:00' }]
    server({ '/api/state': () => [200, { ...states.student, completed: [], practiceHistory }] })
    await renderAt('/lich-su')
    await h1('Lịch sử làm bài')
    const table = screen.getByRole('heading', { name: 'Luyện tập và bài tập' }).closest('section')!
    const rows = within(table).getAllByRole('row').slice(1).map(row => row.textContent)
    expect(rows[0]).toContain('Unit 1 · My New SchoolBài tậpĐúng')
    expect(rows[1]).toContain('Luyện tập thêmChưa đúng')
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
