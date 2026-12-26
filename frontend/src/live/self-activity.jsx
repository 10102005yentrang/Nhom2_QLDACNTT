import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ClipboardList, Info, Send } from 'lucide-react'
import { Alert, Button, ProgressBar } from '../components'
import { api } from '../api'
import { appText } from '../platform'
import { useDemoSession } from '../session'
import { findDraft, holdDraft } from './draft-registry'
import { SaveStatus } from './save-status'
import { createSelfDraft } from './self-draft'
import { useStore } from './store'

const TEXT_LIMIT = 5000
const countWords = text => text.split(/\s+/).filter(Boolean).length

// Số từ đề bài yêu cầu: "30-40 words", hoặc "about 50 words" (thiếu quá một phần năm mới nhắc là còn ít).
// Chỉ để nhắc, không chặn nộp bài.
function wordGoal({ instruction, content }) {
  const text = [instruction, ...content.self_items.map(item => item.prompt)].join(' ')
  const range = /(\d+)\s*[-–]\s*(\d+)\s+words/i.exec(text)
  if (range) return { min: Number(range[1]), label: `${range[1]}–${range[2]}` }
  const about = /about\s+(\d+)\s+words/i.exec(text)
  return about && { min: about[1] * .8, label: `khoảng ${about[1]}` }
}

const wording = {
  FREE_TEXT: { label: 'Bài viết của em', placeholder: 'Viết bằng tiếng Anh…', submit: 'Nộp bài viết' },
  PROJECT: { label: 'Ghi chú dự án (không bắt buộc)', placeholder: 'Ghi lại ý tưởng, việc đã làm…', submit: 'Em đã làm' },
  other: { label: 'Ghi chú của em (không bắt buộc)', placeholder: 'Ghi lại từ hoặc câu em muốn nhớ…', submit: 'Em đã làm' },
}

// Bài nói, viết, dự án: làm và lưu nháp, xác nhận, rồi tự đánh dấu các mục đã làm.
export function SelfActivity({ activity, onOutcome, nextLink, milestone }) {
  const { session } = useDemoSession()
  const [draft] = useState(() => findDraft(session.id, activity.activity_id) ?? createSelfDraft(session.id, activity))
  const { text, checklist, saved } = useStore(draft.store)
  const [confirming, setConfirming] = useState(false)
  const [failure, setFailure] = useState('')
  const [focusChecklist, setFocusChecklist] = useState(false)
  const editor = useRef(null)
  const { self_items: items, requires_text: requiresText } = activity.content
  const words = wording[activity.activity_type] ?? (requiresText ? wording.FREE_TEXT : wording.other)
  const confirmed = saved?.confirmed ?? false
  const editorId = `bai-viet-${activity.activity_id}`
  const wordCount = countWords(text)
  const goal = requiresText && wordGoal(activity)

  useEffect(() => holdDraft(session.id, activity.activity_id, draft), [session.id, activity.activity_id, draft])
  // Không gỡ khi rời bài: lần lưu cuối còn cập nhật danh sách hoạt động bên cạnh.
  useEffect(() => draft.setSavedHandler(onOutcome), [draft, onOutcome])

  async function confirm() {
    if (requiresText && !text.trim()) {
      setFailure('Em cần viết bài trước khi nộp.')
      editor.current?.focus()
      return
    }
    setConfirming(true)
    setFailure('')
    try {
      await draft.confirm()
      setFocusChecklist(true)
    } catch (error) {
      setFailure(error.fields.text_answer ?? error.message)
    }
    setConfirming(false)
  }

  return <div className="live-self">
    {items.length > 0 && <section aria-label="Việc cần làm">
      <h3>Em hãy làm</h3>
      <ol className={`live-self-items${items.every(item => /^(\d+\.|\(\d+\))\s/.test(item.prompt)) ? ' live-list--numbered' : ''}`} lang="en">{items.map(item => <li key={item.code}>{item.prompt}</li>)}</ol>
      {requiresText && items.length > 1 && <p className="exercise-hint">Viết câu trả lời lần lượt cho từng mục vào ô bên dưới.</p>}
    </section>}
    {!requiresText && !confirmed && <p className="exercise-hint">{appText('Em làm bài này ngoài trang web. Trang không ghi âm và không cần gửi hình. Làm xong thì bấm')} “{words.submit}”.</p>}
    <div className="practice-editor">
      <label htmlFor={editorId}>{requiresText ? wording.FREE_TEXT.label : words.label}</label>
      <textarea id={editorId} ref={editor} value={text} rows={requiresText ? 8 : 4} maxLength={TEXT_LIMIT} lang="en" spellCheck={false}
        placeholder={words.placeholder} readOnly={confirming} aria-invalid={failure && !text.trim() ? true : undefined}
        onChange={event => { draft.write(event.target.value); setFailure('') }} />
      <div className="live-editor-meta"><span>{requiresText ? `Em đã viết ${wordCount} từ` : `${wordCount} từ`}{goal && <span className={wordCount < goal.min ? 'live-missing' : undefined}> · Đề bài cần {goal.label} từ</span>}{text.length > TEXT_LIMIT - 500 && ` · còn ${TEXT_LIMIT - text.length} ký tự`}</span>
        <SaveStatus saver={draft.saver} idleText={saved ? 'Bài đã lưu' : 'Bài sẽ tự lưu khi em viết'} /></div>
    </div>
    {failure && <Alert type="error">{failure}</Alert>}
    {confirmed
      ? <SelfChecklist items={saved.post_submit?.checklist ?? []} samples={saved.post_submit?.sample ?? []} prompts={items} ticked={checklist} done={saved.status === 'DONE'} written={requiresText}
        focus={focusChecklist} onToggle={draft.toggle} nextLink={nextLink} milestone={milestone} />
      : <div className="live-actions"><Button disabled={confirming} onClick={confirm}>
        {requiresText ? <Send size={16} aria-hidden="true" /> : <Check size={17} aria-hidden="true" />}
        {confirming ? 'Đang lưu…' : requiresText ? wording.FREE_TEXT.submit : words.submit}</Button></div>}
  </div>
}

function SelfChecklist({ items, samples, prompts, ticked, done, written, focus, onToggle, nextLink, milestone }) {
  const heading = useRef(null)
  const missing = items.length - ticked.length
  useEffect(() => { if (focus) heading.current?.focus() }, [focus])
  return <section className="live-checklist" aria-labelledby="checklist-title">
    <h3 id="checklist-title" ref={heading} tabIndex={-1}><ClipboardList size={20} aria-hidden="true" /> {items.length ? 'Đánh dấu việc em đã làm' : 'Em đã xác nhận bài này'}</h3>
    {written && <p className="live-ungraded"><Info size={18} aria-hidden="true" /> Máy không chấm bài này. {samples.length > 0 ? 'Em so với bài mẫu bên dưới' : 'Em xem lại bài đọc'} hoặc nhờ thầy cô, bố mẹ xem giúp.</p>}
    {samples.length > 0 && <SampleAnswers samples={samples} prompts={prompts} />}
    {items.length > 0 && <>
      <p className="exercise-hint">{written ? 'Đọc lại bài của em. ' : ''}Mục nào đã làm thì đánh dấu. Đây là em tự nhận xét, không tính điểm.</p>
      <div className="project-checklist">{items.map(item => <label key={item.id}>
        <input type="checkbox" checked={ticked.includes(item.id)} onChange={() => onToggle(item.id)} /> {item.label}</label>)}</div>
      <ProgressBar value={Math.round(ticked.length / items.length * 100)} label="Số mục đã đánh dấu" color={done ? 'green' : 'blue'} />
    </>}
    {done ? <Alert>{written ? 'Đã lưu bài viết và tính vào tiến độ.' : 'Em đã hoàn thành bài này.'}{missing > 0 && ' Bỏ đánh dấu không làm mất kết quả.'}</Alert>
      : <p className="live-missing" role="status">{missing > 0 ? `Còn ${missing} mục chưa đánh dấu. Đánh dấu đủ thì bài mới hoàn thành.` : 'Đang lưu…'}</p>}
    {milestone}
    {done && <div className="live-actions"><Button to={nextLink.to}>{nextLink.label} <ArrowRight size={17} aria-hidden="true" /></Button></div>}
  </section>
}

function SampleAnswers({ samples, prompts }) {
  const promptOf = new Map(prompts.map(item => [item.code, item.prompt]))
  return <section className="live-samples" aria-labelledby="samples-title">
    <h4 id="samples-title">Bài mẫu để em so sánh</h4>
    <p className="exercise-hint">Đây là một cách trả lời. Bài của em có thể khác mà vẫn đúng.</p>
    <dl lang="en">{samples.map(({ code, text }) => <div key={code}>
      {promptOf.has(code) && <dt>{promptOf.get(code)}</dt>}<dd>{text}</dd></div>)}</dl>
  </section>
}

// Bài chỉ đọc hoặc nghe: xác nhận là xong.
export function ReadActivity({ activity, onOutcome, nextLink, milestone }) {
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const done = activity.status === 'DONE'
  // Nút vừa bấm biến mất: đưa tiêu điểm sang nút thay nó, để dùng bàn phím không phải đi lại từ đầu.
  const next = useRef(null)
  const [confirmed, setConfirmed] = useState(false)
  // Có lời báo xong Unit thì lời báo đó nhận tiêu điểm.
  useEffect(() => { if (confirmed && done && !milestone) next.current?.focus() }, [confirmed, done])
  async function confirm() {
    setBusy(true)
    setFailure('')
    try {
      onOutcome(await api.post(`/api/activities/${activity.activity_id}/confirm`))
      setConfirmed(true)
    } catch (error) { setFailure(error.message) }
    setBusy(false)
  }
  return <>
    {failure && <Alert type="error">Chưa lưu được. {failure}</Alert>}
    {milestone}
    <div className="activity-confirm">
      <span role="status">{done ? 'Em đã học xong bài này.' : 'Đọc hoặc nghe xong thì bấm “Em đã học xong” để lưu tiến độ.'}</span>
      {done ? <Button ref={next} to={nextLink.to}>{nextLink.label} <ArrowRight size={17} aria-hidden="true" /></Button>
        : <Button disabled={busy} onClick={confirm}><Check size={17} aria-hidden="true" /> {busy ? 'Đang lưu…' : 'Em đã học xong'}</Button>}
    </div>
  </>
}
