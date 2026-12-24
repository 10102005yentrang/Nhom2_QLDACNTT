// Dụng cụ chung của các file live-*.test.tsx: một máy chủ giả trong trình duyệt, trả đúng dạng của
// docs/system-design/API_Contract.md và từ chối những gì contract từ chối. Mọi nội dung học là tự viết;
// ID và tên Unit cố ý khác dữ liệu thật để lộ chỗ ghi cứng.
import { createElement } from 'react'
import { afterEach, beforeEach, vi } from 'vitest'
import { act, cleanup, configure, fireEvent, getConfig, render, screen, waitFor } from '@testing-library/react'

type Json = any
export type Call = { method: string, path: string, query: URLSearchParams, body: Json, studentId: string | null } // studentId: header X-Student-Id
type Reply = { status: number, body?: Json, headers?: Record<string, string> }
type Match = [method: string, path: string | RegExp]

const ok = (data: Json, status = 200): Reply => ({ status, body: { data } })
export const fail = (status: number, code: string, message: string, extra: { fields?: Record<string, string>, retryAfter?: number } = {}): Reply => ({
  status,
  body: { error: { code, message, ...(extra.fields && { fields: extra.fields }) } },
  headers: extra.retryAfter ? { 'Retry-After': String(extra.retryAfter) } : undefined,
})
const round = (value: number) => Math.round(value * 100) / 100

const lan = { student_id: 31, username: 'lanchi6b', full_name: 'Đỗ Lan Chi' }
export const password = 'mat-khau-thu'
// Em thứ hai dùng chung máy.
export const huy = { student_id: 77, username: 'quanghuy', full_name: 'Trần Quang Huy', password: 'thuyen-giay' }

const choices = (...labels: string[]) => labels.map((label, index) => ({ id: `C${index + 1}`, label }))
const trueFalse = [{ id: 'TRUE', label: 'True' }, { id: 'FALSE', label: 'False' }]
const activity = (id: number, lesson: number, rest: Json) => ({
  activity_id: id, lesson_id: lesson, code: `T-${id}`, sort_order: id, skill: 'VOCAB', grading_mode: 'AUTO', activity_type: 'MULTIPLE_CHOICE',
  instruction: `Task ${id}`, required: true, status: 'NOT_STARTED', percent: 0, latest_score: null, best_score: null,
  content: { widget: null, blocks: [], self_items: [], self_study_note: null, requires_text: false, ...rest.content },
  audio: null, media: [], questions: [], checklist: [], ...Object.fromEntries(Object.entries(rest).filter(([key]) => key !== 'content')),
})
// `key` và `checklist` là phần máy chủ giữ riêng: không bao giờ có trong câu trả lời trước khi nộp.
const question = (id: number, prompt: string, input: Json, key: Json) => ({ question_id: id, code: `Q-${id}`, sort_order: id, prompt, points: 1, media_id: null, input, key })

const animals = choices('It lives in water.', 'It can fly.', 'It eats bamboo.')
const groups = choices('Fruit', 'Animal')
export const ids = {
  unit: 711, nextUnit: 712, review: 790, soon: 777, lesson: 8101, lessonTwo: 8102,
  quiz: 9001, matching: 9002, sorting: 9003, typing: 9004, fields: 9005, several: 9006, writing: 9007, reading: 9008, project: 9009, speaking: 9010,
}

export function curriculum() {
  const l = ids.lesson
  return {
    units: [
      { unit_id: ids.unit, code: 'T01', volume: 1, unit_type: 'UNIT', number: 1, title: 'Sunny Kites', sort_order: 1, published: true },
      { unit_id: ids.nextUnit, code: 'T02', volume: 1, unit_type: 'UNIT', number: 2, title: 'Paper Boats', sort_order: 2, published: true },
      { unit_id: ids.review, code: 'TR1', volume: 1, unit_type: 'REVIEW', number: 1, title: 'Look Back One', sort_order: 4, published: true },
      { unit_id: ids.soon, code: 'T07', volume: 2, unit_type: 'UNIT', number: 7, title: 'Moon Garden', sort_order: 8, published: false },
    ] as Json[],
    lessons: [
      { lesson_id: l, unit_id: ids.unit, code: 'T01-A', lesson_type: 'GS', title: 'Morning Wind', page_from: 6, page_to: 7, sort_order: 1 },
      { lesson_id: ids.lessonTwo, unit_id: ids.unit, code: 'T01-B', lesson_type: 'SKILLS', title: 'Evening Rain', page_from: null, page_to: null, sort_order: 2 },
      { lesson_id: 8201, unit_id: ids.nextUnit, code: 'T02-A', lesson_type: 'GS', title: 'Down The River', page_from: null, page_to: null, sort_order: 1 },
    ] as Json[],
    activities: [
      activity(ids.quiz, l, { skill: 'READING', activity_type: 'TRUE_FALSE', instruction: 'Read about the kite club.',
        content: { blocks: [{ type: 'TEXT', text: 'The kite club meets on Sunday by the lake.' }] }, questions: [
          question(1, 'The club meets on Sunday.', { type: 'SINGLE_CHOICE', choices: trueFalse }, 'TRUE'),
          question(2, 'The club meets in a museum.', { type: 'SINGLE_CHOICE', choices: trueFalse }, 'FALSE')] }),
      activity(ids.matching, l, { activity_type: 'MATCHING', instruction: 'Match the animals.', questions: [
        question(11, 'goldfish', { type: 'SINGLE_CHOICE', choices: animals }, 'C1'),
        question(12, 'parrot', { type: 'SINGLE_CHOICE', choices: animals }, 'C2'),
        question(13, 'panda', { type: 'SINGLE_CHOICE', choices: animals }, 'C3')] }),
      activity(ids.sorting, l, { activity_type: 'CLASSIFICATION', instruction: 'Sort the words.', questions: [
        question(21, 'mango', { type: 'SINGLE_CHOICE', choices: groups }, 'C1'),
        question(22, 'tiger', { type: 'SINGLE_CHOICE', choices: groups }, 'C2'),
        question(23, 'papaya', { type: 'SINGLE_CHOICE', choices: groups }, 'C1')] }),
      activity(ids.typing, l, { skill: 'GRAMMAR', activity_type: 'GAP_FILL', instruction: 'Fill in the gaps.', questions: [
        question(31, 'My kite ______ blue.', { type: 'TEXT' }, 'is'),
        question(32, 'Write the short form of "do not".', { type: 'TEXT' }, "don't")] }),
      activity(ids.fields, l, { skill: 'GRAMMAR', activity_type: 'GAP_FILL', instruction: 'Complete the chat.', questions: [
        question(41, 'Where (1) ______ you? I (2) ______ here.', { type: 'MULTI_FIELD', fields: [{ id: 'F01', label: '(1)' }, { id: 'F02', label: '(2)' }] }, { F01: 'are', F02: 'am' })] }),
      activity(ids.several, l, { instruction: 'Choose the toys.', questions: [
        question(51, 'Which are toys?', { type: 'MULTI_CHOICE', choices: choices('robot', 'river', 'doll') }, ['C1', 'C3'])] }),
      activity(ids.writing, ids.lessonTwo, { skill: 'WRITING', grading_mode: 'SELF', activity_type: 'FREE_TEXT', instruction: 'Write about your kite.', required: false,
        content: { requires_text: true, self_items: [{ code: 'S1', prompt: 'What colour is it?' }, { code: 'S2', prompt: 'Who do you fly it with?' }] },
        checklist: [{ id: 'K1', label: 'Em đã viết đủ câu' }, { id: 'K2', label: 'Em đã đọc lại bài' }] }),
      activity(ids.reading, ids.lessonTwo, { grading_mode: 'NONE', activity_type: 'DIALOGUE', instruction: 'Listen and read.', required: false,
        content: { blocks: [{ type: 'DIALOGUE', lines: [{ speaker: 'Bao', text: 'Look at my kite!' }] }] } }),
      activity(ids.project, ids.lessonTwo, { grading_mode: 'SELF', activity_type: 'PROJECT', instruction: 'Make a paper kite.', required: false,
        checklist: [{ id: 'P1', label: 'Em đã làm xong con diều' }] }),
      activity(ids.speaking, ids.lessonTwo, { skill: 'SPEAKING', grading_mode: 'SELF', activity_type: 'SPEAKING_PRACTICE', instruction: 'Talk about the wind.', required: false,
        checklist: [{ id: 'N1', label: 'Em đã nói thành tiếng' }] }),
      activity(9201, 8201, { instruction: 'Look at the boats.', questions: [question(61, 'Boats float.', { type: 'SINGLE_CHOICE', choices: trueFalse }, 'TRUE')] }),
    ] as Json[],
    canDo: [
      { can_do_id: 601, unit_id: ids.unit, sort_order: 1, statement: 'talk about kites', checked: false },
      { can_do_id: 602, unit_id: ids.unit, sort_order: 2, statement: 'read a weather note', checked: false },
    ] as Json[],
    words: [
      { vocab_id: 1, unit_id: ids.unit, word: 'breeze', phonetic: '/briːz/', part_of_speech: 'n', meaning_vi: 'gió nhẹ', example: 'A breeze is good for kites.', audio: null },
      { vocab_id: 2, unit_id: ids.unit, word: 'string', phonetic: '/strɪŋ/', part_of_speech: 'n', meaning_vi: 'sợi dây', example: 'Hold the string.', audio: null },
    ] as Json[],
  }
}

const blank = (value: Json) => typeof value !== 'string' || value.trim() === ''
const full = ({ input }: Json, value: Json) => value === null || value === undefined ? false
  : input.type === 'MULTI_FIELD' ? input.fields.every((field: Json) => !blank(value[field.id])) : true

// Kiểm kiểu của `value` như contract mục 4. Trả giá trị sẽ lưu, hoặc undefined khi phải từ chối.
function accept({ input }: Json, value: Json): Json {
  if (value === null || value === '') return null
  const codes = input.choices?.map((choice: Json) => choice.id)
  if (input.type === 'SINGLE_CHOICE') return codes.includes(value) ? value : undefined
  if (input.type === 'TEXT') return typeof value !== 'string' || value.length > 1000 ? undefined : blank(value) ? null : value
  if (input.type === 'MULTI_CHOICE') {
    if (!Array.isArray(value) || new Set(value).size !== value.length || value.some(item => !codes.includes(item))) return undefined
    return value.length ? [...value].sort() : null
  }
  if (typeof value !== 'object' || Array.isArray(value)) return undefined
  if (Object.entries(value).some(([id, text]) => !input.fields.some((field: Json) => field.id === id) || typeof text !== 'string')) return undefined
  const filled = Object.entries(value).filter(([, text]) => !blank(text))
  return filled.length ? Object.fromEntries(filled) : null
}
const plain = (text: string) => text.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()
function correct({ input, key }: Json, value: Json) {
  if (!full({ input }, value)) return false
  if (input.type === 'TEXT') return plain(value) === key
  if (input.type === 'MULTI_FIELD') return Object.keys(key).every(id => plain(value[id]) === key[id])
  return JSON.stringify(value) === JSON.stringify(key)
}

export function liveServer({ signedIn = true, change }: { signedIn?: boolean, change?: (data: ReturnType<typeof curriculum>) => void } = {}) {
  const data = curriculum()
  change?.(data)
  const state = {
    ...data,
    student: signedIn ? lan : null as typeof lan | null,
    accounts: [{ ...lan, password }],
    attempts: [] as Json[],
    self: {} as Record<number, Json>,
    resume: null as Json,
  }
  const calls: Call[] = []
  const rules: Array<{ match: Match, reply: Reply | 'network' | ((call: Call) => Reply | undefined), times: number }> = []
  const gates: Array<{ match: Match, opened: Promise<void> }> = []
  let nextAttempt = 501
  let submittedCount = 0

  const lessonsOf = (unitId: number) => state.lessons.filter(item => item.unit_id === unitId)
  const activitiesOf = (lessonIds: number[]) => state.activities.filter(item => lessonIds.includes(item.lesson_id))
  const meter = (items: Json[]) => {
    const required = items.filter(item => item.required)
    const done = required.filter(item => item.status === 'DONE').length
    return { status: required.length && done === required.length ? 'DONE' : items.some(item => item.status !== 'NOT_STARTED') ? 'IN_PROGRESS' : 'NOT_STARTED',
      done_activities: done, total_activities: required.length, percent: required.length ? round(done / required.length * 100) : 0 }
  }
  const unitProgress = (unit: Json) => unit.progress ?? meter(activitiesOf(lessonsOf(unit.unit_id).map(item => item.lesson_id)))
  function access(unit: Json) {
    if (unit.access) return unit.access
    if (!unit.published) return 'COMING_SOON'
    const chain = state.units.filter(item => item.unit_type === 'UNIT').sort((a, b) => a.sort_order - b.sort_order)
    if (unit.unit_type === 'REVIEW') return [2, 1, 0].every(back => chain.some(item => item.number === unit.number * 3 - back && unitProgress(item).status === 'DONE')) ? 'OPEN' : 'LOCKED'
    const before = chain[chain.indexOf(unit) - 1]
    return !before || unitProgress(before).status === 'DONE' ? 'OPEN' : 'LOCKED'
  }
  const showUnit = ({ published: _, ...unit }: Json) => ({ ...unit, access: access(state.units.find(item => item.unit_id === unit.unit_id)), progress: unitProgress(unit) })
  const showLesson = (lesson: Json) => ({ ...lesson, progress: lesson.progress ?? meter(activitiesOf([lesson.lesson_id])) })
  const summary = ({ lesson_id: _, content: _c, audio: _a, media: _m, questions: _q, checklist: _k, samples: _s, ...rest }: Json) => rest
  const statusOf = ({ status, percent, latest_score, best_score }: Json) => ({ status, percent, latest_score, best_score })
  const guard = (unitId: number) => {
    const unit = state.units.find(item => item.unit_id === unitId)
    if (!unit) return fail(404, 'UNIT_NOT_FOUND', 'Không tìm thấy Unit')
    return { OPEN: undefined, LOCKED: fail(403, 'UNIT_LOCKED', 'Em cần hoàn thành Unit trước'), COMING_SOON: fail(403, 'UNIT_NOT_PUBLISHED', 'Unit này chưa xuất bản') }[access(unit) as string]
  }
  const unitOf = (item: Json) => state.lessons.find(lesson => lesson.lesson_id === item.lesson_id)?.unit_id
  const showResult = (attempt: Json) => {
    const { questions } = state.activities.find(item => item.activity_id === attempt.activity_id) ?? attempt
    const results = questions.map((item: Json) => ({ question_id: item.question_id, value: attempt.values[item.question_id] ?? null, is_correct: correct(item, attempt.values[item.question_id]), correct_value: item.key }))
    const right = results.filter((item: Json) => item.is_correct).length
    return { attempt_id: attempt.attempt_id, activity_id: attempt.activity_id, status: 'SUBMITTED', submitted_at: attempt.submitted_at,
      score: round(right / questions.length * 100), max_score: 100, correct: right,
      answered: questions.filter((item: Json) => full(item, attempt.values[item.question_id])).length, total: questions.length, results }
  }
  const showDraft = (attempt: Json) => ({ attempt_id: attempt.attempt_id, activity_id: attempt.activity_id, status: 'DRAFT',
    answers: Object.entries(attempt.values).filter(([, value]) => value !== null).map(([id, value]) => ({ question_id: Number(id), value })) })
  const showSelf = (item: Json) => {
    const saved = state.self[item.activity_id]
    if (!saved) return null
    return { ...saved, status: item.status === 'DONE' ? 'DONE' : 'DRAFT', word_count: (saved.text_answer ?? '').split(/\s+/).filter(Boolean).length,
      post_submit: saved.confirmed ? { sample: item.samples ?? null, checklist: item.checklist } : null }
  }
  // Ghi trạng thái mới của một hoạt động, trả phần tiến độ chung của API 11, 15, 16.
  function finish(item: Json, change: Json) {
    const before = state.units.filter(unit => access(unit) === 'OPEN')
    if (item.status === 'DONE') { change.status = 'DONE'; change.percent = 100 }
    Object.assign(item, change)
    const opened = state.units.find(unit => access(unit) === 'OPEN' && !before.includes(unit))
    return { activity: statusOf(item), lesson_progress: meter(activitiesOf([item.lesson_id])), unlocked_unit_id: opened?.unit_id ?? null }
  }
  const touch = (item: Json, hasDraft: boolean) => { state.resume = { unit_id: unitOf(item), lesson_id: item.lesson_id, activity_id: item.activity_id, has_draft: hasDraft } }
  function saveAnswers(attempt: Json, item: Json, answers: Json) {
    if (!Array.isArray(answers)) return fail(400, 'VALIDATION_ERROR', 'Thông tin chưa hợp lệ')
    const next = { ...attempt.values }
    for (const { question_id: id, value } of answers) {
      const target = item.questions.find((entry: Json) => entry.question_id === id)
      const accepted = target && accept(target, value)
      if (accepted === undefined) return fail(400, 'INVALID_ANSWER', 'Câu trả lời không hợp lệ')
      next[id] = accepted
    }
    attempt.values = next
  }

  const routes: Array<[string, RegExp, (id: number, call: Call) => Reply]> = [
    ['POST', /^\/api\/auth\/register$/, (_, { body }) => {
      const extra = Object.keys(body).filter(key => !['full_name', 'username', 'password'].includes(key))
      if (extra.length) return fail(400, 'VALIDATION_ERROR', `Trường lạ: ${extra}`)
      const username = body.username.trim().toLowerCase()
      if (state.accounts.some(item => item.username === username)) return fail(409, 'USERNAME_TAKEN', 'Tên đăng nhập đã có')
      const account = { student_id: 32 + state.accounts.length, username, full_name: body.full_name.trim(), password: body.password }
      state.accounts.push(account)
      state.student = account
      const { password: _p, ...student } = account
      return ok(student, 201)
    }],
    ['POST', /^\/api\/auth\/login$/, (_, { body }) => {
      const account = state.accounts.find(item => item.username === body.username.trim().toLowerCase() && item.password === body.password)
      if (!account) return fail(401, 'INVALID_CREDENTIALS', 'Tên đăng nhập hoặc mật khẩu chưa đúng')
      const { password: _p, ...student } = account
      state.student = student
      return ok(student)
    }],
    ['POST', /^\/api\/auth\/logout$/, () => { state.student = null; return { status: 204 } }],
    ['GET', /^\/api\/auth\/me$/, () => { const { student_id, username, full_name } = state.student!; return ok({ student_id, username, full_name }) }],
    ['PUT', /^\/api\/auth\/password$/, (_, { body }) => {
      const account = state.accounts.find(item => item.student_id === state.student!.student_id)!
      if (body.current_password !== account.password) return fail(400, 'WRONG_PASSWORD', 'Mật khẩu hiện tại chưa đúng')
      if (typeof body.new_password !== 'string' || body.new_password.length < 6) return fail(400, 'VALIDATION_ERROR', 'Thông tin chưa hợp lệ', { fields: { new_password: 'Mật khẩu cần 6–128 ký tự' } })
      account.password = body.new_password
      return { status: 204 }
    }],
    ['GET', /^\/api\/units$/, () => ok(state.units.map(showUnit))],
    ['GET', /^\/api\/units\/(\d+)\/lessons$/, id => guard(id) ?? ok(lessonsOf(id).map(showLesson))],
    ['GET', /^\/api\/units\/(\d+)\/can-do$/, id => guard(id) ?? ok(state.canDo.filter(item => item.unit_id === id).map(({ unit_id: _, ...item }) => item))],
    ['PUT', /^\/api\/can-do\/(\d+)$/, (id, { body }) => {
      const item = state.canDo.find(entry => entry.can_do_id === id)
      if (typeof body.checked !== 'boolean') return fail(400, 'VALIDATION_ERROR', 'Thông tin chưa hợp lệ')
      item.checked = body.checked
      const { unit_id: _, ...shown } = item
      return ok(shown)
    }],
    ['GET', /^\/api\/lessons\/(\d+)$/, id => {
      const lesson = state.lessons.find(item => item.lesson_id === id)
      return !lesson ? fail(404, 'LESSON_NOT_FOUND', 'Không tìm thấy bài học') : guard(lesson.unit_id) ?? ok({ unavailable_activity_count: 0, ...showLesson(lesson), activities: activitiesOf([id]).map(summary) })
    }],
    ['GET', /^\/api\/activities\/(\d+)$/, id => {
      const item = state.activities.find(entry => entry.activity_id === id)
      if (!item) return fail(404, 'ACTIVITY_NOT_FOUND', 'Không tìm thấy hoạt động')
      const { checklist: _, samples: _s, ...shown } = item
      const draft = state.attempts.find(attempt => attempt.activity_id === id && !attempt.submitted_at)
      return guard(unitOf(item)) ?? ok({ ...shown, questions: item.questions.map(({ key: _k, ...rest }: Json) => rest),
        draft: draft ? { attempt_id: draft.attempt_id, answers: showDraft(draft).answers } : null, self_assessment: item.grading_mode === 'SELF' ? showSelf(item) : null })
    }],
    ['POST', /^\/api\/activities\/(\d+)\/attempts$/, id => {
      const item = state.activities.find(entry => entry.activity_id === id)
      if (item.grading_mode !== 'AUTO') return fail(409, 'WRONG_GRADING_MODE', 'Sai loại hoạt động')
      const open = state.attempts.find(attempt => attempt.activity_id === id && !attempt.submitted_at)
      if (open) return ok(showDraft(open))
      const attempt = { attempt_id: nextAttempt++, activity_id: id, values: {}, submitted_at: null }
      state.attempts.push(attempt)
      touch(item, true)
      return ok(showDraft(attempt), 201)
    }],
    ['PUT', /^\/api\/attempts\/(\d+)\/answers$/, (id, { body }) => {
      const attempt = state.attempts.find(entry => entry.attempt_id === id)
      if (!attempt) return fail(404, 'ATTEMPT_NOT_FOUND', 'Không tìm thấy lượt làm')
      if (attempt.submitted_at) return fail(409, 'ATTEMPT_SUBMITTED', 'Lượt này đã nộp')
      const item = state.activities.find(entry => entry.activity_id === attempt.activity_id)
      const refused = saveAnswers(attempt, item, body?.answers)
      if (refused) return refused
      const answered = item.questions.filter((entry: Json) => full(entry, attempt.values[entry.question_id])).length
      const percent = round(answered / item.questions.length * 100)
      if (item.status !== 'DONE') Object.assign(item, { status: 'IN_PROGRESS', percent })
      return ok({ attempt_id: id, answered, total: item.questions.length, percent })
    }],
    ['POST', /^\/api\/attempts\/(\d+)\/submit$/, (id, { body }) => {
      const attempt = state.attempts.find(entry => entry.attempt_id === id)
      if (!attempt) return fail(404, 'ATTEMPT_NOT_FOUND', 'Không tìm thấy lượt làm')
      const item = state.activities.find(entry => entry.activity_id === attempt.activity_id)
      if (attempt.submitted_at) return ok({ ...showResult(attempt), activity: statusOf(item), lesson_progress: meter(activitiesOf([item.lesson_id])), unlocked_unit_id: null })
      const refused = body && saveAnswers(attempt, item, body.answers)
      if (refused) return refused
      attempt.submitted_at = new Date(Date.UTC(2026, 11, 24, 2, submittedCount++)).toISOString()
      const result = showResult(attempt)
      const complete = result.answered === result.total
      touch(item, false)
      return ok({ ...result, ...finish(item, { status: complete ? 'DONE' : 'IN_PROGRESS', percent: round(result.answered / result.total * 100), latest_score: result.score, best_score: Math.max(result.score, item.best_score ?? 0) }) })
    }],
    ['GET', /^\/api\/attempts$/, (_, { query }) => {
      const page = Number(query.get('page') ?? 1)
      const size = Number(query.get('page_size') ?? 20)
      const only = query.get('activity_id')
      if (![page, size].every(value => Number.isInteger(value) && value > 0) || size > 50) return fail(400, 'VALIDATION_ERROR', 'Thông tin chưa hợp lệ', { fields: {} })
      const all = state.attempts.filter(item => item.submitted_at && (!only || item.activity_id === Number(only))).sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))
      return { status: 200, body: { data: all.slice((page - 1) * size, page * size).map(row), meta: { page, page_size: size, total: all.length } } }
    }],
    ['GET', /^\/api\/attempts\/(\d+)$/, id => {
      const attempt = state.attempts.find(entry => entry.attempt_id === id)
      return !attempt ? fail(404, 'ATTEMPT_NOT_FOUND', 'Không tìm thấy lượt làm') : ok(attempt.submitted_at ? showResult(attempt) : showDraft(attempt))
    }],
    ['PUT', /^\/api\/activities\/(\d+)\/self-assessment$/, (id, { body }) => {
      const item = state.activities.find(entry => entry.activity_id === id)
      if (item.grading_mode !== 'SELF') return fail(409, 'WRONG_GRADING_MODE', 'Sai loại hoạt động')
      const { text_answer: text, checklist, confirmed } = body ?? {}
      if (!(text === null || (typeof text === 'string' && text.length <= 5000)) || !Array.isArray(checklist) || typeof confirmed !== 'boolean'
        || new Set(checklist).size !== checklist.length || checklist.some((code: string) => !item.checklist.some((entry: Json) => entry.id === code))) return fail(400, 'VALIDATION_ERROR', 'Thông tin chưa hợp lệ', { fields: {} })
      const sealed = confirmed || Boolean(state.self[id]?.confirmed)
      if (sealed && item.content.requires_text && blank(text)) return fail(400, 'VALIDATION_ERROR', 'Thông tin chưa hợp lệ', { fields: { text_answer: 'Em cần viết bài trước khi nộp' } })
      state.self[id] = { text_answer: text, checklist, confirmed: sealed }
      const done = sealed && checklist.length === item.checklist.length
      touch(item, !sealed)
      const outcome = finish(item, { status: done ? 'DONE' : 'IN_PROGRESS', percent: item.checklist.length ? round(checklist.length / item.checklist.length * 100) : 0 })
      return ok({ ...showSelf(item), ...outcome })
    }],
    ['POST', /^\/api\/activities\/(\d+)\/confirm$/, id => {
      const item = state.activities.find(entry => entry.activity_id === id)
      if (item.grading_mode !== 'NONE') return fail(409, 'WRONG_GRADING_MODE', 'Sai loại hoạt động')
      touch(item, false)
      return ok(finish(item, { status: 'DONE', percent: 100 }))
    }],
    ['GET', /^\/api\/progress$/, () => {
      const units = state.units.filter(unit => access(unit) !== 'COMING_SOON')
      const { status: _, ...program } = meter(activitiesOf(units.flatMap(unit => lessonsOf(unit.unit_id).map(item => item.lesson_id))))
      return ok({ program, units: units.map(unit => ({ unit_id: unit.unit_id, ...unitProgress(unit) })), resume: state.resume })
    }],
    ['GET', /^\/api\/vocabulary$/, (_, { query }) => {
      const unitId = query.get('unit_id')
      const q = (query.get('q') ?? '').trim()
      if (!unitId && !q) return fail(400, 'VALIDATION_ERROR', 'Thông tin chưa hợp lệ')
      const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase()
      return (unitId ? guard(Number(unitId)) : undefined) ?? ok(state.words.filter(item => (!unitId || item.unit_id === Number(unitId))
        && access(state.units.find(unit => unit.unit_id === item.unit_id)) === 'OPEN' && fold(`${item.word} ${item.meaning_vi}`).includes(fold(q))))
    }],
  ]
  function row(attempt: Json) {
    const item = state.activities.find(entry => entry.activity_id === attempt.activity_id) ?? attempt.gone
    const lesson = state.lessons.find(entry => entry.lesson_id === item.lesson_id)
    const unit = state.units.find(entry => entry.unit_id === lesson.unit_id)
    return { attempt_id: attempt.attempt_id, activity_id: attempt.activity_id, activity_code: item.code, instruction: item.instruction,
      unit_id: unit.unit_id, unit_type: unit.unit_type, unit_number: unit.number, unit_title: unit.title,
      lesson_id: lesson.lesson_id, lesson_type: lesson.lesson_type, lesson_title: lesson.title,
      score: showResult(attempt).score, max_score: 100, submitted_at: attempt.submitted_at }
  }

  const matches = ([method, path]: Match, call: Call) => method === call.method && (typeof path === 'string' ? path === call.path : path.test(call.path))
  function answer(call: Call): Reply {
    const rule = rules.find(item => item.times > 0 && matches(item.match, call))
    if (rule) {
      rule.times -= 1
      if (rule.reply === 'network') throw new TypeError('Failed to fetch')
      const reply = typeof rule.reply === 'function' ? rule.reply(call) : rule.reply
      if (reply) return reply
    }
    if (!state.student && !/^\/api\/auth\/(login|register|logout)$/.test(call.path)) return fail(401, 'UNAUTHENTICATED', 'Em cần đăng nhập')
    if (state.student && call.studentId !== null && call.studentId !== String(state.student.student_id) && !/^\/api\/auth\/(login|register|me)$/.test(call.path)) return fail(409, 'ACCOUNT_CHANGED', 'Phiên này là của học sinh khác')
    for (const [method, pattern, handler] of routes) {
      const found = method === call.method && call.path.match(pattern)
      if (found) return handler(Number(found[1]), call)
    }
    return fail(404, 'NOT_FOUND', `Không có ${call.method} ${call.path}`)
  }

  vi.stubGlobal('fetch', vi.fn(async (input: string | URL, init: RequestInit = {}) => {
    const url = new URL(String(input), 'http://localhost')
    const call: Call = { method: (init.method ?? 'GET').toUpperCase(), path: url.pathname, query: url.searchParams, body: init.body ? JSON.parse(String(init.body)) : undefined,
      studentId: new Headers(init.headers).get('X-Student-Id') }
    calls.push(call)
    const reply = answer(call) // máy chủ xử lý ngay; `hold` chỉ giữ câu trả lời trên đường về
    const gate = gates.findIndex(item => matches(item.match, call))
    if (gate >= 0) await gates.splice(gate, 1)[0].opened
    return new Response(reply.status === 204 ? null : JSON.stringify(reply.body), { status: reply.status, headers: reply.headers })
  }))

  return {
    state,
    calls,
    sent: (method: string, path: string | RegExp) => calls.filter(call => matches([method, path], call)),
    // Trả lời khác đi cho những lần gọi tiếp theo; 'network' là không tới được máy chủ.
    reply(method: string, path: string | RegExp, reply: Reply | 'network' | ((call: Call) => Reply | undefined), times = Infinity) {
      const rule = { match: [method, path] as Match, reply, times }
      rules.unshift(rule)
      return () => { rule.times = 0 }
    },
    // Giữ câu trả lời của lần gọi kế tiếp cho tới khi gọi hàm trả về.
    hold(method: string, path: string | RegExp) {
      let open = () => {}
      gates.push({ match: [method, path], opened: new Promise(resolve => { open = resolve }) })
      return () => act(async () => { open() })
    },
    // Cửa sổ khác trên cùng máy đăng nhập em Huy. Em này chưa làm gì, nên mọi lượt có sau đó là do trang này ghi vào.
    switchToHuy() {
      const { password: _p, ...student } = huy
      state.accounts.push(huy)
      Object.assign(state, { student, attempts: [], self: {}, resume: null })
      for (const item of state.activities) Object.assign(item, { status: 'NOT_STARTED', percent: 0, latest_score: null, best_score: null })
      for (const item of state.canDo) item.checked = false
    },
    // Ghi sẵn một lượt đã nộp vào lịch sử.
    submitted(activityId: number, values: Json) {
      const attempt = { attempt_id: nextAttempt++, activity_id: activityId, values, submitted_at: new Date(Date.UTC(2026, 11, 24, 2, submittedCount++)).toISOString() }
      state.attempts.push(attempt)
      const item = state.activities.find(entry => entry.activity_id === activityId)
      const { score, answered, total } = showResult(attempt)
      Object.assign(item, { status: answered === total ? 'DONE' : 'IN_PROGRESS', percent: round(answered / total * 100), latest_score: score, best_score: Math.max(score, item.best_score ?? 0) })
      return attempt.attempt_id
    },
    draft(activityId: number, values: Json) {
      const attempt = { attempt_id: nextAttempt++, activity_id: activityId, values, submitted_at: null as string | null }
      state.attempts.push(attempt)
      const item = state.activities.find(entry => entry.activity_id === activityId)
      Object.assign(item, { status: 'IN_PROGRESS', percent: round(Object.keys(values).length / item.questions.length * 100) })
      touch(item, true)
      return attempt
    },
  }
}

// --- Dùng trang ---

// Ca đầu của mỗi file phải nạp cả ứng dụng: trên máy tải nặng quá 5 giây mặc định.
vi.setConfig({ testTimeout: 20_000 })

// Máy tải nặng thì ca thử thấy chữ trên trang trước khi React chạy xong effect của lần vẽ đó, và thao tác nhanh
// hơn mọi người thật. Chờ React xong việc rồi mới trả về từ findBy và waitFor.
const realImmediate: (run: () => void) => void = (globalThis as Json).setImmediate
const { asyncWrapper } = getConfig()
configure({ asyncWrapper: callback => asyncWrapper(async () => {
  const result = await callback()
  for (let turn = 0; turn < 5; turn += 1) await new Promise<void>(resolve => realImmediate(resolve))
  return result
}) })

// Gọi ở đầu mỗi file. Đồng hồ giả vẫn tự chạy và tua được bằng `skip`. Hết ca thì gỡ cả hẹn giờ và bộ nghe
// của trang cũ, như đóng tab: không thì bài chưa lưu của ca trước còn gửi sang máy chủ giả của ca sau.
export function livePage() {
  const removers: Array<() => void> = []
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers({ shouldAdvanceTime: true })
    for (const target of [window, document]) {
      const add = target.addEventListener.bind(target)
      vi.spyOn(target, 'addEventListener').mockImplementation((...args: Json) => {
        (add as Json)(...args)
        removers.push(() => (target.removeEventListener as Json)(...args))
      })
    }
  })
  afterEach(async () => {
    cleanup()
    await vi.advanceTimersByTimeAsync(0)
    for (const remove of removers.splice(0)) remove()
    vi.clearAllTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })
}
export const skip = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

// App.jsx tạo router khi module được nạp, nên mỗi ca đặt đường dẫn rồi nạp bản mới, giống tải lại trang.
export async function openPage(path: string) {
  window.history.pushState({}, '', path)
  vi.resetModules()
  const { default: App } = await import('./App')
  return render(createElement(App))
}
export const lessonUrl = (lessonId: number, activityId?: number) => `/chuong-trinh/${ids.unit}/${lessonId}${activityId ? `?hoat-dong=${activityId}` : ''}`
export const wait = { timeout: 4000 }
export const h1 = (name: string | RegExp) => screen.findByRole('heading', { level: 1, name }, wait)
export const h2 = (name: string | RegExp) => screen.findByRole('heading', { level: 2, name }, wait)
export const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name })
export const press = (name: string | RegExp) => fireEvent.click(button(name))
export const type = (element: HTMLElement, value: string) => fireEvent.change(element, { target: { value } })
export const until = (check: () => void) => waitFor(check, wait)
export const openActivity = async (activityId: number, title: string | RegExp) => {
  const lesson = activityId >= ids.writing ? ids.lessonTwo : ids.lesson
  await openPage(lessonUrl(lesson, activityId))
  await h2(title)
}
export const pageText = () => document.querySelector('main')?.textContent ?? document.body.textContent ?? ''

// jsdom chưa có hộp thoại <dialog>: đủ để mở, đóng và để trình đọc màn hình thấy nó.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false }
}
window.scrollTo = () => {}
Element.prototype.scrollIntoView = () => {}
