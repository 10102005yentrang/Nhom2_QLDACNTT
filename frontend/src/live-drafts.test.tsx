// Tự lưu và khôi phục bài đang làm (FR-06; contract mục 5): không mất chữ, không báo lưu khi chưa lưu.
import { describe, expect, it } from 'vitest'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { fail, h1, h2, ids, lessonUrl, livePage, liveServer, openActivity, openPage, pageText, press, skip, type, until, wait } from './live.test.helper'

livePage()

const box = (number: number) => screen.findByRole<HTMLInputElement>('textbox', { name: `Câu ${number}` }, wait)
const saves = (server: ReturnType<typeof liveServer>) => server.sent('PUT', /answers$/)
const stored = (server: ReturnType<typeof liveServer>) => server.state.attempts.at(-1)?.values
const openTyping = () => openActivity(ids.typing, 'Fill in the gaps.')

describe('tự lưu', () => {
  it('chỉ mở bài xem thì không tạo lượt làm', async () => {
    const server = liveServer()
    await openTyping()
    await box(1)
    await skip(5000)
    expect(server.calls.filter(call => call.method !== 'GET')).toHaveLength(0)
    expect(pageText()).not.toContain('Đã lưu')
  })

  it('gõ liên tục chỉ tạo một lượt, gộp lần lưu, rồi báo "Đã lưu"', async () => {
    const server = liveServer()
    await openTyping()
    const input = await box(1)
    for (const text of ['i', 'is', 'is ', 'is n']) { type(input, text); await skip(100) }
    expect(pageText()).not.toContain('Đã lưu')
    await skip(3000)
    await until(() => expect(pageText()).toContain('Đã lưu'))
    expect(server.sent('POST', /\/attempts$/)).toHaveLength(1)
    expect(saves(server).length).toBeLessThanOrEqual(2)
    expect(stored(server)).toEqual({ 31: 'is n' })
  })

  it('chỉ báo "Đã lưu" sau khi máy chủ nhận', async () => {
    const server = liveServer()
    const release = server.hold('PUT', /answers$/)
    await openTyping()
    type(await box(1), 'is')
    await skip(3000)
    expect(saves(server)).toHaveLength(1)
    expect(pageText()).not.toContain('Đã lưu')
    await release()
    await until(() => expect(pageText()).toContain('Đã lưu'))
  })

  it('xóa hết chữ thì gửi null để máy chủ xóa câu trả lời', async () => {
    const server = liveServer()
    server.draft(ids.typing, { 31: 'is' })
    await openTyping()
    type(await box(1), '')
    await until(() => expect(saves(server).at(-1)?.body).toEqual({ answers: [{ question_id: 31, value: null }] }))
    expect(stored(server)).toEqual({ 31: null })
  })

  it('đã lưu rồi sửa tiếp thì "Đã lưu" biến mất ngay', async () => {
    liveServer()
    await openTyping()
    type(await box(1), 'is')
    await skip(3000)
    await until(() => expect(pageText()).toContain('Đã lưu'))
    type(await box(1), 'isn')
    expect(pageText()).not.toContain('Đã lưu')
  })
})

describe('mạng xấu', () => {
  it('lưu lỗi: không báo "Đã lưu", chữ vẫn còn, "Thử lưu lại" thì lưu được', async () => {
    const server = liveServer()
    const recover = server.reply('PUT', /answers$/, 'network')
    await openTyping()
    type(await box(1), 'is')
    await skip(1500)
    await until(() => expect(pageText()).toMatch(/Chưa lưu được/))
    expect(pageText()).not.toContain('Đã lưu')
    expect((await box(1)).value).toBe('is')
    recover()
    press('Thử lưu lại')
    await until(() => expect(pageText()).toContain('Đã lưu'))
    expect(stored(server)).toEqual({ 31: 'is' })
  })

  it('có mạng lại thì tự lưu, không cần bấm', async () => {
    const server = liveServer()
    const recover = server.reply('POST', /\/attempts$/, 'network')
    await openTyping()
    type(await box(1), 'is')
    await skip(1500)
    await until(() => expect(pageText()).toMatch(/Chưa lưu được/))
    recover()
    await skip(60_000)
    await until(() => expect(pageText()).toContain('Đã lưu'))
    expect(stored(server)).toEqual({ 31: 'is' })
    expect(server.state.attempts).toHaveLength(1)
  })

  it('máy chủ bận (503) cũng không báo đã lưu, và không lộ chuyện kỹ thuật', async () => {
    const server = liveServer()
    server.reply('PUT', /answers$/, fail(503, 'DB_UNAVAILABLE', 'Không kết nối được MySQL'))
    await openTyping()
    type(await box(1), 'is')
    await skip(1500)
    await until(() => expect(pageText()).toMatch(/Chưa lưu được/))
    expect(pageText()).not.toMatch(/MySQL|Đã lưu/)
  })

  it('câu trả lời về trễ không ghi đè chữ gõ sau, và chữ gõ sau vẫn được lưu', async () => {
    const server = liveServer()
    await openTyping()
    const releaseOpen = server.hold('POST', /\/attempts$/)
    type(await box(1), 'i')
    type(await box(1), 'is')
    await releaseOpen()
    expect((await box(1)).value).toBe('is')
    const releaseSave = server.hold('PUT', /answers$/)
    await skip(1500)
    expect(saves(server)).toHaveLength(1)
    type(await box(1), 'is not')
    type(await box(2), "don't")
    const releaseNext = server.hold('PUT', /answers$/)
    await releaseSave()
    expect((await box(1)).value).toBe('is not')
    expect(pageText(), 'chữ gõ sau chưa được máy chủ xác nhận').not.toContain('Đã lưu')
    await skip(3000)
    await releaseNext()
    await until(() => expect(pageText()).toContain('Đã lưu'))
    expect(stored(server)).toEqual({ 31: 'is not', 32: "don't" })
  })

  it('nộp ngay khi vừa gõ thì chữ cuối vẫn có trong bài nộp', async () => {
    const server = liveServer()
    await openTyping()
    type(await box(1), 'is')
    type(await box(2), "don't")
    press('Nộp bài')
    await screen.findByRole('heading', { name: 'Em đã nộp bài!' }, wait)
    expect(stored(server)).toEqual({ 31: 'is', 32: "don't" })
    await skip(5000)
    expect(server.calls.filter(call => /answers$/.test(call.path))).toHaveLength(0) // không lưu nháp vào lượt đã nộp
  })
})

describe('khôi phục', () => {
  it('tải lại trang thì mọi dạng câu trả lời đang làm hiện lại', async () => {
    const server = liveServer()
    server.draft(ids.quiz, { 1: 'FALSE' })
    server.draft(ids.fields, { 41: { F02: 'am' } })
    server.draft(ids.several, { 51: ['C1', 'C2'] })
    server.draft(ids.sorting, { 22: 'C2' })
    await openActivity(ids.quiz, 'Read about the kite club.')
    await until(() => expect(screen.getAllByRole('button', { pressed: true }).map(item => item.textContent)).toEqual([expect.stringContaining('False')]))
    cleanup()
    await openActivity(ids.fields, 'Complete the chat.')
    expect((await screen.findByRole<HTMLInputElement>('textbox', { name: /\(2\)/ })).value).toBe('am')
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: /\(1\)/ }).value).toBe('')
    cleanup()
    await openActivity(ids.several, 'Choose the toys.')
    await until(() => expect(within(screen.getByRole('main')).getAllByRole('button', { pressed: true })).toHaveLength(2))
    cleanup()
    await openActivity(ids.sorting, 'Sort the words.')
    expect((await screen.findByRole('button', { name: /tiger/ })).textContent).toContain('Animal')
    expect(server.calls.filter(call => call.method !== 'GET')).toHaveLength(0)
  })

  it('làm tiếp bài dở thì lưu vào đúng lượt cũ, chỉ gửi câu vừa đổi', async () => {
    const server = liveServer()
    const draft = server.draft(ids.typing, { 31: 'is' })
    await openTyping()
    expect((await box(1)).value).toBe('is')
    type(await box(2), "don't")
    await until(() => expect(saves(server)).toHaveLength(1))
    expect(saves(server)[0]).toMatchObject({ path: `/api/attempts/${draft.attempt_id}/answers`, body: { answers: [{ question_id: 32, value: "don't" }] } })
    expect(server.state.attempts).toHaveLength(1)
  })

  it('gõ xong chuyển bài ngay rồi quay lại: chữ còn nguyên và đã lưu', async () => {
    const server = liveServer()
    await openTyping()
    type(await box(1), 'is')
    fireEvent.click(screen.getByRole('link', { name: /Sort the words/ }))
    await h2('Sort the words.')
    await until(() => expect(stored(server)).toEqual({ 31: 'is' }))
    fireEvent.click(screen.getByRole('link', { name: /Fill in the gaps/ }))
    await h2('Fill in the gaps.')
    expect((await box(1)).value).toBe('is')
  })

  it('mất mạng, chuyển trang rồi quay lại khi chưa lưu được: chữ vẫn còn', async () => {
    const server = liveServer()
    const recover = server.reply('PUT', /answers$/, 'network')
    await openTyping()
    type(await box(1), 'is')
    await skip(1500)
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Điều hướng chính' })).getByRole('link', { name: 'Tiến độ học tập' }))
    await h1('Tiến độ học tập')
    recover()
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Điều hướng chính' })).getByRole('link', { name: 'Chương trình học' }))
    await h1('Chương trình học')
    await skip(35_000)
    await until(() => expect(stored(server)).toEqual({ 31: 'is' }))
  })

  it('hai tab cùng một bài: tab sau thấy câu của tab trước, không xóa mất', async () => {
    const server = liveServer()
    await openTyping()
    await box(1)
    server.draft(ids.typing, { 31: 'is' }) // tab kia vừa trả lời câu 1
    type(await box(2), "don't")
    await skip(3000)
    await until(() => expect(stored(server)).toEqual({ 31: 'is', 32: "don't" }))
    expect(server.state.attempts).toHaveLength(1)
    expect((await box(1)).value).toBe('is')
  })

  it('hai tab trả lời khác nhau cho cùng một câu: giữ câu vừa gõ ở tab này', async () => {
    const server = liveServer()
    await openTyping()
    await box(1)
    server.draft(ids.typing, { 31: 'are' })
    type(await box(1), 'is')
    await skip(3000)
    await until(() => expect(stored(server)).toEqual({ 31: 'is' }))
    expect((await box(1)).value).toBe('is')
  })
})

describe('đăng xuất khi còn bài chưa lưu', () => {
  it('lưu nốt rồi mới đăng xuất', async () => {
    const server = liveServer()
    await openTyping()
    type(await box(1), 'is')
    fireEvent.click(screen.getAllByRole('button', { name: 'Đăng xuất' })[0])
    await h1('Đăng nhập')
    expect(stored(server)).toEqual({ 31: 'is' })
  })

  it('không lưu được thì hỏi trước; ở lại thì bài còn nguyên', async () => {
    const server = liveServer()
    server.reply('PUT', /answers$/, 'network')
    await openTyping()
    type(await box(1), 'is')
    fireEvent.click(screen.getAllByRole('button', { name: 'Đăng xuất' })[0])
    expect((await screen.findByRole('dialog')).textContent).toMatch(/chưa lưu/)
    expect(server.sent('POST', '/api/auth/logout')).toHaveLength(0)
    press('Ở lại')
    expect((await box(1)).value).toBe('is')
    expect(window.location.pathname + window.location.search).toBe(lessonUrl(ids.lesson, ids.typing))
  })

  it('bài dở của em trước không bao giờ ghi sang tài khoản em sau', async () => {
    const server = liveServer()
    const recover = server.reply('PUT', /answers$/, 'network')
    server.state.accounts.push({ student_id: 77, username: 'quanghuy', full_name: 'Trần Quang Huy', password: 'thuyen-giay' })
    await openTyping()
    type(await box(1), 'is')
    await skip(1500)
    fireEvent.click(screen.getAllByRole('button', { name: 'Đăng xuất' })[0])
    await screen.findByRole('dialog')
    press('Vẫn đăng xuất')
    await h1('Đăng nhập')
    recover()
    const before = saves(server).length
    type(screen.getByLabelText('Tên đăng nhập'), 'quanghuy')
    type(screen.getByLabelText('Mật khẩu'), 'thuyen-giay')
    press(/^Đăng nhập/)
    await h1('Chào Trần Quang Huy!')
    await skip(60_000)
    expect(saves(server)).toHaveLength(before)
  })
})

it('hết phiên lúc đang làm: đăng nhập lại thì chữ chưa lưu vẫn còn và được lưu', async () => {
  const server = liveServer()
  await openPage(lessonUrl(ids.lesson, ids.typing))
  type(await box(1), 'is')
  await skip(200)
  server.state.student = null
  await skip(1500)
  await h1('Đăng nhập')
  type(screen.getByLabelText('Tên đăng nhập'), 'lanchi6b')
  type(screen.getByLabelText('Mật khẩu'), 'mat-khau-thu')
  press(/^Đăng nhập/)
  await h2('Fill in the gaps.')
  expect((await box(1)).value).toBe('is')
  await skip(3000)
  await until(() => expect(stored(server)).toEqual({ 31: 'is' }))
})

it('hết phiên lúc đang làm rồi em khác đăng nhập: bài của em trước không ghi sang em sau', async () => {
  const server = liveServer()
  server.state.accounts.push({ student_id: 77, username: 'quanghuy', full_name: 'Trần Quang Huy', password: 'thuyen-giay' })
  await openTyping()
  type(await box(1), 'is')
  await skip(200)
  server.state.student = null
  await skip(1500)
  await h1('Đăng nhập')
  const before = saves(server).length
  type(screen.getByLabelText('Tên đăng nhập'), 'quanghuy')
  type(screen.getByLabelText('Mật khẩu'), 'thuyen-giay')
  press(/^Đăng nhập/)
  await until(() => expect(document.body.textContent).toContain('Trần Quang Huy'))
  window.dispatchEvent(new Event('online')) // có mạng lại là lúc trang gửi nốt bài chưa lưu
  await skip(60_000)
  expect(saves(server)).toHaveLength(before)
})

it('đóng tab ngay khi vừa gõ thì phần chưa lưu được gửi đi liền', async () => {
  const server = liveServer()
  server.draft(ids.typing, {})
  await openTyping()
  type(await box(1), 'is')
  expect(saves(server)).toHaveLength(0)
  window.dispatchEvent(new Event('pagehide'))
  await skip(0)
  expect(stored(server)).toEqual({ 31: 'is' })
})
