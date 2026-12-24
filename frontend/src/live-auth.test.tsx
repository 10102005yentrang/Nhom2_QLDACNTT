// Tài khoản và phiên đăng nhập của học sinh thật (contract mục 1, 3; FR-01).
import { describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { button, fail, h1, h2, ids, lessonUrl, livePage, liveServer, openPage, pageText, password, press, skip, type, until } from './live.test.helper'

livePage()

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label)
// Lời báo lỗi gắn với ô, thứ mà trình đọc màn hình đọc cùng ô đó.
const errorOf = (label: string) => field(label).getAttribute('aria-invalid') !== 'true' ? ''
  : (field(label).getAttribute('aria-describedby') ?? '').split(' ').map(id => document.getElementById(id)?.textContent ?? '').join(' ').trim()

async function fillLogin(username: string, secret: string) {
  type(await screen.findByLabelText('Tên đăng nhập'), username)
  type(field('Mật khẩu'), secret)
}
const signIn = async (username = 'lanchi6b', secret = password) => { await fillLogin(username, secret); press(/^Đăng nhập/) }
async function fillRegistration(values: Partial<Record<string, string>> = {}) {
  await h1('Tạo tài khoản')
  const all = { 'Họ và tên': 'Lê Gia Bảo', 'Tên đăng nhập': 'giabao6c', 'Mật khẩu': 'dieu-giay-7', 'Nhập lại mật khẩu': 'dieu-giay-7', ...values }
  for (const [label, value] of Object.entries(all)) type(field(label), value!)
}

describe('đăng ký', () => {
  it('đăng ký xong thì vào học luôn, và không gửi ô nhập lại mật khẩu', async () => {
    const server = liveServer({ signedIn: false })
    await openPage('/dang-ky')
    await fillRegistration()
    press(/^Tạo tài khoản/)
    await h1('Chào Lê Gia Bảo!')
    expect(window.location.pathname).toBe('/hoc')
    expect(server.sent('POST', '/api/auth/register').map(call => call.body)).toEqual([{ full_name: 'Lê Gia Bảo', username: 'giabao6c', password: 'dieu-giay-7' }])
  })

  it('bỏ trống thì báo ở từng ô và chưa gửi gì', async () => {
    const server = liveServer({ signedIn: false })
    await openPage('/dang-ky')
    await h1('Tạo tài khoản')
    press(/^Tạo tài khoản/)
    for (const label of ['Họ và tên', 'Tên đăng nhập', 'Mật khẩu', 'Nhập lại mật khẩu']) expect(errorOf(label), label).not.toBe('')
    expect(server.sent('POST', /register/)).toHaveLength(0)
  })

  it.each([
    ['tên có dấu', { 'Tên đăng nhập': 'giảbảo' }, 'Tên đăng nhập'],
    ['tên quá ngắn', { 'Tên đăng nhập': 'gb' }, 'Tên đăng nhập'],
    ['mật khẩu 5 ký tự', { 'Mật khẩu': '12345', 'Nhập lại mật khẩu': '12345' }, 'Mật khẩu'],
    ['nhập lại không khớp', { 'Nhập lại mật khẩu': 'dieu-giay-8' }, 'Nhập lại mật khẩu'],
  ])('%s: báo đúng ô, chưa gửi', async (_, values, label) => {
    const server = liveServer({ signedIn: false })
    await openPage('/dang-ky')
    await fillRegistration(values as Record<string, string>)
    press(/^Tạo tài khoản/)
    expect(errorOf(label)).not.toBe('')
    expect(server.sent('POST', /register/)).toHaveLength(0)
  })

  it('tên có chữ hoa vẫn đăng ký được vì máy chủ tự đổi thành chữ thường', async () => {
    const server = liveServer({ signedIn: false })
    await openPage('/dang-ky')
    await fillRegistration({ 'Tên đăng nhập': ' GiaBao6C ' })
    press(/^Tạo tài khoản/)
    await h1('Chào Lê Gia Bảo!')
    expect(server.state.student!.username).toBe('giabao6c')
  })

  it('mật khẩu có khoảng trắng được gửi nguyên văn', async () => {
    const server = liveServer({ signedIn: false })
    await openPage('/dang-ky')
    await fillRegistration({ 'Mật khẩu': ' dieu giay ', 'Nhập lại mật khẩu': ' dieu giay ' })
    press(/^Tạo tài khoản/)
    await h1('Chào Lê Gia Bảo!')
    expect(server.sent('POST', /register/)[0].body.password).toBe(' dieu giay ')
  })

  it('tên đã có người dùng: báo ở ô tên, giữ những gì đã gõ', async () => {
    liveServer({ signedIn: false })
    await openPage('/dang-ky')
    await fillRegistration({ 'Tên đăng nhập': 'lanchi6b' })
    press(/^Tạo tài khoản/)
    await until(() => expect(errorOf('Tên đăng nhập')).not.toBe(''))
    expect(field('Họ và tên').value).toBe('Lê Gia Bảo')
    expect(field('Tên đăng nhập').value).toBe('lanchi6b')
    expect(button(/^Tạo tài khoản/).disabled).toBe(false)
  })

  it('lỗi từng ô do máy chủ trả được đặt đúng ô', async () => {
    const server = liveServer({ signedIn: false })
    server.reply('POST', '/api/auth/register', fail(400, 'VALIDATION_ERROR', 'Thông tin chưa hợp lệ', { fields: { full_name: 'Họ tên cần 1–150 ký tự', password: 'Mật khẩu cần 6–128 ký tự' } }))
    await openPage('/dang-ky')
    await fillRegistration()
    press(/^Tạo tài khoản/)
    await until(() => expect(errorOf('Họ và tên')).toContain('1–150'))
    expect(errorOf('Mật khẩu')).toContain('6–128')
    expect(errorOf('Tên đăng nhập')).toBe('')
  })
})

describe('đăng nhập', () => {
  it('đúng thì vào trang chủ, gửi đúng hai trường', async () => {
    const server = liveServer({ signedIn: false })
    await openPage('/dang-nhap')
    await signIn()
    await h1('Chào Đỗ Lan Chi!')
    expect(window.location.pathname).toBe('/hoc')
    expect(server.sent('POST', '/api/auth/login').map(call => call.body)).toEqual([{ username: 'lanchi6b', password }])
  })

  it('bỏ trống thì báo từng ô, chưa gửi', async () => {
    const server = liveServer({ signedIn: false })
    await openPage('/dang-nhap')
    await h1('Đăng nhập')
    press(/^Đăng nhập/)
    expect(errorOf('Tên đăng nhập')).not.toBe('')
    expect(errorOf('Mật khẩu')).not.toBe('')
    expect(server.sent('POST', /login/)).toHaveLength(0)
  })

  it('sai mật khẩu: hiện lời của máy chủ, ở lại trang, giữ tên đã gõ, thử lại được', async () => {
    liveServer({ signedIn: false })
    await openPage('/dang-nhap')
    await signIn('lanchi6b', 'nham-roi')
    expect((await screen.findByRole('alert')).textContent).toBe('Tên đăng nhập hoặc mật khẩu chưa đúng')
    expect(window.location.pathname).toBe('/dang-nhap')
    expect(field('Tên đăng nhập').value).toBe('lanchi6b')
    await signIn()
    await h1('Chào Đỗ Lan Chi!')
  })

  it('bấm hai lần liền chỉ gửi một lần', async () => {
    const server = liveServer({ signedIn: false })
    const release = server.hold('POST', '/api/auth/login')
    await openPage('/dang-nhap')
    await fillLogin('lanchi6b', password)
    const submit = button(/^Đăng nhập/)
    fireEvent.click(submit)
    fireEvent.click(submit)
    await release()
    await h1('Chào Đỗ Lan Chi!')
    expect(server.sent('POST', '/api/auth/login')).toHaveLength(1)
  })

  it('429: hiện lời nhắc, khóa nút trong lúc chờ rồi mở lại', async () => {
      const server = liveServer({ signedIn: false })
    server.reply('POST', '/api/auth/login', fail(429, 'TOO_MANY_ATTEMPTS', 'Em nhập sai nhiều lần. Em chờ 2 phút nhé.', { retryAfter: 120 }), 1)
    await openPage('/dang-nhap')
    await signIn()
    expect((await screen.findByRole('alert')).textContent).toContain('chờ 2 phút')
    const submit = document.querySelector<HTMLButtonElement>('form button[type=submit]')!
    expect(submit.disabled).toBe(true)
    await skip(110_000)
    expect(submit.disabled).toBe(true)
    expect(server.sent('POST', '/api/auth/login')).toHaveLength(1)
    await skip(15_000)
    expect(submit.disabled).toBe(false)
    fireEvent.click(submit)
    await h1('Chào Đỗ Lan Chi!')
  })

  it.each([
    ['mất mạng', 'network' as const],
    ['máy chủ hỏng', fail(503, 'DB_UNAVAILABLE', 'Không kết nối được MySQL')],
  ])('%s: nói lời học sinh hiểu được, không lộ chuyện kỹ thuật', async (_, reply) => {
    const server = liveServer({ signedIn: false })
    server.reply('POST', '/api/auth/login', reply, 1)
    await openPage('/dang-nhap')
    await signIn()
    const { textContent } = await screen.findByRole('alert')
    expect(textContent!.length).toBeGreaterThan(10)
    expect(textContent).not.toMatch(/MySQL|fetch|server|API|cổng|\b50\d\b/i)
    press(/^Đăng nhập/)
    await h1('Chào Đỗ Lan Chi!')
  })
})

describe('giữ và mất phiên', () => {
  it('chưa đăng nhập mà mở bài thì sang đăng nhập, xong quay lại đúng bài', async () => {
    liveServer({ signedIn: false })
    await openPage(lessonUrl(ids.lesson, ids.typing))
    await h1('Đăng nhập')
    await signIn()
    await h2('Fill in the gaps.')
    expect(window.location.pathname + window.location.search).toBe(lessonUrl(ids.lesson, ids.typing))
  })

  it('tải lại trang khi còn phiên thì vẫn ở trang đó, và không lưu gì về học sinh vào trình duyệt', async () => {
    liveServer()
    await openPage('/lich-su')
    await h1('Lịch sử làm bài')
    expect(window.location.pathname).toBe('/lich-su')
    expect(JSON.stringify({ ...localStorage })).not.toMatch(/lanchi6b|Lan Chi/)
    expect(JSON.stringify({ ...sessionStorage })).not.toMatch(/lanchi6b|Lan Chi/)
  })

  it('mất mạng lúc mở trang: không báo là đã đăng xuất, thử lại thì vào được', async () => {
    const server = liveServer()
    server.reply('GET', '/api/auth/me', 'network', 1)
    await openPage('/hoc')
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }))
    await h1('Chào Đỗ Lan Chi!')
    expect(window.location.pathname).toBe('/hoc')
  })

  it('hết phiên giữa chừng: sang đăng nhập có lời giải thích, đăng nhập lại về đúng chỗ', async () => {
    const server = liveServer()
    await openPage('/chuong-trinh')
    await h1('Chương trình học')
    server.state.student = null
    fireEvent.click(screen.getByRole('link', { name: 'Lịch sử làm bài' }))
    await h1('Đăng nhập')
    expect(screen.getByRole('status').textContent).toMatch(/hết phiên/)
    await signIn()
    await h1('Lịch sử làm bài')
  })

  it('máy dùng chung: tab khác đăng nhập em khác thì tab này đổi theo', async () => {
    const server = liveServer()
    await openPage('/tai-khoan')
    await h1('Tài khoản')
    server.state.student = { student_id: 77, username: 'quanghuy', full_name: 'Trần Quang Huy' }
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
    await until(() => expect(pageText()).toContain('Trần Quang Huy'))
    expect(document.body.textContent).not.toContain('Đỗ Lan Chi')
  })
})

describe('đăng xuất', () => {
  it('gọi máy chủ, về trang đăng nhập; mở lại trang học thì phải đăng nhập', async () => {
    const server = liveServer()
    await openPage('/tai-khoan')
    await h1('Tài khoản')
    fireEvent.click(screen.getAllByRole('button', { name: 'Đăng xuất' })[0])
    await h1('Đăng nhập')
    expect(server.sent('POST', '/api/auth/logout')).toHaveLength(1)
    expect(document.body.textContent).not.toContain('Đỗ Lan Chi')
    cleanup()
    await openPage('/tien-do')
    await h1('Đăng nhập')
  })

  it('máy chủ chưa xóa được phiên thì không nói là đã đăng xuất', async () => {
    const server = liveServer()
    server.reply('POST', '/api/auth/logout', 'network', 1)
    await openPage('/tai-khoan')
    await h1('Tài khoản')
    fireEvent.click(screen.getAllByRole('button', { name: 'Đăng xuất' })[0])
    const dialog = await screen.findByRole('dialog')
    expect(dialog.textContent).toMatch(/Chưa đăng xuất được/)
    expect(window.location.pathname).toBe('/tai-khoan')
    press('Thử lại')
    await h1('Đăng nhập')
  })

  it('em sau đăng nhập trên cùng máy không bị đưa vào trang em trước đang mở', async () => {
    liveServer()
    await openPage(lessonUrl(ids.lesson, ids.quiz))
    await h2('Read about the kite club.')
    fireEvent.click(screen.getAllByRole('button', { name: 'Đăng xuất' })[0])
    await h1('Đăng nhập')
    await signIn()
    await h1('Chào Đỗ Lan Chi!')
    expect(window.location.pathname).toBe('/hoc')
  })
})
