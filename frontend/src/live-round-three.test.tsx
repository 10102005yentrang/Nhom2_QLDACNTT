// Bài mẫu, âm thanh trong danh sách media và câu gõ chữ được chấm nới.
import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { ids, livePage, liveServer, openActivity, pageText, press, type, wait } from './live.test.helper'
import { isLooseMatch, toServerValue } from './live/answer-value'
import { activityKind } from './live/model'
import { wordTypeName } from './live/vocabulary'

livePage()
const SAMPLE = 'It is a red kite.\nI like it.'

describe('bài mẫu', () => {
  const withSample = (data: any) => { data.activities.find((item: any) => item.activity_id === ids.writing).samples = [{ code: 'S1', text: SAMPLE }] }

  it('chỉ hiện sau khi nộp, kèm câu hỏi và lời nhắc bài của em có thể khác', async () => {
    liveServer({ change: withSample })
    await openActivity(ids.writing, 'Write about your kite.')
    type(await screen.findByRole('textbox', {}, wait), 'My kite is red.')
    expect(pageText()).not.toContain('It is a red kite.')
    press('Nộp bài viết')
    const heading = await screen.findByRole('heading', { name: 'Bài mẫu để em so sánh' }, wait)
    const box = heading.closest('section')!
    expect(box.querySelector('dt')!.textContent).toBe('What colour is it?')
    expect(box.querySelector('dd')!.textContent).toBe(SAMPLE)
    expect(box.textContent).toMatch(/có thể khác mà vẫn đúng/)
  })

  it('bài chưa có mẫu thì không hiện khung bài mẫu', async () => {
    liveServer()
    await openActivity(ids.writing, 'Write about your kite.')
    type(await screen.findByRole('textbox', {}, wait), 'My kite is red.')
    press('Nộp bài viết')
    await screen.findByRole('checkbox', { name: /viết đủ câu/ }, wait)
    expect(pageText()).not.toContain('Bài mẫu')
  })
})

it('âm thanh trong danh sách media có trình phát, không cần trường audio', async () => {
  liveServer({ change: (data: any) => { data.activities.find((item: any) => item.activity_id === ids.reading).media = [
    { media_id: 1, media_type: 'AUDIO', url: '/api/trial-media/X.mp3', duration_sec: 9 }] } })
  await openActivity(ids.reading, 'Listen and read.')
  const player = await screen.findByLabelText('Âm thanh của bài', {}, wait)
  expect([player.tagName, player.getAttribute('src')]).toEqual(['AUDIO', '/api/trial-media/X.mp3'])
})

describe('lời nhắc khi viết khác đáp án mà vẫn đúng', () => {
  const text = { input: { type: 'TEXT' } }
  const fields = { input: { type: 'MULTI_FIELD', fields: [{ id: 'F01' }, { id: 'F02' }] } }
  it.each([['a sofa.', 'sofa', true], ['Sofa', 'sofa', false], ['  Mi’s ', "mi's", false], ['television', 'tv', true]])('%s / %s', (value, correct_value, loose) => {
    expect(isLooseMatch(text, { value, correct_value })).toBe(loose)
  })
  it('nhiều ô, câu chọn và bài đã gỡ', () => {
    expect(isLooseMatch(fields, { value: { F01: 'the bed', F02: 'desk' }, correct_value: { F01: 'bed', F02: 'desk' } })).toBe(true)
    expect(isLooseMatch(fields, { value: { F01: 'Bed', F02: 'desk' }, correct_value: { F01: 'bed', F02: 'desk' } })).toBe(false)
    expect(isLooseMatch({ input: { type: 'SINGLE_CHOICE' } }, { value: 'A', correct_value: 'B' })).toBe(false)
    expect(isLooseMatch(undefined, { value: 'a', correct_value: 'b' })).toBe(false)
  })
})

describe('bài dễ làm trên điện thoại', () => {
  const change = (id: number, edit: (activity: any) => void) => ({ change: (data: any) => edit(data.activities.find((item: any) => item.activity_id === id)) })

  it('ghi nhãn hình dùng danh sách chạm rồi chọn, không lặp bộ lựa chọn ở từng câu', async () => {
    liveServer(change(ids.matching, activity => { activity.activity_type = 'LABEL_PICTURE' }))
    await openActivity(ids.matching, 'Match the animals.')
    await screen.findByText(/Chạm vào một mục, rồi chọn phần nối/, {}, wait)
  })

  it('ô đứng một mình trên dòng rộng gần hết dòng, ô giữa câu thì không', async () => {
    liveServer(change(ids.typing, activity => { activity.questions[0].prompt = 'eggs\n______' }))
    await openActivity(ids.typing, 'Fill in the gaps.')
    const alone = await screen.findByRole('textbox', { name: 'Câu 1' }, wait)
    expect(alone.style.width).toContain('100%')
    type(alone, 'If we use the car all the time,\nwe will make the air dirty.')
    expect([alone.tagName, (alone as HTMLTextAreaElement).value]).toEqual(['TEXTAREA', 'If we use the car all the time, we will make the air dirty.'])
  })

  it('danh sách có số sẵn thì không thêm dấu chấm đầu dòng', async () => {
    liveServer(change(ids.reading, activity => { activity.content.blocks = [{ type: 'LIST', items: ['1. One', '2. Two'] }, { type: 'LIST', items: ['One', '2. Two'] }] }))
    await openActivity(ids.reading, 'Listen and read.')
    const item = await screen.findByText('1. One', {}, wait)
    expect(item.parentElement!.className).toContain('live-list--numbered')
    expect(screen.getByText('One').parentElement!.className).not.toContain('numbered')
  })
})

it.each([['n, v', 'danh từ, động từ'], ['poss adj', 'tính từ sở hữu'], ['pron, det', 'đại từ, từ hạn định'], ['n (plural)', 'danh từ số nhiều'], ['adj.', 'tính từ']])('từ loại %s hiện bằng tiếng Việt', (code, label) => {
  expect(wordTypeName(code)).toBe(label)
})

it('dấu câu sau ô trống đi cùng ô, chữ của câu giữ nguyên', async () => {
  liveServer({ change: (data: any) => { data.activities.find((item: any) => item.activity_id === ids.typing).questions[0].prompt = 'My kite ______. It is new.' } })
  await openActivity(ids.typing, 'Fill in the gaps.')
  const box = await screen.findByRole('textbox', { name: 'Câu 1' }, wait)
  expect(box.parentElement!.className).toBe('live-blank-mark')
  expect(box.parentElement!.textContent).toBe('.')
  expect(box.closest('.question-prompt')!.textContent).toBe('My kite . It is new.')
})

it.each([
  ['đề đã có số "1."', ['1. What colour is it?', '2. Who do you fly it with?'], true],
  ['đề đã có số "(1)"', ['(1) Name of the kite', '(2) Where is it?'], true],
  ['đề chưa có số', ['What colour is it?', '2. Who do you fly it with?'], false],
])('việc cần làm không bị đánh số hai lần: %s', async (_name, prompts, numbered) => {
  liveServer({ change: (data: any) => { data.activities.find((item: any) => item.activity_id === ids.writing).content.self_items = prompts.map((prompt, index) => ({ code: `S${index + 1}`, prompt })) } })
  await openActivity(ids.writing, 'Write about your kite.')
  const item = await screen.findByText(prompts[0], {}, wait)
  expect(item.parentElement!.className.includes('live-list--numbered')).toBe(numbered)
})

it.each([
  ['Write 40-50 words about your kite.', '30', 'Đề bài cần 40–50 từ', true],
  ['Write about 50 words about your kite.', '30', 'Đề bài cần khoảng 50 từ', true],
  ['Write about 50 words about your kite.', '45', 'Đề bài cần khoảng 50 từ', false],
])('nhắc số từ của đề "%s" khi đã viết %s từ', async (instruction, count, label, short) => {
  liveServer({ change: (data: any) => { data.activities.find((item: any) => item.activity_id === ids.writing).instruction = instruction } })
  await openActivity(ids.writing, instruction)
  type(await screen.findByRole('textbox', {}, wait), Array(Number(count)).fill('kite').join(' '))
  const hint = await screen.findByText(new RegExp(label), {}, wait)
  expect(hint.className === 'live-missing').toBe(short)
})

it('các hình liền nhau xếp chung một hàng; hàng ngay trước hội thoại được thu nhỏ', async () => {
  const image = (id: number) => ({ type: 'IMAGE', media_id: id, caption: `Hình ${id}` })
  const text = { type: 'TEXT', text: 'Look at them.' }
  const talk = { type: 'DIALOGUE', lines: [{ speaker: 'Bao', text: 'Hello!' }] }
  liveServer({ change: (data: any) => {
    const activity = data.activities.find((item: any) => item.activity_id === ids.reading)
    activity.media = [1, 2, 3, 4, 5, 6].map(id => ({ media_id: id, media_type: 'IMAGE', url: `/media/${id}.png` }))
    activity.content.blocks = [image(1), image(2), talk, image(3), image(4), text, image(5), text, { type: 'CONTEXT_REF', blocks: [image(6), talk] }]
  } })
  await openActivity(ids.reading, 'Listen and read.')
  await screen.findByAltText('Hình 1', {}, wait)
  const row = (id: number) => screen.getByAltText(`Hình ${id}`).closest('.live-images')
  expect(row(1)!.className).toContain('live-images--talk')
  expect(row(2)).toBe(row(1))
  expect(row(4)).toBe(row(3))
  expect(row(3)!.className).toBe('live-images')
  expect(row(5)).toBeNull()
  expect(row(6)!.className).toContain('live-images--talk')
})

it('nhãn của bài nói có ô gõ không gọi là bài viết', () => {
  const label = (skill: string) => activityKind({ skill, grading_mode: 'SELF', activity_type: 'FREE_TEXT' })
  expect(label('SPEAKING')).toBe('Nói · Tự luyện')
  expect(label('WRITING')).toBe('Viết · Bài viết tự đánh giá')
})

it.each(['didn’t', 'didn´t', 'didn`t'])('gửi %s lên máy chủ với nháy thẳng', value => {
  expect(toServerValue({ input: { type: 'TEXT' } }, value)).toBe("didn't")
})
