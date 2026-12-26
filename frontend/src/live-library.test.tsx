// Lịch sử làm bài, tra từ, tài khoản và đổi mật khẩu (FR-04, FR-11; contract API 13, 14, 19, 20).
import { describe, expect, it } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { button, fail, h1, h2, ids, lessonUrl, livePage, liveServer, openPage, pageText, press, skip, type, until, wait } from './live.test.helper'

livePage()

describe('lịch sử làm bài', () => {
  const rows = () => within(screen.getByRole('main')).getAllByRole('listitem')

  it('chưa nộp bài nào thì nói rõ và chỉ đường vào học', async () => {
    liveServer()
    await openPage('/lich-su')
    await h1('Lịch sử làm bài')
    await screen.findByText(/Chưa có lượt/)
    expect(within(screen.getByRole('main')).getByRole('link', { name: /Chọn bài học/ }).getAttribute('href')).toBe('/chuong-trinh')
  })

  it('mới nhất trước, kèm Unit, bài học, điểm; không có nháp', async () => {
    const server = liveServer()
    server.submitted(ids.quiz, { 1: 'TRUE', 2: 'TRUE' })
    server.submitted(ids.typing, { 31: 'is', 32: "don't" })
    server.draft(ids.several, { 51: ['C1'] })
    await openPage('/lich-su')
    await until(() => expect(rows()).toHaveLength(2))
    expect(rows()[0].textContent).toMatch(/Fill in the gaps\..*Unit 1.*Morning Wind.*100 \/ 100/)
    expect(rows()[1].textContent).toMatch(/Read about the kite club\..*50 \/ 100/)
    expect(pageText()).toContain('2 lượt')
  })

  it('nhiều hơn một trang thì lật được, và trang nằm trên đường dẫn', async () => {
    const server = liveServer()
    for (let count = 0; count < 23; count += 1) server.submitted(ids.quiz, { 1: 'TRUE', 2: count ? 'TRUE' : 'FALSE' })
    await openPage('/lich-su')
    await until(() => expect(rows()).toHaveLength(20))
    expect(pageText()).toContain('23 lượt')
    expect(button(/Mới hơn/).disabled).toBe(true)
    press(/Cũ hơn/)
    await until(() => expect(rows()).toHaveLength(3))
    expect(rows()[2].textContent).toContain('100 / 100')
    expect(button(/Cũ hơn/).disabled).toBe(true)
    expect(window.location.search).not.toBe('')
    press(/Mới hơn/)
    await until(() => expect(rows()).toHaveLength(20))
  })

  it('xem lại một lượt: điểm, câu đã chọn, đáp án đúng, và mở lại bài', async () => {
    const server = liveServer()
    const id = server.submitted(ids.matching, { 11: 'C1', 12: 'C1' })
    await openPage('/lich-su')
    fireEvent.click(await screen.findByRole('link', { name: /Match the animals/ }))
    await screen.findByText('goldfish')
    expect(window.location.pathname).toBe(`/lich-su/${id}`)
    expect(pageText()).toMatch(/(?<!\d)33 \/ 100/)
    expect(pageText()).toContain('1/3')
    expect(pageText()).toMatch(/parrot.*It lives in water\..*It can fly\./)
    expect(pageText()).toMatch(/1 câu chưa trả lời/)
    expect(pageText()).not.toMatch(/\bC[123]\b/)
    expect((await screen.findByRole('link', { name: /Mở lại bài này/ })).getAttribute('href')).toBe(lessonUrl(ids.lesson, ids.matching))
  })

  it('bài đã gỡ vẫn xem được điểm và câu trả lời, không có nút mở lại', async () => {
    const server = liveServer()
    const id = server.submitted(ids.typing, { 31: 'are', 32: "don't" })
    server.reply('GET', `/api/activities/${ids.typing}`, fail(404, 'ACTIVITY_NOT_FOUND', 'Không tìm thấy hoạt động'))
    await openPage(`/lich-su/${id}`)
    await screen.findByText(/không mở được/, {}, wait)
    expect(pageText()).toMatch(/50 \/ 100/)
    expect(pageText()).toMatch(/are.*is/)
    expect(screen.queryByRole('link', { name: /Mở lại bài này/ })).toBeNull()
  })

  it('lượt của người khác hoặc không có: báo không tìm thấy', async () => {
    liveServer()
    await openPage('/lich-su/99999')
    await h1(/Không tìm thấy/)
  })

  it('mất mạng thì có nút thử lại, không báo là chưa làm bài nào', async () => {
    const server = liveServer()
    server.submitted(ids.quiz, { 1: 'TRUE', 2: 'TRUE' })
    server.reply('GET', '/api/attempts', 'network', 1)
    await openPage('/lich-su')
    const retry = await screen.findByRole('button', { name: 'Thử lại' })
    expect(pageText()).not.toMatch(/Chưa có lượt/)
    fireEvent.click(retry)
    await until(() => expect(rows()).toHaveLength(1))
  })
})

describe('tra từ', () => {
  const search = (text: string) => type(screen.getByRole('searchbox'), text)
  const words = () => screen.queryAllByRole('heading', { level: 3 }).map(item => item.textContent)

  it('mở trang thấy từ của Unit đang học với phiên âm, nghĩa, ví dụ', async () => {
    liveServer()
    await openPage('/tu-vung')
    await h1('Từ vựng')
    await screen.findByRole('heading', { name: 'breeze' })
    for (const text of ['/briːz/', 'gió nhẹ', 'A breeze is good for kites.']) expect(screen.getByText(text)).toBeTruthy()
    expect(words()).toEqual(['breeze', 'string'])
  })

  it('phần mở sau cùng là Review thì vẫn mở ở Unit, vì Review không có danh sách từ', async () => {
    liveServer({ change: ({ units }) => { units.find(unit => unit.unit_id === ids.review)!.access = 'OPEN' } })
    await openPage('/tu-vung')
    await screen.findByRole('heading', { name: 'breeze' })
    const chosen = screen.getByRole<HTMLSelectElement>('combobox')
    expect([chosen.value, within(chosen).getAllByRole('option').at(-1)!.textContent]).toEqual([String(ids.unit), 'Review 1 – Look Back One'])
  })

  it('chỉ mở Review thì chọn sẵn tất cả', async () => {
    liveServer({ change: ({ units }) => { for (const unit of units) unit.access = unit.unit_id === ids.review ? 'OPEN' : 'LOCKED' } })
    await openPage('/tu-vung')
    await screen.findByText('Em muốn tìm từ nào?')
    expect(screen.getByRole<HTMLSelectElement>('combobox').value).toBe('all')
  })

  it('tìm bằng nghĩa không dấu; gõ nhanh không gửi mỗi chữ một lần', async () => {
    const server = liveServer()
    await openPage('/tu-vung')
    await screen.findByRole('heading', { name: 'breeze' })
    const before = server.sent('GET', '/api/vocabulary').length
    for (const text of ['s', 'so', 'soi', 'soi ', 'soi d', 'soi da', 'soi day']) { search(text); await skip(100) }
    await skip(1000)
    await until(() => expect(words()).toEqual(['string']))
    expect(server.sent('GET', '/api/vocabulary').length - before).toBeLessThanOrEqual(2)
    expect(server.sent('GET', '/api/vocabulary').at(-1)!.query.get('q')).toBe('soi day')
  })

  it('không có từ nào thì nói rõ; ký tự lạ không làm hỏng', async () => {
    const server = liveServer()
    await openPage('/tu-vung')
    await screen.findByRole('heading', { name: 'breeze' })
    search('100% &x=1')
    await skip(1000)
    await screen.findByText(/Không tìm thấy từ/)
    expect(server.sent('GET', '/api/vocabulary').at(-1)!.query.get('q')).toBe('100% &x=1')
  })

  it('kết quả tìm trước về trễ không đè lên kết quả sau', async () => {
    const server = liveServer()
    await openPage('/tu-vung')
    await screen.findByRole('heading', { name: 'breeze' })
    const release = server.hold('GET', '/api/vocabulary')
    search('breeze')
    await skip(1000)
    search('string')
    await skip(1000)
    await until(() => expect(words()).toEqual(['string']))
    await release()
    await skip(100)
    expect(words()).toEqual(['string'])
  })

  it('chọn được mọi Unit đã mở, không có Unit khóa trong danh sách', async () => {
    liveServer()
    await openPage('/tu-vung')
    await screen.findByRole('heading', { name: 'breeze' })
    const options = within(screen.getByRole('combobox')).getAllByRole('option').map(item => item.textContent)
    expect(options.join('|')).toContain('Sunny Kites')
    expect(options.join('|')).not.toMatch(/Paper Boats|Moon Garden/)
  })

  it('tìm lỗi thì báo và thử lại được', async () => {
    const server = liveServer()
    server.reply('GET', '/api/vocabulary', 'network', 1)
    await openPage('/tu-vung')
    await screen.findByRole('alert', {}, wait)
    press('Thử lại')
    await screen.findByRole('heading', { name: 'breeze' })
  })

  it('từ có âm thanh thì có nút nghe', async () => {
    liveServer({ change: ({ words: list }) => { list[0].audio = { media_id: 9, media_type: 'AUDIO', url: '/media/breeze.mp3', duration_sec: 1 } } })
    await openPage('/tu-vung')
    await screen.findByRole('heading', { name: 'breeze' })
    expect(screen.getAllByRole('button', { name: /^Nghe/ })).toHaveLength(1)
  })
})

describe('tài khoản', () => {
  const fill = (current: string, next: string, again = next) => {
    type(screen.getByLabelText('Mật khẩu hiện tại'), current)
    type(screen.getByLabelText('Mật khẩu mới'), next)
    type(screen.getByLabelText('Nhập lại mật khẩu mới'), again)
  }
  const invalid = (label: string) => screen.getByLabelText(label).getAttribute('aria-invalid') === 'true'

  async function open() {
    await openPage('/tai-khoan')
    await h1('Tài khoản')
    await h2('Đổi mật khẩu')
  }

  it('hiện tên và tên đăng nhập của học sinh thật', async () => {
    liveServer()
    await open()
    expect(pageText()).toContain('Đỗ Lan Chi')
    expect(pageText()).toContain('lanchi6b')
  })

  it('đổi mật khẩu: gửi đúng hai trường, báo xong, xóa ô, vẫn ở trong tài khoản', async () => {
    const server = liveServer()
    await open()
    fill('mat-khau-thu', 'dieu-moi-88')
    press('Đổi mật khẩu')
    await screen.findByText(/Đã đổi mật khẩu/, {}, wait)
    expect(server.sent('PUT', '/api/auth/password').map(call => call.body)).toEqual([{ current_password: 'mat-khau-thu', new_password: 'dieu-moi-88' }])
    expect(screen.getByLabelText<HTMLInputElement>('Mật khẩu mới').value).toBe('')
    expect(window.location.pathname).toBe('/tai-khoan')
  })

  it('sai mật khẩu hiện tại: báo ở đúng ô, không bị đăng xuất', async () => {
    liveServer()
    await open()
    fill('nham-roi', 'dieu-moi-88')
    press('Đổi mật khẩu')
    await until(() => expect(invalid('Mật khẩu hiện tại')).toBe(true))
    expect(window.location.pathname).toBe('/tai-khoan')
    expect(pageText()).not.toContain('Đã đổi mật khẩu')
  })

  it.each([
    ['mới quá ngắn', ['mat-khau-thu', '12345', '12345'], 'Mật khẩu mới'],
    ['trùng mật khẩu cũ', ['mat-khau-thu', 'mat-khau-thu', 'mat-khau-thu'], 'Mật khẩu mới'],
    ['nhập lại không khớp', ['mat-khau-thu', 'dieu-moi-88', 'dieu-moi-89'], 'Nhập lại mật khẩu mới'],
  ])('%s: báo đúng ô, chưa gửi', async (_, [current, next, again], label) => {
    const server = liveServer()
    await open()
    fill(current, next, again)
    press('Đổi mật khẩu')
    expect(invalid(label)).toBe(true)
    expect(server.sent('PUT', '/api/auth/password')).toHaveLength(0)
  })

  it('nhập sai quá nhiều lần (429): hiện lời nhắc và khóa nút, không đăng xuất', async () => {
    const server = liveServer()
    server.reply('PUT', '/api/auth/password', fail(429, 'TOO_MANY_ATTEMPTS', 'Em nhập sai nhiều lần. Em chờ 5 phút nhé.', { retryAfter: 300 }), 1)
    await open()
    fill('nham-roi', 'dieu-moi-88')
    press('Đổi mật khẩu')
    expect((await screen.findByRole('alert', {}, wait)).textContent).toContain('chờ 5 phút')
    expect(document.querySelector<HTMLButtonElement>('form button[type=submit]')!.disabled).toBe(true)
    expect(window.location.pathname).toBe('/tai-khoan')
  })
})
