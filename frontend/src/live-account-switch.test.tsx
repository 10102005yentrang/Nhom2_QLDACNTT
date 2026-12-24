// Máy dùng chung: trang của em Chi còn mở thì cửa sổ khác đăng nhập em Huy (C1, C6-01; contract mục 1, 7).
// Bài của em Chi không bao giờ được ghi sang em Huy, và trang phải nói rõ là đã đổi tài khoản.
import { describe, expect, it } from 'vitest'
import { act, fireEvent, screen, within } from '@testing-library/react'
import { h1, h2, huy, ids, lessonUrl, livePage, liveServer, openActivity, openPage, press, skip, type, until, wait } from './live.test.helper'

livePage()

type Server = ReturnType<typeof liveServer>
const box = (number: number) => screen.findByRole<HTMLInputElement>('textbox', { name: `Câu ${number}` }, wait)
const openTyping = () => openActivity(ids.typing, 'Fill in the gaps.')
const focus = () => act(async () => { window.dispatchEvent(new Event('focus')) })
const goTo = (name: string) => fireEvent.click(within(screen.getByRole('navigation', { name: 'Điều hướng chính' })).getByRole('link', { name }))
const writes = (server: Server) => server.calls.filter(call => call.method !== 'GET' && !/auth/.test(call.path))
const everything = () => document.body.textContent + [...document.querySelectorAll<HTMLInputElement>('input, textarea')].map(item => item.value).join(' ')

// Trang đã sang em Huy, có đúng một câu báo mà trình đọc màn hình cũng nghe được.
async function expectHuy() {
  await until(() => expect(document.body.textContent).toContain('Trần Quang Huy'))
  expect(document.body.textContent).not.toMatch(/Đỗ Lan Chi|lanchi6b/)
  const notices = [...document.querySelectorAll('[role=status], [role=alert]')].filter(item => /tài khoản khác/.test(item.textContent!))
  expect(notices, 'một câu báo máy vừa đăng nhập tài khoản khác').toHaveLength(1)
}
// Không có gì của em Chi tới tài khoản em Huy, kể cả khi có mạng lại hoặc chờ lâu.
async function expectNothingWritten(server: Server, secret?: string) {
  const from = server.calls.length
  window.dispatchEvent(new Event('online'))
  await skip(60_000)
  if (server.state.student) expect(server.calls.slice(from).filter(call => call.method !== 'GET')).toHaveLength(0)
  expect(server.state.attempts).toHaveLength(0)
  expect(server.state.self).toEqual({})
  expect(writes(server).filter(call => call.studentId !== '31')).toHaveLength(0)
  if (secret) expect(everything()).not.toContain(secret)
}

describe('mọi request học đều nói rõ là của em nào', () => {
  const checked = (server: Server) => server.calls.filter(call => !/\/auth\/(me|login|register)$/.test(call.path))

  it.each([
    ['/hoc'], ['/chuong-trinh'], [`/chuong-trinh/${ids.unit}`], [lessonUrl(ids.lesson, ids.quiz)], ['/tien-do'], ['/lich-su'], ['/lich-su?trang=1'], ['/tu-vung'], ['/tai-khoan'],
  ])('mở %s', async path => {
    const server = liveServer()
    await openPage(path)
    await h1(/./)
    await skip(1000)
    expect(checked(server).length).toBeGreaterThan(0)
    expect(checked(server).filter(call => call.studentId !== '31').map(call => `${call.method} ${call.path}`)).toEqual([])
  })

  it('lưu nháp, nộp, bài viết, xác nhận, Now I can, đổi mật khẩu, đăng xuất', async () => {
    const server = liveServer()
    const go = async (name: string) => { fireEvent.click(await screen.findByRole('link', { name: new RegExp(name) })); await h2(new RegExp(name)) }
    await openTyping()
    type(await box(1), 'is')
    type(await box(2), "don't")
    await skip(1500)
    press('Nộp bài')
    await screen.findByRole('heading', { name: 'Em đã nộp bài!' }, wait)
    fireEvent.click(within(screen.getByRole('navigation', { name: /[Đđ]ường dẫn|breadcrumb/i })).getByRole('link', { name: 'Unit 1' }))
    fireEvent.click(await screen.findByRole('checkbox', { name: 'talk about kites' }, wait))
    await until(() => expect(server.sent('PUT', /can-do/)).toHaveLength(1))
    fireEvent.click(document.querySelector(`main a[href^="${lessonUrl(ids.lessonTwo)}"]`)!)
    await go('Write about your kite')
    type(await screen.findByRole('textbox'), 'My kite is red.')
    await skip(1500)
    await go('Listen and read')
    fireEvent.click(await screen.findByRole('button', { name: 'Em đã học xong' }))
    await until(() => expect(server.sent('POST', /confirm$/)).toHaveLength(1))
    goTo('Tài khoản')
    await h1('Tài khoản')
    type(screen.getByLabelText('Mật khẩu hiện tại'), 'mat-khau-thu')
    type(screen.getByLabelText('Mật khẩu mới'), 'dieu-moi-88')
    type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'dieu-moi-88')
    press('Đổi mật khẩu')
    await screen.findByText(/Đã đổi mật khẩu/, {}, wait)
    fireEvent.click(screen.getAllByRole('button', { name: 'Đăng xuất' })[0])
    await h1('Đăng nhập')
    for (const [method, path] of [['POST', /attempts$/], ['PUT', /answers$/], ['POST', /submit$/], ['PUT', /self-assessment$/], ['PUT', /password$/], ['POST', /logout$/]] as const) {
      expect(server.sent(method, path).length, `${method} ${path}`).toBeGreaterThan(0)
    }
    expect(checked(server).filter(call => call.studentId !== '31').map(call => `${call.method} ${call.path}`)).toEqual([])
  })

  it('sau khi đổi tài khoản thì gửi theo em mới', async () => {
    const server = liveServer()
    await openTyping()
    await box(1)
    server.switchToHuy()
    await focus()
    await expectHuy()
    goTo('Chương trình học')
    await h1('Chương trình học')
    const from = server.calls.length
    goTo('Từ vựng')
    await h1('Từ vựng')
    await skip(1000)
    expect(server.calls.slice(from).length).toBeGreaterThan(0)
    expect(server.calls.slice(from).filter(call => call.studentId !== '77' && !/auth\/me$/.test(call.path))).toEqual([])
  })
})

describe('máy chủ báo đã đổi tài khoản', () => {
  it('đang gõ bài: dừng lưu hẳn, chuyển sang em mới và báo', async () => {
    const server = liveServer()
    await openTyping()
    type(await box(1), 'is')
    await skip(1500)
    server.switchToHuy()
    type(await box(1), 'is chữ của Chi')
    await skip(1500)
    await expectHuy()
    await expectNothingWritten(server, 'chữ của Chi')
  })

  it('chưa có lượt nào: không tạo lượt làm trong tài khoản em mới', async () => {
    const server = liveServer()
    await openTyping()
    await box(1)
    server.switchToHuy()
    type(await box(1), 'chữ của Chi')
    await skip(1500)
    await expectHuy()
    await expectNothingWritten(server, 'chữ của Chi')
  })

  it('đang viết bài tự luận cũng vậy', async () => {
    const server = liveServer()
    await openActivity(ids.writing, 'Write about your kite.')
    const editor = await screen.findByRole<HTMLTextAreaElement>('textbox', {}, wait)
    server.switchToHuy()
    type(editor, 'chữ của Chi')
    await skip(1500)
    await expectHuy()
    await expectNothingWritten(server, 'chữ của Chi')
  })

  it('bấm nộp: không báo đã nộp, không nộp gì cho em mới', async () => {
    const server = liveServer()
    await openTyping()
    type(await box(1), 'is')
    type(await box(2), "don't")
    server.switchToHuy()
    press('Nộp bài')
    await expectHuy()
    expect(screen.queryByText('Em đã nộp bài!')).toBeNull()
    await expectNothingWritten(server)
  })

  it('bấm nút hoặc chuyển trang: cũng chuyển sang em mới, chỉ một câu báo dù nhiều request cùng bị từ chối', async () => {
    const server = liveServer()
    await openPage('/hoc')
    await h1('Chào Đỗ Lan Chi!')
    server.switchToHuy()
    goTo('Tiến độ học tập')
    await expectHuy()
    const from = server.calls.length
    await skip(5000)
    expect(server.calls.length - from, 'không hỏi máy chủ lặp đi lặp lại').toBeLessThan(5)
  })

  it('bấm Đăng xuất ở trang của em cũ: em mới không bị đăng xuất', async () => {
    const server = liveServer()
    await openPage('/tai-khoan')
    await h1('Tài khoản')
    server.switchToHuy()
    fireEvent.click(screen.getAllByRole('button', { name: 'Đăng xuất' })[0])
    await expectHuy()
    expect(server.state.student?.student_id).toBe(huy.student_id)
  })

  it('em mới cũng vừa đăng xuất: về trang đăng nhập, bài của em cũ chỉ được gửi bằng tên em cũ', async () => {
    const server = liveServer()
    await openTyping()
    type(await box(1), 'is')
    server.switchToHuy()
    server.reply('GET', '/api/auth/me', () => { server.state.student = null; return undefined }, 1)
    await skip(1500)
    await h1('Đăng nhập')
    await expectNothingWritten(server)
  })

  it('request của em cũ đang gửi dở lúc đổi: phần lưu tiếp theo không được đi bằng tên em mới', async () => {
    const server = liveServer()
    await openTyping()
    const release = server.hold('POST', /\/attempts$/)
    type(await box(1), 'chữ của Chi')
    await skip(1500)
    expect(server.sent('POST', /\/attempts$/)).toHaveLength(1)
    server.switchToHuy()
    await focus()
    await expectHuy()
    await release()
    await skip(1500)
    await expectNothingWritten(server, 'chữ của Chi')
    await expectHuy()
  })
})

describe('kiểm phiên khi cửa sổ nhận tiêu điểm', () => {
  it('hai cửa sổ cạnh nhau: bấm lại vào trang là thấy đúng em đang đăng nhập, trước khi gõ gì', async () => {
    const server = liveServer()
    await openTyping()
    type(await box(1), 'chữ của Chi')
    server.switchToHuy()
    await focus()
    await expectHuy()
    await expectNothingWritten(server, 'chữ của Chi')
  })

  it('vẫn là em đó thì không đổi gì: chữ đang gõ còn nguyên và được lưu, không báo', async () => {
    const server = liveServer()
    await openTyping()
    type(await box(1), 'is')
    const before = server.sent('GET', '/api/auth/me').length
    await focus()
    await until(() => expect(server.sent('GET', '/api/auth/me').length).toBeGreaterThan(before))
    expect((await box(1)).value).toBe('is')
    expect(document.body.textContent).not.toMatch(/tài khoản khác/)
    await skip(1500)
    await until(() => expect(server.state.attempts.at(-1)?.values).toEqual({ 31: 'is' }))
  })

  it('phiên đã hết: sang trang đăng nhập', async () => {
    const server = liveServer()
    await openPage('/tien-do')
    await h1('Tiến độ học tập')
    server.state.student = null
    await focus()
    await h1('Đăng nhập')
  })

  it('mất mạng lúc kiểm: giữ nguyên trang đang học', async () => {
    const server = liveServer()
    await openTyping()
    type(await box(1), 'is')
    const before = server.sent('GET', '/api/auth/me').length
    server.reply('GET', '/api/auth/me', 'network', 1)
    await focus()
    await until(() => expect(server.sent('GET', '/api/auth/me').length).toBeGreaterThan(before))
    expect((await box(1)).value).toBe('is')
    expect(document.body.textContent).toContain('Đỗ Lan Chi')
  })
})
