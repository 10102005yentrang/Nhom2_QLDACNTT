// Sửa sau lượt thử đầu bằng trình duyệt: C2, C3, C5, C6, C8–C12 trong quyết định của nhóm.
import { describe, expect, it } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { button, fail, h1, huy, ids, lessonUrl, livePage, liveServer, openActivity, openPage, pageText, press, skip, type, until, wait } from './live.test.helper'

livePage()

const main = () => within(screen.getByRole('main'))
const result = () => screen.findByRole('heading', { name: 'Em đã nộp bài!' }, wait)
const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label)

describe('nhãn tài khoản mẫu (C5)', () => {
  const asSample = () => localStorage.setItem('english6-demo-session-v1', JSON.stringify({ id: 'demo' }))
  // Khối nhỏ nhất có đủ hai ý.
  const label = () => [...document.querySelectorAll<HTMLElement>('body *')].filter(item => /tài khoản mẫu/i.test(item.textContent!) && /không (được )?lưu/i.test(item.textContent!)).at(-1)

  it.each([
    '/hoc', '/chuong-trinh', '/chuong-trinh/1', '/chuong-trinh/on-tap/1', '/tien-do', '/lich-su', '/tu-vung', '/tai-khoan',
  ])('%s: thấy đang dùng tài khoản mẫu, bài không được lưu, và đường sang đăng ký', async path => {
    asSample()
    liveServer({ signedIn: false })
    await openPage(path)
    await h1(/./)
    expect(label(), 'nhãn tài khoản mẫu').toBeTruthy()
    expect(label()!.closest('[hidden], [aria-hidden=true]')).toBeNull()
    expect(screen.getAllByRole('link', { name: /đăng ký/i }).some(item => item.getAttribute('href') === '/dang-ky')).toBe(true)
  })

  it('bấm Đăng ký thì tới được form, đăng ký xong là tài khoản thật và hết nhãn', async () => {
    asSample()
    const server = liveServer({ signedIn: false })
    await openPage('/hoc')
    await h1('Chào Minh Anh!')
    fireEvent.click(screen.getAllByRole('link', { name: /đăng ký/i })[0])
    await h1('Tạo tài khoản')
    for (const [name, value] of Object.entries({ 'Họ và tên': 'Lê Gia Bảo', 'Tên đăng nhập': 'giabao6c', 'Mật khẩu': 'dieu-giay-7', 'Nhập lại mật khẩu': 'dieu-giay-7' })) type(field(name), value)
    press(/^Tạo tài khoản/)
    await h1('Chào Lê Gia Bảo!')
    expect(label()).toBeUndefined()
    expect(document.body.textContent).not.toContain('Minh Anh')
    expect(localStorage.getItem('english6-demo-session-v1'), 'tải lại trang không được quay về tài khoản mẫu').toBeNull()
    expect(server.state.student!.username).toBe('giabao6c')
  })

  it('tài khoản thật không có nhãn này', async () => {
    liveServer()
    for (const path of ['/hoc', '/tai-khoan']) {
      const page = await openPage(path)
      await h1(/./)
      expect(label()).toBeUndefined()
      page.unmount()
    }
  })
})

describe('chờ sau khi nhập sai nhiều lần (C6)', () => {
  const submit = () => document.querySelector<HTMLButtonElement>('form button[type=submit]')!
  async function blocked() {
    const server = liveServer({ signedIn: false })
    server.state.accounts.push(huy)
    server.reply('POST', '/api/auth/login', call => call.body.username.trim().toLowerCase() === 'lanchi6b' ? fail(429, 'TOO_MANY_ATTEMPTS', 'Em nhập sai nhiều lần. Em chờ 5 phút nhé.', { retryAfter: 300 }) : undefined)
    await openPage('/dang-nhap')
    type(await screen.findByLabelText('Tên đăng nhập'), 'lanchi6b')
    type(field('Mật khẩu'), 'nham-roi')
    press(/^Đăng nhập/)
    await until(() => expect(submit().disabled).toBe(true))
    await until(() => expect(submit().textContent).toMatch(/\d:\d\d/))
    return server
  }

  it('đổi sang tên khác thì nút mở lại, hết lời nhắc, và đăng nhập được ngay', async () => {
    await blocked()
    type(field('Tên đăng nhập'), 'quanghuy')
    expect(submit().disabled).toBe(false)
    expect(submit().textContent).not.toMatch(/\d:\d\d/)
    expect(document.body.textContent).not.toMatch(/chờ 5 phút/)
    type(field('Mật khẩu'), huy.password)
    fireEvent.click(submit())
    await h1('Chào Trần Quang Huy!')
  })

  it('gõ lại tên đã bị khóa thì vẫn khóa với thời gian còn lại, dù viết hoa hay thừa khoảng trắng', async () => {
    const server = await blocked()
    type(field('Tên đăng nhập'), 'quanghuy')
    await skip(60_000)
    for (const name of ['lanchi6b', ' LanChi6B ']) {
      type(field('Tên đăng nhập'), name)
      expect(submit().disabled, name).toBe(true)
      expect(submit().textContent, name).toMatch(/[34]:\d\d/)
    }
    expect(server.sent('POST', '/api/auth/login')).toHaveLength(1)
  })

  it('đổi mật khẩu thôi thì chưa mở; hết giờ thì mở kể cả khi đang ở tên khác', async () => {
    await blocked()
    type(field('Mật khẩu'), 'thu-lai')
    expect(submit().disabled).toBe(true)
    type(field('Tên đăng nhập'), 'quanghuy')
    await skip(302_000)
    type(field('Tên đăng nhập'), 'lanchi6b')
    expect(submit().disabled).toBe(false)
    expect(submit().textContent).not.toMatch(/\d:\d\d/)
  })
})

describe('hoạt động chưa mở (C8)', () => {
  const withMissing = (count: number, change?: (data: any) => void) => liveServer({ change: data => { data.lessons[0].unavailable_activity_count = count; change?.(data) } })
  const notice = /hoạt động chưa mở/

  it('nói còn bao nhiêu hoạt động và vì sao', async () => {
    withMissing(3)
    await openPage(lessonUrl(ids.lesson))
    await h1('Morning Wind')
    expect(pageText()).toContain('Còn 3 hoạt động chưa mở vì đang chờ hình hoặc âm thanh.')
  })

  it('không thiếu thì không nhắc', async () => {
    withMissing(0)
    await openPage(lessonUrl(ids.lesson))
    await h1('Morning Wind')
    await skip(500)
    expect(pageText()).not.toMatch(notice)
  })

  it('bài học chưa mở hoạt động nào: vẫn nói là đang chờ, không để em tưởng bài trống', async () => {
    withMissing(2, data => { data.activities = data.activities.filter((item: any) => item.lesson_id !== ids.lesson) })
    await openPage(lessonUrl(ids.lesson))
    await h1(/./)
    await until(() => expect(pageText()).toContain('Còn 2 hoạt động chưa mở'))
  })
})

describe('đề bài và đáp án dễ hiểu (C2, C9, C10)', () => {
  const allNeeded = /đúng đủ mọi ý/
  const noDot = /không cần (gõ |viết |thêm )?dấu chấm/

  it.each([
    [ids.fields, 'Complete the chat.', true, true],
    [ids.several, 'Choose the toys.', true, false],
    [ids.typing, 'Fill in the gaps.', false, true],
    [ids.quiz, 'Read about the kite club.', false, false],
    [ids.matching, 'Match the animals.', false, false],
  ])('hoạt động %i "%s": nhắc đúng đủ mọi ý = %s, không cần dấu chấm = %s', async (id, title, needsAll, typed) => {
    liveServer()
    await openActivity(id, title)
    await screen.findByRole('button', { name: 'Nộp bài' }, wait)
    expect(allNeeded.test(pageText()), 'nhắc đúng đủ mọi ý').toBe(needsAll)
    expect(noDot.test(pageText()), 'nhắc không cần dấu chấm').toBe(typed)
  })

  const answers = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling!
  // Mỗi ý nằm trong một phần tử riêng, không phải một chuỗi nối bằng dấu phẩy.
  const separate = (box: Element, parts: string[]) => {
    const texts = [...box.querySelectorAll('*')].map(item => item.textContent!.trim())
    for (const part of parts) expect(texts, box.innerHTML).toContain(part)
  }

  it('chọn nhiều: mỗi ý một dòng, ý có dấu phẩy sẵn vẫn là một ý', async () => {
    const server = liveServer({ change: data => { data.activities.find(item => item.activity_id === ids.several)!.questions[0].input.choices[0].label = 'robot, big' } })
    const id = server.submitted(ids.several, { 51: ['C1', 'C2'] })
    await openPage(`/lich-su/${id}`)
    await screen.findByText('Which are toys?')
    separate(answers('Em trả lời'), ['robot, big', 'river'])
    separate(answers('Đáp án đúng'), ['robot, big', 'doll'])
    expect(answers('Đáp án đúng').textContent).not.toMatch(/big, doll/)
  })

  it('nhiều ô: mỗi ô một dòng, có tên ô', async () => {
    const server = liveServer()
    const id = server.submitted(ids.fields, { 41: { F01: 'is', F02: 'am' } })
    await openPage(`/lich-su/${id}`)
    await screen.findByText(/Where \(1\)/)
    for (const [label, first] of [['Em trả lời', 'is'], ['Đáp án đúng', 'are']]) {
      const texts = [...answers(label).querySelectorAll('*')].map(item => item.textContent!.replace(/\s+/g, ' ').trim())
      expect(texts).toEqual(expect.arrayContaining([`(1) ${first}`, '(2) am']))
    }
  })

  it('một ý thì hiện như thường', async () => {
    const server = liveServer()
    const id = server.submitted(ids.typing, { 31: 'are', 32: "don't" })
    await openPage(`/lich-su/${id}`)
    await screen.findByText(/My kite/)
    expect(screen.getAllByText('Đáp án đúng', { selector: 'dt' })[0].nextElementSibling!.textContent).toBe('is')
  })

  it('đáp án gõ chữ: nói đáp án viết thường và nhắc viết hoa tên riêng, đầu câu', async () => {
    const server = liveServer()
    const id = server.submitted(ids.typing, { 31: 'is', 32: "don't" })
    await openPage(`/lich-su/${id}`)
    await screen.findByText(/My kite/)
    expect(pageText()).toMatch(/chữ thường/)
    expect(pageText()).toMatch(/viết hoa tên riêng/)
    expect(pageText()).toMatch(/đầu câu/)
  })

  it('nội dung bài trước có nhãn là đọc lại, không phải việc phải làm', async () => {
    liveServer({ change: data => { data.activities[0].content.blocks = [{ type: 'CONTEXT_REF', activity_id: 5, title: 'Read the lake story.', blocks: [{ type: 'TEXT', text: 'The lake sleeps in winter.' }] }] } })
    await openActivity(ids.quiz, 'Read about the kite club.')
    await screen.findByText('The club meets on Sunday.')
    expect(pageText()).toContain('Đọc lại bài trước (không phải làm lại)')
  })
})

describe('bài viết (C3, C11)', () => {
  it('đếm số từ khi viết; nộp xong nói rõ máy không chấm và nên nhờ ai xem', async () => {
    liveServer()
    await openActivity(ids.writing, 'Write about your kite.')
    type(await screen.findByRole('textbox', {}, wait), 'My  kite is\nred.')
    expect(pageText()).toMatch(/\b4 từ/)
    expect(pageText()).not.toMatch(/Máy không chấm/)
    press('Nộp bài viết')
    await screen.findByRole('checkbox', { name: /viết đủ câu/ }, wait)
    expect(pageText()).toMatch(/Máy không chấm bài này/)
    expect(pageText()).toMatch(/thầy cô/)
  })
})

describe('kết quả và điểm (C11)', () => {
  const status = (text: string) => screen.getAllByText(text, { selector: 'span' })[0]

  it('Đúng và Chưa đúng khác cả kiểu lẫn hình', async () => {
    const server = liveServer()
    const id = server.submitted(ids.quiz, { 1: 'TRUE', 2: 'TRUE' })
    await openPage(`/lich-su/${id}`)
    await screen.findByText('The club meets on Sunday.')
    const [right, wrong] = [status('Đúng'), status('Chưa đúng')]
    expect(right.className).not.toBe(wrong.className)
    expect(right.querySelector('svg')!.innerHTML).not.toBe(wrong.querySelector('svg')!.innerHTML)
  })

  it('điểm lẻ hiện số nguyên ở kết quả, trang bài và lịch sử', async () => {
    const server = liveServer()
    server.submitted(ids.matching, { 11: 'C1', 12: 'C2', 13: 'C1' }) // 66,67
    const id = server.submitted(ids.matching, { 11: 'C1', 12: 'C1', 13: 'C1' }) // 33,33
    for (const [path, ready, expected] of [
      [lessonUrl(ids.lesson, ids.matching), 'Match the animals.', [/gần nhất: 33(?!\d)/, /[Cc]ao nhất: 67(?!\d)/]],
      ['/lich-su', 'Lịch sử làm bài', [/(?<!\d)33 \/ 100/, /(?<!\d)67 \/ 100/]],
      [`/lich-su/${id}`, /./, [/(?<!\d)33 \/ 100/]],
    ] as const) {
      const page = await openPage(path)
      await screen.findAllByRole('heading', { name: ready }, wait)
      await until(() => { for (const text of expected) expect(pageText()).toMatch(text) })
      expect(pageText()).not.toMatch(/\d,\d/)
      page.unmount()
    }
  })

  const finishLast = async (change?: (data: any) => void) => {
    liveServer({ change: data => {
      for (const item of data.activities) if (item.lesson_id === ids.lesson && item.activity_id !== ids.several) Object.assign(item, { status: 'DONE', percent: 100 })
      change?.(data)
    } })
    await openActivity(ids.several, 'Choose the toys.')
    fireEvent.click(await main().findByRole('button', { name: /robot/ }))
    press('Nộp bài')
    await result()
  }
  const unitDone = /(hoàn thành|học xong|đã xong) Unit 1/

  it('xong bài cuối của Unit: báo cả xong Unit và Unit mới mở', async () => {
    await finishLast()
    await screen.findByText(/Unit 2 vừa được mở/, {}, wait)
    expect(pageText()).toMatch(unitDone)
  })

  it('không còn Unit nào để mở: vẫn báo đã xong Unit', async () => {
    await finishLast(data => { data.units = data.units.filter((item: any) => item.unit_id === ids.unit) })
    await until(() => expect(pageText()).toMatch(unitDone))
    expect(pageText()).not.toMatch(/vừa được mở/)
  })

  it('chưa xong Unit thì không báo', async () => {
    liveServer()
    await openActivity(ids.several, 'Choose the toys.')
    fireEvent.click(await main().findByRole('button', { name: /robot/ }))
    press('Nộp bài')
    await result()
    expect(pageText()).not.toMatch(unitDone)
  })
})

describe('phản hồi ngay và giữ tiêu điểm (C11)', () => {
  it('Đăng xuất: hiện "Đang đăng xuất…" ngay khi bấm, trước khi máy chủ trả lời', async () => {
    const server = liveServer()
    await openPage('/hoc')
    await h1('Chào Đỗ Lan Chi!')
    const release = server.hold('POST', '/api/auth/logout')
    fireEvent.click(screen.getAllByRole('button', { name: 'Đăng xuất' })[0])
    expect(document.body.textContent).toMatch(/Đang đăng xuất…/)
    await release()
    await h1('Đăng nhập')
  })

  it('bấm "Em đã học xong" thì tiêu điểm bàn phím vẫn ở trong bài', async () => {
    liveServer()
    await openActivity(ids.reading, 'Listen and read.')
    const done = await screen.findByRole('button', { name: 'Em đã học xong' }, wait)
    done.focus()
    fireEvent.click(done)
    await until(() => expect(screen.queryByRole('button', { name: 'Em đã học xong' })).toBeNull())
    await until(() => expect(document.activeElement).not.toBe(document.body))
    expect(screen.getByRole('main').contains(document.activeElement)).toBe(true)
  })

  it('bài học chỉ có phần tự chọn: trang Tiến độ không ghi 0/0', async () => {
    liveServer({ change: ({ lessons, activities }) => {
      lessons.splice(0, 1)
      for (const item of activities) item.required = item.lesson_id === 8201
    } })
    await openPage('/tien-do')
    await h1('Tiến độ học tập')
    fireEvent.click(screen.getAllByText('Tiến độ từng bài học')[0])
    await screen.findByText('Evening Rain', {}, wait)
    expect(pageText()).not.toMatch(/0\/0 bắt buộc/)
  })
})

describe('từ vựng dài (C12)', () => {
  const many = () => liveServer({ change: data => {
    data.words = Array.from({ length: 65 }, (_, index) => ({ vocab_id: 100 + index, unit_id: ids.unit, word: `cloud${index + 1}`, phonetic: null, part_of_speech: 'n', meaning_vi: `đám mây ${index + 1}`, example: null, audio: null }))
  } })
  const words = () => screen.queryAllByRole('heading', { level: 3 }).map(item => item.textContent)
  const open = async () => { await openPage('/tu-vung'); await screen.findByRole('heading', { name: 'cloud1' }, wait) }

  it('hiện 30 từ, bấm "Xem thêm" thì hiện tiếp cho tới hết', async () => {
    const server = many()
    await open()
    expect(words()).toHaveLength(30)
    expect(pageText(), 'vẫn nói tổng số từ').toMatch(/\b65 từ/)
    const asked = server.calls.length
    press(/Xem thêm/)
    expect(words()).toHaveLength(60)
    expect(words().slice(28, 32)).toEqual(['cloud29', 'cloud30', 'cloud31', 'cloud32'])
    press(/Xem thêm/)
    expect(words()).toHaveLength(65)
    expect(screen.queryByRole('button', { name: /Xem thêm/ })).toBeNull()
    expect(server.calls).toHaveLength(asked)
  })

  it('bấm "Xem thêm" không làm mất tiêu điểm khi nút biến mất', async () => {
    many()
    await open()
    press(/Xem thêm/)
    button(/Xem thêm/).focus()
    press(/Xem thêm/)
    await until(() => expect(document.activeElement).not.toBe(document.body))
  })

  it('tìm được từ chưa hiện ra; tìm chữ khác thì lại bắt đầu từ 30 từ đầu', async () => {
    many()
    await open()
    type(screen.getByRole('searchbox'), 'cloud65')
    await skip(1000)
    await until(() => expect(words()).toEqual(['cloud65']))
    expect(screen.queryByRole('button', { name: /Xem thêm/ })).toBeNull()
    type(screen.getByRole('searchbox'), 'cloud')
    await skip(1000)
    await until(() => expect(words()).toHaveLength(30))
    press(/Xem thêm/)
    expect(words()).toHaveLength(60)
    type(screen.getByRole('searchbox'), 'dam may')
    await skip(1000)
    await until(() => expect(words()).toHaveLength(30))
  })

  it('từ 30 trở xuống thì không có nút', async () => {
    liveServer()
    await openPage('/tu-vung')
    await screen.findByRole('heading', { name: 'breeze' }, wait)
    expect(screen.queryByRole('button', { name: /Xem thêm/ })).toBeNull()
  })
})
