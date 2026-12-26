// Lỗi giao diện tìm thấy khi kiểm thử ngày 26/12/2026.
import { readFileSync } from 'node:fs'
import { StrictMode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { fail, h1, ids, livePage, liveServer, openActivity, openPage, pageText, press, skip, until, wait } from './live.test.helper'

livePage()

describe('địa chỉ trang Lịch sử bị sửa hỏng', () => {
  it.each(['trang=99999999999999999999', 'trang=abc', 'trang=-1', 'trang=1.5', 'hoat-dong=abc', 'hoat-dong=0', 'trang=&hoat-dong='])('%s: coi như không có', async query => {
    const server = liveServer()
    server.submitted(ids.quiz, { 1: 'TRUE', 2: 'TRUE' })
    await openPage(`/lich-su?${query}`)
    await screen.findByText('1 lượt', undefined, wait)
    const asked = server.sent('GET', '/api/attempts').at(-1)!.query
    expect(asked.get('page')).toBe('1')
    expect(asked.has('activity_id')).toBe(false)
  })
})

describe('bấm Back về danh sách dài', () => {
  // jsdom không dàn trang: tự ghi chỗ cuộn, chiều cao trang và báo thay đổi chiều cao.
  function scrollable() {
    const page = { y: 0, height: 5000, resized: new Set<() => void>() }
    const scrollTo = (_x: number, y: number) => { page.y = y; window.dispatchEvent(new Event('scroll')) }
    vi.stubGlobal('scrollTo', scrollTo)
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => page.y)
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockImplementation(() => page.height)
    vi.stubGlobal('ResizeObserver', class {
      callback: () => void
      constructor(callback: () => void) { this.callback = callback }
      observe() { page.resized.add(this.callback) }
      disconnect() { page.resized.delete(this.callback) }
    })
    const resize = (height: number) => act(async () => { page.height = height; page.resized.forEach(run => run()) })
    return { page, scrollTo, resize }
  }
  async function readOneAttempt() {
    const view = scrollable()
    const server = liveServer()
    server.submitted(ids.quiz, { 1: 'TRUE', 2: 'TRUE' })
    await openPage('/lich-su')
    const link = await screen.findByRole('link', { name: /Read about the kite club/ }, wait)
    view.scrollTo(0, 900)
    fireEvent.click(link)
    await screen.findByRole('link', { name: /Mở lại bài này/ }, wait)
    expect(view.page.y, 'mở trang mới thì về đầu trang').toBe(0)
    view.page.height = 800 // danh sách chưa tải xong
    await act(async () => { window.history.back() })
    await h1('Lịch sử làm bài')
    await until(() => expect(view.page.resized.size).toBe(1))
    return view
  }

  it('chờ danh sách tải xong rồi trả về đúng chỗ đang xem', async () => {
    const view = await readOneAttempt()
    await view.resize(1200)
    expect(view.page.y).toBe(0)
    await view.resize(5000)
    expect(view.page.y).toBe(900)
    expect(view.page.resized.size, 'xong thì thôi theo dõi').toBe(0)
  })

  it('học sinh đã tự cuộn trong lúc chờ thì không kéo đi', async () => {
    const view = await readOneAttempt()
    fireEvent.wheel(window)
    await view.resize(5000)
    expect(view.page.y).toBe(0)
  })
})

it('ô điền từ dừng đúng số ký tự máy chủ còn nhận', async () => {
  liveServer({ change: data => { for (const each of data.activities) for (const question of each.questions) if (question.input.type === 'TEXT') question.input.max_length = 100 } })
  await openActivity(ids.typing, /Fill in the gaps/)
  const boxes = screen.getAllByRole<HTMLInputElement>('textbox')
  expect(boxes.length).toBeGreaterThan(0)
  for (const box of boxes) expect(box.maxLength).toBe(100)
})

it('máy chủ vừa chạy lại: câu trả lời trễ của lần hỏi trước không làm hỏng lần bấm Thử lại', async () => {
  const server = liveServer()
  // StrictMode (main.tsx) hỏi hai lần: một lần hỏng ngay, một lần hỏng trễ, sau khi em đã bấm Thử lại.
  server.reply('GET', '/api/auth/me', fail(502, 'BAD_GATEWAY', ''), 2)
  const releaseLate = server.hold('GET', '/api/auth/me')
  window.history.pushState({}, '', '/hoc')
  vi.resetModules()
  const { default: App } = await import('./App')
  render(<StrictMode><App /></StrictMode>)
  await screen.findByText('Chưa kết nối được', undefined, wait)
  const releaseRetry = server.hold('GET', '/api/auth/me')
  press('Thử lại')
  await releaseLate()
  await skip(50)
  expect(pageText()).not.toContain('Chưa kết nối được')
  await releaseRetry()
  await h1(/Chào/)
})

it('ô chọn Unit ở trang Từ vựng không lặp tên phần ôn tập', async () => {
  liveServer({ change: data => { Object.assign(data.units.find(unit => unit.unit_id === ids.review), { title: 'Review 1', access: 'OPEN' }) } })
  await openPage('/tu-vung')
  const names = [...(await screen.findByLabelText<HTMLSelectElement>('Unit', undefined, wait)).options].map(option => option.text)
  expect(names).toContain('Review 1')
  expect(names.join()).not.toContain('Review 1 – Review 1')
})

it('trang web không tải font, ảnh hay mã từ máy chủ khác', () => {
  for (const file of ['index.html', 'src/index.css', 'src/live/live.css']) {
    const text = readFileSync(file, 'utf8')
    expect(text.length).toBeGreaterThan(100)
    expect(text, file).not.toMatch(/https?:\/\//)
  }
})
