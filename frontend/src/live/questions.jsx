import { useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { AnswerOption } from '../exercise-question'
import { sameValue } from './answer-value'
import { LiveImage } from './media'

const boardTypes = ['MATCHING', 'CLASSIFICATION', 'LABEL_PICTURE']

// Các câu của một bài tự chấm. Nối, phân loại và ghi nhãn hình là nhiều câu chung một bộ lựa chọn nên vẽ gộp;
// còn lại vẽ theo input.type, nên activity_type lạ vẫn làm được.
export function QuestionList({ activity, answers, onChange, disabled }) {
  const { questions, activity_type: type, media } = activity
  const shared = questions.length > 1 && questions.every(question => question.input.type === 'SINGLE_CHOICE'
    && sameValue(question.input.choices, questions[0].input.choices))
  if (shared && boardTypes.includes(type)) {
    return <AssignmentBoard questions={questions} answers={answers} onChange={onChange} disabled={disabled} matching={type !== 'CLASSIFICATION'} media={media} />
  }
  const typed = questions.some(({ input }) => input.type === 'TEXT' || input.type === 'MULTI_FIELD')
  return <>
    {typed && <p className="exercise-hint">Em không cần gõ dấu chấm ở cuối. Máy bỏ qua chữ hoa, dấu chấm và a/an/the gõ thừa (trừ câu luyện mạo từ, some/any, so sánh hơn hoặc sở hữu). Gõ thiếu a/an/the hoặc sai chính tả thì chưa đúng.</p>}
    <ol className="live-questions">{questions.map((question, index) =>
    <li key={question.question_id} id={`cau-${question.question_id}`} tabIndex={-1}>
      <Question question={question} number={index + 1} value={answers[question.question_id] ?? null} disabled={disabled}
        compact={shared && questions[0].input.choices.length <= 3 && questions[0].input.choices.every(choice => choice.label.length <= 16)} media={media} onChange={value => onChange(question.question_id, value)} />
    </li>)}</ol>
  </>
}

const needsAll = 'Cần đúng đủ mọi ý mới được điểm.'

function Question({ question, number, value, disabled, compact, media, onChange }) {
  const promptId = useId()
  const { input } = question
  const blanks = input.type === 'TEXT' || input.type === 'MULTI_FIELD'
    ? <BlankQuestion question={question} number={number} value={value} disabled={disabled} promptId={promptId} onChange={onChange} /> : null
  return <fieldset className="surface question-card live-question" disabled={disabled} aria-labelledby={`${promptId}-n ${promptId}`}>
    <span className="eyebrow" id={`${promptId}-n`}>CÂU {number}</span>
    <LiveImage media={media.find(item => item.media_id === question.media_id)} />
    {input.type === 'MULTI_FIELD' && <p className="exercise-hint">{needsAll}</p>}
    {blanks ?? <>
      <p className="question-prompt" id={promptId} lang="en">{question.prompt}</p>
      {input.type === 'MULTI_CHOICE' && <p className="exercise-hint">Chọn mọi đáp án đúng. {needsAll}</p>}
      <ChoiceList input={input} value={value} compact={compact} disabled={disabled} onChange={onChange} />
    </>}
  </fieldset>
}

function ChoiceList({ input, value, compact, disabled, onChange }) {
  const multiple = input.type === 'MULTI_CHOICE'
  const selected = multiple ? value ?? [] : [value]
  const toggle = id => {
    if (!multiple) return onChange(id)
    // Giữ thứ tự của đề, để câu trả lời không đổi khi chọn theo thứ tự khác.
    onChange(current => input.choices.map(choice => choice.id).filter(item => (current ?? []).includes(item) !== (item === id)))
  }
  return <div className={`answer-list${compact ? ' live-choices--compact' : ''}`}>{input.choices.map((choice, index) =>
    <AnswerOption key={choice.id} letter={String.fromCharCode(65 + index)} text={choice.label} lang="en" selected={selected.includes(choice.id)}
      onClick={disabled ? undefined : () => toggle(choice.id)} />)}</div>
}

// Ô nhập nằm ngay chỗ trống của câu khi số chỗ trống khớp số ô, không thì nằm dưới câu.
function BlankQuestion({ question, number, value, disabled, promptId, onChange }) {
  const { input } = question
  const pieces = question.prompt.split(/_{3,}/)
  const single = input.type === 'TEXT'
  const fields = single ? [{ id: null, label: '' }] : input.fields
  const inline = pieces.length - 1 === fields.length
  const textOf = field => (single ? value : value?.[field.id]) ?? ''
  const change = (field, text) => onChange(single ? text : current => ({ ...current, [field.id]: text }))
  // Câu trả lời dài hơn ô thì ô rộng theo chữ, tối đa bằng dòng.
  const widthOf = text => text.length > 12 ? { width: `min(100%, ${Math.ceil(text.length * .62) + 2}em)` } : undefined
  // Ô đứng một mình trên dòng (viết cả câu) thì rộng gần hết dòng.
  const alone = index => {
    const before = pieces[index].split('\n').pop().trim()
    return question.prompt.includes('\n') && before.length <= 2 && pieces[index + 1].split('\n')[0].trim().length <= 1
  }
  const styleOf = (field, index) => !inline ? undefined : alone(index) ? { width: 'calc(100% - 3.2em)' } : widthOf(textOf(field))
  const box = (field, index) => {
    // Chỗ viết cả câu thì xuống dòng khi chữ dài, để em đọc lại được hết câu.
    const long = single && (!inline || alone(index))
    const Box = long ? 'textarea' : 'input'
    return <Box {...(long ? { rows: Math.max(1, Math.ceil(textOf(field).length / 34)) } : { type: 'text' })} lang="en" value={textOf(field)} disabled={disabled} maxLength={input.max_length}
      onChange={event => change(field, event.target.value.replace(/\n/g, ' '))} aria-label={['Câu', number, field.label && `ô ${field.label}`].filter(Boolean).join(' ')}
      aria-describedby={promptId} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} style={styleOf(field, index)} />
  }

  if (inline) return <p className="question-prompt live-blank-line" id={promptId} lang="en">
    {pieces.map((piece, index) => {
      // Dấu câu ngay sau ô đi cùng ô, không rơi một mình xuống dòng dưới.
      const [mark] = index > 0 ? /^[.,?!]*/.exec(piece) : ['']
      const [nextMark] = index < fields.length ? /^[.,?!]*/.exec(pieces[index + 1]) : ['']
      return <span key={index}>{piece.slice(mark.length)}{index < fields.length && (nextMark
        ? <span className="live-blank-mark">{box(fields[index], index)}{nextMark}</span> : box(fields[index], index))}</span>
    })}
  </p>
  return <>
    <p className="question-prompt" id={promptId} lang="en">{question.prompt}</p>
    <div className="live-fields">{fields.map((field, index) => <div key={field.id ?? index}>
      {field.label && <span lang="en" aria-hidden="true">{field.label}</span>}{box(field, index)}
    </div>)}</div>
  </>
}

// Nối và phân loại: chạm một mục thì các lựa chọn mở ngay bên dưới; chọn xong tự sang mục còn trống.
function AssignmentBoard({ questions, answers, onChange, disabled, matching, media }) {
  const [active, setActive] = useState(null)
  const buttons = useRef(new Map())
  const prefix = useId()
  const { choices } = questions[0].input
  const labelOf = id => choices.find(choice => choice.id === id)?.label
  const usedBy = id => questions.find(question => answers[question.question_id] === id)

  function choose(question, id) {
    onChange(question.question_id, id)
    const index = questions.indexOf(question)
    const next = [...questions.slice(index + 1), ...questions.slice(0, index)].find(item => !answers[item.question_id])
    setActive(next?.question_id ?? null)
    buttons.current.get((next ?? question).question_id)?.focus()
  }

  return <div className="live-board">
    <p className="exercise-hint">{matching ? 'Chạm vào một mục, rồi chọn phần nối với mục đó.' : 'Chạm vào một mục, rồi chọn nhóm của mục đó.'}</p>
    <ol>{questions.map((question, index) => {
      const id = question.question_id
      const open = active === id && !disabled
      const answer = answers[id]
      return <li key={id} id={`cau-${id}`} tabIndex={-1}>
        <LiveImage media={media.find(item => item.media_id === question.media_id)} />
        <button type="button" className="live-board-item" disabled={disabled} aria-expanded={open} aria-controls={open ? `${prefix}-${id}` : undefined}
          ref={element => { if (element) buttons.current.set(id, element); else buttons.current.delete(id) }}
          onClick={() => setActive(open ? null : id)}>
          <span className="answer-letter" aria-hidden="true">{index + 1}</span>
          <strong lang="en">{question.prompt}</strong>
          {answer ? <span className="live-board-answer" lang="en">{labelOf(answer)}</span> : <span className="live-board-empty">Chưa chọn</span>}
          <ChevronDown size={16} aria-hidden="true" />
        </button>
        {open && <div className="live-board-choices" id={`${prefix}-${id}`} role="group" aria-label={matching ? 'Chọn phần nối' : 'Chọn nhóm'}>
          {choices.map(choice => <button type="button" key={choice.id} aria-pressed={answer === choice.id} onClick={() => choose(question, choice.id)}>
            <span lang="en">{choice.label}</span>
            {answer === choice.id ? <Check size={16} aria-hidden="true" /> : matching && usedBy(choice.id) && <small>đã dùng</small>}
          </button>)}
        </div>}
      </li>
    })}</ol>
  </div>
}
