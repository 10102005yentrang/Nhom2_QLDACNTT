// Bài viết, nói, dự án, bài chỉ đọc và Now I can (FR-08, FR-09, FR-10; contract API 15–18; SD-03).
import { describe, expect, it } from 'vitest'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { button, fail, h1, ids, livePage, liveServer, openActivity, openPage, pageText, press, skip, type, until, wait } from './live.test.helper'

livePage()

const puts = (server: ReturnType<typeof liveServer>) => server.sent('PUT', /self-assessment$/).map(call => call.body)
const openWriting = () => openActivity(ids.writing, 'Write about your kite.')
const editor = () => screen.findByRole<HTMLTextAreaElement>('textbox', {}, wait)
const tick = (name: RegExp) => fireEvent.click(screen.getByRole('checkbox', { name }))
const outline = (name: RegExp) => within(screen.getByRole('main')).getByRole('link', { name }).textContent

describe('bài viết', () => {
  it('hiện các câu gợi ý; checklist và nhận xét chỉ có sau khi nộp', async () => {
    liveServer()
    await openWriting()
    await screen.findByText('What colour is it?')
    expect(screen.getByText('Who do you fly it with?')).toBeTruthy()
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    expect(pageText()).not.toContain('Em đã đọc lại bài')
  })

  it('tự lưu nháp với đủ ba trường và chưa xác nhận; mở lại còn nguyên chữ', async () => {
    const server = liveServer()
    await openWriting()
    type(await editor(), 'My kite is red.\nI fly it with Dad.')
    expect(pageText()).not.toContain('Đã lưu')
    await skip(3000)
    await until(() => expect(pageText()).toContain('Đã lưu'))
    expect(puts(server)).toEqual([{ text_answer: 'My kite is red.\nI fly it with Dad.', checklist: [], confirmed: false }])
    expect(pageText()).toMatch(/9 từ/)
    cleanup()
    await openWriting()
    expect((await editor()).value).toBe('My kite is red.\nI fly it with Dad.')
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
  })

  it.each([['trống', ''], ['chỉ có khoảng trắng', '  \n ']])('chưa viết gì (%s) thì không nộp được và nói rõ vì sao', async (_, text) => {
    const server = liveServer()
    await openWriting()
    if (text) type(await editor(), text)
    fireEvent.click(await screen.findByRole('button', { name: 'Nộp bài viết' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/viết bài trước/)
    expect(puts(server).some(body => body.confirmed)).toBe(false)
  })

  it('nộp, đánh dấu đủ checklist thì hoàn thành; thiếu mục thì chưa', async () => {
    const server = liveServer()
    await openWriting()
    type(await editor(), 'My kite is red.')
    press('Nộp bài viết')
    await screen.findByRole('checkbox', { name: /viết đủ câu/ }, wait)
    expect(puts(server).at(-1)).toEqual({ text_answer: 'My kite is red.', checklist: [], confirmed: true })
    expect(pageText()).toMatch(/2 mục chưa đánh dấu/)
    tick(/viết đủ câu/)
    await until(() => expect(server.state.self[ids.writing]).toEqual({ text_answer: 'My kite is red.', checklist: ['K1'], confirmed: true }))
    expect(outline(/Write about/)).not.toContain('Đã xong')
    tick(/đọc lại bài/)
    await screen.findByText(/hoàn thành bài này/, {}, wait)
    expect(server.state.self[ids.writing]).toEqual({ text_answer: 'My kite is red.', checklist: ['K1', 'K2'], confirmed: true })
    expect(outline(/Write about/)).toContain('Đã xong')
  })

  it('không chấm điểm: không có điểm số, không có câu "đúng/sai"', async () => {
    liveServer()
    await openWriting()
    type(await editor(), 'My kite is red.')
    press('Nộp bài viết')
    await screen.findByRole('checkbox', { name: /viết đủ câu/ }, wait)
    expect(pageText()).not.toMatch(/\/\s*100|Điểm gần nhất|Em làm đúng/)
  })

  it('đã hoàn thành rồi bỏ dấu hoặc sửa bài thì vẫn hoàn thành', async () => {
    const server = liveServer()
    server.state.self[ids.writing] = { text_answer: 'My kite is red.', checklist: ['K1', 'K2'], confirmed: true }
    Object.assign(server.state.activities.find(item => item.activity_id === ids.writing), { status: 'DONE', percent: 100 })
    await openWriting()
    expect((await screen.findByRole<HTMLInputElement>('checkbox', { name: /viết đủ câu/ })).checked).toBe(true)
    tick(/viết đủ câu/)
    await until(() => expect(server.state.self[ids.writing].checklist).toEqual(['K2']))
    expect(outline(/Write about/)).toContain('Đã xong')
    expect(pageText()).toMatch(/hoàn thành bài này/)
  })

  it('lưu lỗi thì không báo đã lưu, chữ còn nguyên; nộp lỗi thì chưa hiện checklist', async () => {
    const server = liveServer()
    const recover = server.reply('PUT', /self-assessment$/, 'network')
    await openWriting()
    type(await editor(), 'My kite is red.')
    await skip(1500)
    await until(() => expect(pageText()).toMatch(/Chưa lưu được/))
    expect(pageText()).not.toContain('Đã lưu')
    press('Nộp bài viết')
    await screen.findByRole('alert', {}, wait)
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    expect((await editor()).value).toBe('My kite is red.')
    recover()
    await until(() => expect(button('Nộp bài viết').disabled).toBe(false))
    press('Nộp bài viết')
    await screen.findByRole('checkbox', { name: /viết đủ câu/ }, wait)
  })

  it('câu trả lời về trễ không ghi đè chữ gõ sau', async () => {
    const server = liveServer()
    await openWriting()
    const release = server.hold('PUT', /self-assessment$/)
    type(await editor(), 'My kite')
    await skip(1500)
    type(await editor(), 'My kite is red.')
    await release()
    expect((await editor()).value).toBe('My kite is red.')
    await skip(3000)
    await until(() => expect(server.state.self[ids.writing].text_answer).toBe('My kite is red.'))
  })
})

describe('bài nói và dự án', () => {
  it.each([
    [ids.project, 'Make a paper kite.', /làm xong con diều/, 'P1'],
    [ids.speaking, 'Talk about the wind.', /nói thành tiếng/, 'N1'],
  ])('%i: không bắt viết, xác nhận đã làm rồi tự đánh dấu', async (id, title, item, code) => {
    const server = liveServer()
    await openActivity(id, title)
    press((await screen.findByRole('button', { name: 'Em đã làm' })).textContent!.trim())
    await screen.findByRole('checkbox', { name: item }, wait)
    expect(puts(server).at(-1)).toEqual({ text_answer: null, checklist: [], confirmed: true })
    tick(item)
    await screen.findByText(/hoàn thành bài này/, {}, wait)
    expect(server.state.self[id]).toEqual({ text_answer: null, checklist: [code], confirmed: true })
  })

  it('nói rõ không cần ghi âm hay gửi hình', async () => {
    liveServer()
    await openActivity(ids.speaking, 'Talk about the wind.')
    await screen.findByRole('button', { name: 'Em đã làm' })
    expect(pageText()).toMatch(/không ghi âm/)
    expect(document.querySelector('input[type=file]')).toBeNull()
  })
})

describe('bài chỉ đọc hoặc nghe', () => {
  it('xác nhận một lần là xong, mở lại vẫn xong', async () => {
    const server = liveServer()
    await openActivity(ids.reading, 'Listen and read.')
    await screen.findByText('Look at my kite!')
    press('Em đã học xong')
    await until(() => expect(outline(/Listen and read/)).toContain('Đã xong'))
    expect(server.sent('POST', /confirm$/)).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Em đã học xong' })).toBeNull()
    cleanup()
    await openActivity(ids.reading, 'Listen and read.')
    await screen.findByText('Look at my kite!')
    expect(screen.queryByRole('button', { name: 'Em đã học xong' })).toBeNull()
  })

  it('lưu lỗi thì chưa tính là xong và bấm lại được', async () => {
    const server = liveServer()
    server.reply('POST', /confirm$/, 'network', 1)
    await openActivity(ids.reading, 'Listen and read.')
    await screen.findByText('Look at my kite!')
    press('Em đã học xong')
    await screen.findByRole('alert', {}, wait)
    expect(outline(/Listen and read/)).not.toContain('Đã xong')
    press('Em đã học xong')
    await until(() => expect(outline(/Listen and read/)).toContain('Đã xong'))
  })
})

describe('Now I can', () => {
  const statement = (name: string) => screen.findByRole<HTMLInputElement>('checkbox', { name }, wait)

  it('đánh dấu, bỏ dấu và nhớ khi mở lại; không đổi tiến độ', async () => {
    const server = liveServer()
    await openPage(`/chuong-trinh/${ids.unit}`)
    await h1('Sunny Kites')
    fireEvent.click(await statement('talk about kites'))
    await until(() => expect(server.state.canDo[0].checked).toBe(true))
    expect(server.sent('PUT', '/api/can-do/601').map(call => call.body)).toEqual([{ checked: true }])
    await until(() => expect(screen.getByRole<HTMLInputElement>('checkbox', { name: 'talk about kites' }).checked).toBe(true))
    expect(pageText()).toContain('0/6')
    cleanup()
    await openPage(`/chuong-trinh/${ids.unit}`)
    expect((await statement('talk about kites')).checked).toBe(true)
    expect((await statement('read a weather note')).checked).toBe(false)
    fireEvent.click(await statement('talk about kites'))
    await until(() => expect(server.state.canDo[0].checked).toBe(false))
  })

  it('lưu lỗi thì báo, và ô không giả vờ đã đánh dấu', async () => {
    const server = liveServer()
    server.reply('PUT', /can-do/, fail(500, 'INTERNAL_ERROR', 'Lỗi server'), 1)
    await openPage(`/chuong-trinh/${ids.unit}`)
    fireEvent.click(await statement('talk about kites'))
    await screen.findByRole('alert', {}, wait)
    expect((await statement('talk about kites')).checked).toBe(false)
  })
})
