// Danh mục, Unit, bài học, trang chủ và tiến độ (FR-02, FR-03, FR-10; BR-01, BR-07).
import { describe, expect, it } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { fail, h1, h2, ids, lessonUrl, livePage, liveServer, openPage, pageText, skip, until } from './live.test.helper'

livePage()

const card = (title: string) => screen.getByRole('heading', { name: title }).closest('article')!
const linksTo = (unitId: number) => [...document.querySelectorAll(`main a[href^="/chuong-trinh/${unitId}"]`)]
const progress = (status: string, done: number, total: number) => ({ status, done_activities: done, total_activities: total, percent: Math.round(done / total * 10000) / 100 })

describe('chương trình học', () => {
  it('phân biệt đang học, đã xong, đã khóa, sắp có; chỉ Unit đã mở mới có đường vào', async () => {
    liveServer({ change: ({ units }) => {
      const [first, second, review] = units
      units.splice(0, 3,
        { ...first, access: 'OPEN', progress: progress('DONE', 4, 4) },
        { ...second, access: 'OPEN', progress: progress('IN_PROGRESS', 1, 3) },
        { unit_id: 713, code: 'T03', volume: 1, unit_type: 'UNIT', number: 3, title: 'Tiny Drums', sort_order: 3, access: 'LOCKED', progress: progress('NOT_STARTED', 0, 5) },
        { ...review, access: 'LOCKED', progress: progress('NOT_STARTED', 0, 2) },
        { unit_id: 714, code: 'T04', volume: 1, unit_type: 'UNIT', number: 4, title: 'Slow Trains', sort_order: 5, access: 'COMING_SOON', progress: progress('NOT_STARTED', 0, 1) })
    } })
    await openPage('/chuong-trinh')
    await h1('Chương trình học')
    expect(card('Sunny Kites').textContent).toContain('Hoàn thành')
    expect(card('Sunny Kites').textContent).toContain('4/4')
    expect(card('Paper Boats').textContent).toContain('Đang học')
    expect(within(card('Paper Boats')).getByRole('progressbar').getAttribute('aria-valuenow')).toBe('33.33')
    expect(card('Tiny Drums').textContent).toContain('Đã khóa')
    expect(card('Tiny Drums').textContent).toContain('Unit 2')
    expect(card('Slow Trains').textContent).toContain('Sắp có')
    expect(card('Look Back One').textContent).toContain('Đã khóa')
    for (const [unit, open] of [[ids.unit, true], [ids.nextUnit, true], [713, false], [714, false], [ids.review, false]] as const) {
      expect(linksTo(unit).length > 0, `Unit ${unit}`).toBe(open)
    }
  })

  it('Unit mở mà chưa học hiện "Đã mở", và phần trăm đúng số máy chủ trả', async () => {
    liveServer()
    await openPage('/chuong-trinh')
    await h1('Chương trình học')
    expect(card('Sunny Kites').textContent).toContain('Đã mở')
    expect(card('Sunny Kites').textContent).toContain('0/6')
  })

  it('Tập 2 nằm ở tab riêng', async () => {
    liveServer()
    await openPage('/chuong-trinh')
    await h1('Chương trình học')
    expect(screen.queryByRole('heading', { name: 'Moon Garden' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Tập 2/ }))
    expect(card('Moon Garden').textContent).toContain('Sắp có')
    expect(linksTo(ids.soon)).toHaveLength(0)
  })

  it('tải lỗi thì có nút thử lại', async () => {
    const server = liveServer()
    server.reply('GET', '/api/units', fail(500, 'INTERNAL_ERROR', 'Lỗi server'), 1)
    await openPage('/chuong-trinh')
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }))
    await h1('Chương trình học')
    expect(card('Sunny Kites')).toBeTruthy()
  })
})

describe('mở thẳng bằng đường dẫn', () => {
  it.each([
    ['Unit đang khóa', `/chuong-trinh/${ids.nextUnit}`, /chưa được mở/],
    ['bài học của Unit đang khóa', `/chuong-trinh/${ids.nextUnit}/8201`, /chưa được mở/],
    ['Unit sắp có', `/chuong-trinh/${ids.soon}`, /sắp có/i],
    ['Unit không tồn tại', '/chuong-trinh/999', /Không tìm thấy/],
    ['bài học không tồn tại', `/chuong-trinh/${ids.unit}/999`, /Không tìm thấy/],
  ])('%s: nói rõ lý do và có đường về', async (_, path, title) => {
    liveServer()
    await openPage(path)
    await h1(title)
    expect(within(screen.getByRole('main')).getByRole('link', { name: /Về chương trình học/ }).getAttribute('href')).toBe('/chuong-trinh')
    expect(pageText()).not.toContain('Down The River')
  })

  it('đường dẫn không phải số cũng không làm vỡ trang', async () => {
    const server = liveServer()
    server.reply('GET', /\/api\/units\/abc/, fail(400, 'INVALID_ID', 'ID phải là số nguyên dương'))
    await openPage('/chuong-trinh/abc')
    await h1(/Không tìm thấy/)
  })
})

describe('trang vai trò ngoài phạm vi học sinh', () => {
  it.each(['/giao-vien', '/phu-huynh', '/quan-tri'].flatMap(path => [[path, true], [path, false]] as const))('%s (đã đăng nhập: %s): báo không tìm thấy, có đường về, không hiện trang vai trò', async (path, signedIn) => {
    const server = liveServer({ signedIn })
    await openPage(path)
    await h1('Không tìm thấy trang')
    expect(screen.getByRole('link', { name: 'Về trang chủ' })).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/Lớp học của tôi|Tiến độ của con|Quản trị/)
    expect(server.calls.filter(call => !call.path.startsWith('/api/auth/'))).toHaveLength(0)
  })

  it('thanh điều hướng của học sinh không có đường tới các trang đó', async () => {
    liveServer()
    await openPage('/hoc')
    await h1('Chào Đỗ Lan Chi!')
    expect(document.querySelectorAll('a[href^="/giao-vien"], a[href^="/phu-huynh"], a[href^="/quan-tri"]')).toHaveLength(0)
  })
})

describe('Unit và bài học', () => {
  it('Unit không có mục "Now I can" thì không hiện phần trống', async () => {
    liveServer({ change: data => { data.canDo = [] } })
    await openPage(`/chuong-trinh/${ids.unit}`)
    await h1('Sunny Kites')
    await skip(500)
    expect(screen.queryByRole('heading', { name: /Now I can/ })).toBeNull()
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
  })

  it('trang Unit liệt kê bài học, trang sách, tiến độ', async () => {
    const server = liveServer()
    server.submitted(ids.quiz, { 1: 'TRUE', 2: 'TRUE' })
    await openPage(`/chuong-trinh/${ids.unit}`)
    await h1('Sunny Kites')
    expect(card('Morning Wind').textContent).toMatch(/6–7/)
    expect(card('Morning Wind').textContent).toContain('1/6')
    expect(card('Morning Wind').querySelector('a')!.getAttribute('href')).toBe(lessonUrl(ids.lesson))
    expect(card('Evening Rain')).toBeTruthy()
  })

  it('trang bài học hiện danh sách hoạt động với trạng thái riêng, nêu rõ phần tự chọn', async () => {
    const server = liveServer({ change: ({ activities }) => { activities.find(item => item.activity_id === ids.several)!.required = false } })
    server.submitted(ids.quiz, { 1: 'TRUE', 2: 'TRUE' })
    server.draft(ids.matching, { 11: 'C1' })
    await openPage(lessonUrl(ids.lesson, ids.quiz))
    await h1('Morning Wind')
    const item = (name: RegExp) => within(within(screen.getByRole('main')).getByRole('complementary')).getByRole('link', { name })
    expect(item(/Read about/).textContent).toContain('Đã xong')
    expect(item(/Match the animals/).textContent).toMatch(/Đang làm.*(?<!\d)33%/)
    expect(item(/Sort the words/).textContent).toContain('Chưa làm')
    expect(item(/Choose the toys/).textContent).toContain('Tự chọn')
    expect(item(/Read about/).getAttribute('aria-current')).toBeTruthy()
    fireEvent.click(item(/Sort the words/))
    await h2('Sort the words.')
  })

  it('mở bài học không chỉ rõ hoạt động thì vào bài đang làm dở', async () => {
    const server = liveServer()
    server.draft(ids.sorting, { 21: 'C1' })
    await openPage(lessonUrl(ids.lesson))
    await h2('Sort the words.')
  })

  it('hoạt động không có trong bài học thì nói rõ, vẫn chọn được bài khác', async () => {
    liveServer()
    await openPage(lessonUrl(ids.lesson, 123456))
    await screen.findByText(/Không tìm thấy hoạt động/)
    expect(screen.getByRole('link', { name: /Match the animals/ })).toBeTruthy()
  })

  it('bài đọc dùng chung, bảng, khung từ, lời dặn và loại khối lạ đều đọc được', async () => {
    liveServer({ change: ({ activities }) => {
      activities[0].content = { widget: null, self_items: [], requires_text: false, self_study_note: 'Em tự đọc to hai lần nhé.', blocks: [
        { type: 'CONTEXT_REF', activity_id: 5, title: 'Read the lake story.', blocks: [{ type: 'TEXT', text: 'The lake sleeps in winter.' }] },
        { type: 'WORD_BANK', items: ['paddle', 'anchor'] },
        { type: 'TABLE', headers: ['Day', 'Wind'], rows: [['Monday', 'strong']] },
        { type: 'SOMETHING_NEW', text: 'Read me anyway.' }] }
    } })
    await openPage(lessonUrl(ids.lesson, ids.quiz))
    await screen.findByText('The lake sleeps in winter.')
    for (const text of ['Read the lake story.', 'paddle', 'anchor', 'Read me anyway.', 'Em tự đọc to hai lần nhé.']) expect(screen.getByText(text)).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: 'Wind' })).toBeTruthy()
    expect(screen.getByRole('cell', { name: 'strong' })).toBeTruthy()
  })

  it('bài có âm thanh thì có trình phát; hình chưa có quyền dùng không làm vỡ trang', async () => {
    liveServer({ change: ({ activities }) => {
      activities[0].audio = { media_id: 3, media_type: 'AUDIO', url: '/media/kite.mp3', duration_sec: 40 }
      activities[0].media = [{ media_id: 4, media_type: 'IMAGE', url: null, duration_sec: null }]
      activities[0].questions[0].media_id = 4
    } })
    await openPage(lessonUrl(ids.lesson, ids.quiz))
    await screen.findByText('The club meets on Sunday.')
    expect(document.querySelector('audio')!.getAttribute('src')).toBe('/media/kite.mp3')
    expect(document.querySelector('audio')!.controls).toBe(true)
  })
})

describe('trang chủ', () => {
  it('học sinh mới được mời bắt đầu ở Unit đang mở', async () => {
    liveServer()
    await openPage('/hoc')
    await h1('Chào Đỗ Lan Chi!')
    const start = screen.getByRole('heading', { name: 'Bắt đầu học' }).closest('section')!
    expect(start.textContent).toContain('Sunny Kites')
    expect(start.querySelector('a')!.getAttribute('href')).toBe(`/chuong-trinh/${ids.unit}`)
    expect(pageText()).toContain('0/6')
  })

  it('có bài dở thì "Tiếp tục học" vào đúng hoạt động đó', async () => {
    const server = liveServer()
    server.draft(ids.quiz, { 1: 'TRUE' })
    server.draft(ids.typing, { 31: 'is' }) // bài vừa làm, dù còn bài dở khác đứng trước
    await openPage('/hoc')
    await h1('Chào Đỗ Lan Chi!')
    const link = await screen.findByRole('link', { name: 'Tiếp tục học' })
    expect(link.getAttribute('href')).toBe(lessonUrl(ids.lesson, ids.typing))
    expect(pageText()).toMatch(/bài đang làm dở/)
  })

  it('hiện kết quả gần đây, mới nhất trước', async () => {
    const server = liveServer()
    server.submitted(ids.quiz, { 1: 'TRUE', 2: 'TRUE' })
    const latest = server.submitted(ids.several, { 51: ['C1', 'C3'] })
    await openPage('/hoc')
    const recent = (await h2('Kết quả gần đây')).closest('section')!
    await until(() => expect(within(recent).getAllByRole('listitem')).toHaveLength(2))
    const [first, second] = within(recent).getAllByRole('listitem')
    expect(first.textContent).toMatch(/Choose the toys.*100 \/ 100/)
    expect(first.querySelector('a')!.getAttribute('href')).toBe(`/lich-su/${latest}`)
    expect(second.textContent).toMatch(/50 \/ 100/)
  })

  it('kết quả gần đây lỗi thì phần còn lại vẫn dùng được', async () => {
    const server = liveServer()
    server.reply('GET', '/api/attempts', 'network')
    await openPage('/hoc')
    await h1('Chào Đỗ Lan Chi!')
    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Bắt đầu học' })).toBeTruthy()
  })
})

describe('tiến độ học tập', () => {
  it('hiện tiến độ chung và từng Unit theo số máy chủ tính, mở được từng bài học', async () => {
    const server = liveServer()
    server.submitted(ids.quiz, { 1: 'TRUE', 2: 'TRUE' })
    await openPage('/tien-do')
    await h1('Tiến độ học tập')
    expect(pageText()).toMatch(/(?<!\d)14\s*%/)
    expect(pageText()).toContain('1/7')
    const unit = screen.getByRole('article', { name: 'Unit 1' })
    expect(unit.textContent).toContain('1/6')
    expect(within(unit).getByRole('progressbar', { name: 'Tiến độ Unit 1' }).getAttribute('aria-valuenow')).toBe('16.67')
    expect(within(unit).queryByRole('link', { name: 'Morning Wind' })).toBeNull()
    const details = unit.querySelector('details')!
    details.open = true
    fireEvent(details, new Event('toggle'))
    expect((await within(unit).findByRole('link', { name: 'Morning Wind' })).getAttribute('href')).toBe(lessonUrl(ids.lesson))
    expect(screen.getByRole('article', { name: 'Unit 2' }).textContent).toContain('Đã khóa')
  })
})
