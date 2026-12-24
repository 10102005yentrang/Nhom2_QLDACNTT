// Làm bài tự chấm: từng dạng câu hỏi, nộp, kết quả, làm lại, mở Unit (FR-06, FR-07; BR-01, BR-03; contract mục 4, 5).
import { describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { button, fail, ids, livePage, liveServer, openActivity, pageText, press, type, until, wait } from './live.test.helper'

livePage()

const cau = (number: number) => screen.getByRole('group', { name: new RegExp(`^CÂU ${number}\\b`) })
const pick = (number: number, option: string | RegExp) => fireEvent.click(within(cau(number)).getByRole('button', { name: option }))
const submit = () => press('Nộp bài')
const result = () => screen.findByRole('heading', { name: 'Em đã nộp bài!' }, wait)
const sentAnswers = (server: ReturnType<typeof liveServer>) => Object.fromEntries(server.sent('POST', /submit$/).at(-1)!.body.answers.map((item: any) => [item.question_id, item.value]))
const review = () => within(screen.getByRole('heading', { name: 'Xem lại câu trả lời' }).closest('section')!).getAllByRole('listitem').map(item => item.textContent)

describe('gửi đúng dạng câu trả lời', () => {
  it('đúng/sai: gửi mã lựa chọn, không gửi chữ hiển thị', async () => {
    const server = liveServer()
    await openActivity(ids.quiz, 'Read about the kite club.')
    await screen.findByText('The club meets on Sunday.')
    pick(1, 'True')
    pick(2, 'True')
    pick(2, 'False')
    expect(within(cau(2)).getByRole('button', { name: 'False' }).getAttribute('aria-pressed')).toBe('true')
    expect(within(cau(2)).getByRole('button', { name: 'True' }).getAttribute('aria-pressed')).toBe('false')
    submit()
    await result()
    expect(sentAnswers(server)).toEqual({ 1: 'TRUE', 2: 'FALSE' })
  })

  it.each([
    [ids.matching, 'Match the animals.', [['goldfish', 'It lives in water.'], ['parrot', 'It can fly.'], ['panda', 'It eats bamboo.']], { 11: 'C1', 12: 'C2', 13: 'C3' }],
    [ids.sorting, 'Sort the words.', [['mango', 'Fruit'], ['tiger', 'Animal'], ['papaya', 'Fruit']], { 21: 'C1', 22: 'C2', 23: 'C1' }],
  ])('nối và phân loại (%i): chạm mục rồi chọn, một nhóm dùng được nhiều lần', async (id, title, pairs, expected) => {
    const server = liveServer()
    await openActivity(id, title)
    for (const [item, choice] of pairs) {
      const target = await screen.findByRole('button', { name: new RegExp(item) })
      if (target.getAttribute('aria-expanded') !== 'true') fireEvent.click(target)
      fireEvent.click(within(screen.getByRole('group', { name: /^Chọn/ })).getByRole('button', { name: new RegExp(choice) }))
      expect(screen.getByRole('button', { name: new RegExp(item) }).textContent).toContain(choice)
    }
    submit()
    await result()
    expect(sentAnswers(server)).toEqual(expected)
    expect(pageText()).toContain('3/3')
  })

  it('điền từ: gửi chữ đã gõ, đổi nháy cong của điện thoại thành nháy thẳng', async () => {
    const server = liveServer()
    await openActivity(ids.typing, 'Fill in the gaps.')
    type(await screen.findByRole('textbox', { name: 'Câu 1' }), 'Is')
    type(screen.getByRole('textbox', { name: 'Câu 2' }), 'don’t')
    submit()
    await result()
    expect(sentAnswers(server)).toEqual({ 31: 'Is', 32: "don't" })
    expect(pageText()).toContain('2/2')
    expect(pageText()).toMatch(/chữ hoa/) // B20
  })

  it('ô nhập tắt tự sửa chữ của điện thoại', async () => {
    liveServer()
    await openActivity(ids.typing, 'Fill in the gaps.')
    for (const box of await screen.findAllByRole('textbox')) {
      expect(box.getAttribute('autocorrect')).toBe('off')
      expect(box.getAttribute('autocapitalize')).toMatch(/^(none|off)$/)
      expect(box.getAttribute('spellcheck')).toBe('false')
    }
  })

  it('nhiều ô trong một câu: gửi object; còn thiếu ô thì chưa tính là đã trả lời', async () => {
    const server = liveServer()
    await openActivity(ids.fields, 'Complete the chat.')
    type(await screen.findByRole('textbox', { name: /\(1\)/ }), 'are')
    expect(pageText()).toContain('0/1')
    await until(() => expect(server.sent('PUT', /answers$/).at(-1)?.body).toEqual({ answers: [{ question_id: 41, value: { F01: 'are' } }] }))
    submit()
    expect((await screen.findByRole('dialog')).textContent).toMatch(/1 câu/)
    press('Làm tiếp')
    type(screen.getByRole('textbox', { name: /\(2\)/ }), 'am')
    expect(pageText()).toContain('1/1')
    submit()
    await result()
    expect(sentAnswers(server)).toEqual({ 41: { F01: 'are', F02: 'am' } })
  })

  it('chọn nhiều đáp án: gửi mảng mã; bỏ hết thì thành chưa trả lời', async () => {
    const server = liveServer()
    await openActivity(ids.several, 'Choose the toys.')
    await screen.findByText('Which are toys?')
    pick(1, 'doll')
    pick(1, 'doll')
    expect(pageText()).toContain('0/1')
    pick(1, 'doll')
    pick(1, 'robot')
    submit()
    await result()
    expect([...sentAnswers(server)[51]].sort()).toEqual(['C1', 'C3'])
    expect(pageText()).toContain('1/1')
  })
})

describe('nộp bài', () => {
  it('còn câu trống thì hỏi lại; "Làm tiếp" không nộp', async () => {
    const server = liveServer()
    await openActivity(ids.matching, 'Match the animals.')
    fireEvent.click(await screen.findByRole('button', { name: /goldfish/ }))
    press(/It lives in water/)
    submit()
    const dialog = await screen.findByRole('dialog')
    expect(dialog.textContent).toMatch(/2 câu/)
    press('Làm tiếp')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(server.sent('POST', /submit$/)).toHaveLength(0)
    expect(screen.getByRole('button', { name: /goldfish/ }).textContent).toContain('It lives in water.')
  })

  it('vẫn nộp khi thiếu câu: câu trống tính sai, bài chưa hoàn thành, làm nốt được', async () => {
    const server = liveServer()
    await openActivity(ids.quiz, 'Read about the kite club.')
    await screen.findByText('The club meets on Sunday.')
    pick(1, 'True')
    submit()
    await screen.findByRole('dialog')
    press('Vẫn nộp bài')
    await result()
    expect(sentAnswers(server)).toEqual({ 1: 'TRUE', 2: null })
    expect(pageText()).toMatch(/50\s*\/\s*100/)
    expect(pageText()).toMatch(/[Cc]hưa được tính là hoàn thành/)
    expect(review()[1]).toMatch(/Chưa trả lời/)
    expect(server.state.activities[0].status).toBe('IN_PROGRESS')
    press('Làm nốt câu còn trống')
    expect(within(cau(1)).getByRole('button', { name: 'True' }).getAttribute('aria-pressed')).toBe('true')
    pick(2, 'False')
    submit()
    await screen.findByText(/hoàn thành bài này/, {}, wait)
    expect(server.sent('POST', /\/attempts$/)).toHaveLength(2)
    expect(server.state.activities[0].status).toBe('DONE')
  })

  it('chưa trả lời câu nào mà nộp cũng được hỏi lại', async () => {
    const server = liveServer()
    await openActivity(ids.quiz, 'Read about the kite club.')
    await screen.findByText('The club meets on Sunday.')
    submit()
    expect((await screen.findByRole('dialog')).textContent).toMatch(/2 câu/)
    expect(server.sent('POST', /submit$/)).toHaveLength(0)
  })

  it('bấm nộp hai lần chỉ nộp một lần, và không sửa được trong lúc nộp', async () => {
    const server = liveServer()
    const release = server.hold('POST', /submit$/)
    await openActivity(ids.quiz, 'Read about the kite club.')
    await screen.findByText('The club meets on Sunday.')
    pick(1, 'True')
    pick(2, 'False')
    const send = button('Nộp bài')
    fireEvent.click(send)
    fireEvent.click(send)
    await until(() => expect(server.sent('POST', /submit$/)).toHaveLength(1))
    expect(send.disabled).toBe(true)
    expect(within(cau(2)).queryAllByRole('button').filter(item => !(item as HTMLButtonElement).disabled)).toHaveLength(0)
    await release()
    await result()
    expect(server.sent('POST', /submit$/)).toHaveLength(1)
    expect(server.state.attempts).toHaveLength(1)
  })

  it('mất mạng lúc nộp: báo chưa nộp, giữ câu trả lời, nộp lại ra đúng kết quả của lượt đó', async () => {
    const server = liveServer()
    // Máy chủ đã chấm nhưng câu trả lời không về tới nơi.
    let lost = false
    const real = globalThis.fetch
    vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
      const response = await real(path, init)
      if (/submit$/.test(path) && !lost) { lost = true; throw new TypeError('Failed to fetch') }
      return response
    })
    await openActivity(ids.quiz, 'Read about the kite club.')
    await screen.findByText('The club meets on Sunday.')
    pick(1, 'True')
    pick(2, 'True')
    submit()
    expect((await screen.findByRole('alert', {}, wait)).textContent).toMatch(/Chưa nộp được/)
    expect(within(cau(2)).getByRole('button', { name: 'True' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.queryByText('Em đã nộp bài!')).toBeNull()
    submit()
    await result()
    expect(pageText()).toMatch(/50\s*\/\s*100/)
    expect(server.state.attempts).toHaveLength(1)
  })

  it('hết phiên lúc nộp thì sang đăng nhập, không báo đã nộp', async () => {
    const server = liveServer()
    await openActivity(ids.quiz, 'Read about the kite club.')
    await screen.findByText('The club meets on Sunday.')
    pick(1, 'True')
    pick(2, 'False')
    server.reply('POST', /submit$/, fail(401, 'UNAUTHENTICATED', 'Em cần đăng nhập'), 1)
    submit()
    await screen.findByRole('heading', { level: 1, name: 'Đăng nhập' }, wait)
    expect(screen.queryByText('Em đã nộp bài!')).toBeNull()
  })
})

describe('kết quả', () => {
  it('hiện điểm, từng câu đúng/sai với chữ của lựa chọn và đáp án đúng; trước khi nộp thì không', async () => {
    liveServer()
    await openActivity(ids.matching, 'Match the animals.')
    await screen.findByRole('button', { name: /goldfish/ })
    expect(pageText()).not.toMatch(/Đáp án đúng/)
    fireEvent.click(screen.getByRole('button', { name: /goldfish/ }))
    for (let count = 0; count < 3; count += 1) fireEvent.click(within(screen.getByRole('group', { name: /^Chọn/ })).getByRole('button', { name: /It can fly/ }))
    submit()
    await result()
    expect(pageText()).toMatch(/(?<!\d)33\s*\/\s*100/)
    expect(pageText()).toContain('1/3')
    expect(review()[0]).toMatch(/goldfish.*It can fly\..*It lives in water\./)
    expect(review()[0]).toContain('Chưa đúng')
    expect(review()[1]).toMatch(/Đúng/)
    expect(pageText()).not.toMatch(/\bC[123]\b/)
  })

  it('điểm thấp vẫn hoàn thành; làm lại thì lượt mới trống, điểm cao nhất được giữ', async () => {
    const server = liveServer()
    await openActivity(ids.quiz, 'Read about the kite club.')
    await screen.findByText('The club meets on Sunday.')
    pick(1, 'True')
    pick(2, 'False')
    submit()
    await result()
    expect(pageText()).toMatch(/100\s*\/\s*100/)
    press('Làm lại từ đầu')
    await screen.findByText('The club meets on Sunday.')
    expect(pageText()).toContain('0/2')
    expect(within(screen.getByRole('main')).queryAllByRole('button', { pressed: true })).toHaveLength(0)
    pick(1, 'False')
    pick(2, 'True')
    submit()
    await result()
    const score = (label: RegExp) => screen.getByText(label).nextElementSibling!.textContent
    expect(score(/^Điểm gần nhất/)).toBe('0')
    expect(score(/Điểm cao nhất/)).toBe('100')
    expect(server.state.attempts.map(item => item.attempt_id)).toEqual([501, 502])
    expect(server.state.activities[0].status).toBe('DONE')
  })

  it('làm tiếp nháp cũ, nộp, rồi làm lại: lượt mới không mang theo câu cũ', async () => {
    const server = liveServer()
    server.draft(ids.quiz, { 1: 'TRUE' })
    await openActivity(ids.quiz, 'Read about the kite club.')
    await screen.findByText('The club meets on Sunday.')
    pick(2, 'False')
    submit()
    await result()
    press('Làm lại từ đầu')
    expect(pageText()).toContain('0/2')
    pick(1, 'False')
    pick(2, 'True')
    submit()
    await screen.findByText(/^0$/, { selector: 'dd' }, wait)
    expect(server.state.attempts.map(item => item.values)).toEqual([{ 1: 'TRUE', 2: 'FALSE' }, { 1: 'FALSE', 2: 'TRUE' }])
  })

  it('cập nhật ngay tiến độ trong danh sách hoạt động', async () => {
    liveServer()
    await openActivity(ids.several, 'Choose the toys.')
    await screen.findByText('Which are toys?')
    pick(1, 'river')
    submit()
    await result()
    expect(screen.getByRole('link', { name: /Choose the toys/ }).textContent).toContain('Đã xong')
    expect(pageText()).toContain('1/6')
  })

  it('xong hoạt động bắt buộc cuối cùng thì báo Unit mới mở và cho đường vào', async () => {
    const server = liveServer({ change: data => {
      for (const item of data.activities) if (item.lesson_id === ids.lesson && item.activity_id !== ids.several) Object.assign(item, { status: 'DONE', percent: 100 })
    } })
    await openActivity(ids.several, 'Choose the toys.')
    await screen.findByText('Which are toys?')
    pick(1, 'river')
    submit()
    await screen.findByText(/Unit 2 vừa được mở/, {}, wait)
    for (const link of screen.getAllByRole('link', { name: /Vào Unit 2/ })) expect(link.getAttribute('href')).toBe(`/chuong-trinh/${ids.nextUnit}`)
    // Làm lại không báo mở lần nữa.
    cleanup()
    await openActivity(ids.several, 'Choose the toys.')
    await screen.findByText('Which are toys?')
    pick(1, 'robot')
    submit()
    await result()
    expect(screen.queryByText(/vừa được mở/)).toBeNull()
    expect(server.state.attempts).toHaveLength(2)
  })

  it('xong Unit cuối, không còn Unit nào để mở: không báo mở Unit', async () => {
    const server = liveServer({ change: data => {
      data.units = data.units.filter(item => item.unit_id === ids.unit)
      for (const item of data.activities) if (item.lesson_id === ids.lesson && item.activity_id !== ids.several) Object.assign(item, { status: 'DONE', percent: 100 })
    } })
    await openActivity(ids.several, 'Choose the toys.')
    await screen.findByText('Which are toys?')
    pick(1, 'robot')
    submit()
    await result()
    expect(server.state.activities.filter(item => item.lesson_id === ids.lesson).every(item => item.status === 'DONE')).toBe(true)
    expect(screen.queryByText(/vừa được mở/)).toBeNull()
  })

  it('nộp xong con trỏ tới kết quả, làm lại thì về bài: dùng bàn phím và trình đọc không bị lạc', async () => {
    liveServer()
    await openActivity(ids.several, 'Choose the toys.')
    await screen.findByText('Which are toys?')
    pick(1, 'robot')
    submit()
    const heading = await result()
    await until(() => expect(document.activeElement).toBe(heading))
    press('Làm lại từ đầu')
    await until(() => expect(document.activeElement?.contains(cau(1))).toBe(true))
    expect(document.activeElement).not.toBe(document.body)
  })

  it('lượt đã nộp ở tab khác: lấy kết quả đã nộp, không báo "Đã lưu"', async () => {
    const server = liveServer()
    const draft = server.draft(ids.quiz, { 1: 'TRUE', 2: 'FALSE' })
    await openActivity(ids.quiz, 'Read about the kite club.')
    await screen.findByText('The club meets on Sunday.')
    draft.submitted_at = '2026-12-24T01:00:00.000Z'
    pick(2, 'True')
    await until(() => expect(server.sent('PUT', /answers$/)).toHaveLength(1))
    const main = screen.getByRole('main')
    await until(() => expect(main.textContent).toMatch(/đã được nộp/))
    expect(main.textContent).not.toContain('Đã lưu')
    await act(async () => { press(/kết quả/) })
    await result()
    expect(pageText()).toMatch(/100\s*\/\s*100/)
  })
})
