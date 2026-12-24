import { useId, useRef, useState } from 'react'
import { ArrowRight, BookOpen, Check, Minus, X } from 'lucide-react'
import { Alert, AudioPlayer } from './components'
import { assignTarget, isAnswered, isAssociation, isCorrect, questionLabels, questionOutcome, questionType } from './exercise-engine'

export function AnswerOption({ letter, text, lang, selected, result, onClick }) {
  const className = `answer-option${selected ? ' is-selected' : ''}${result ? ` answer-option--${result}` : ''}`
  const contents = <><span className="answer-letter" aria-hidden="true">{letter}</span><span lang={lang}>{text}</span>
    {result === 'correct' ? <><Check size={19} aria-hidden="true" /><span className="sr-only">Đáp án đúng</span></>
      : result === 'incorrect' ? <><X size={19} aria-hidden="true" /><span className="sr-only">Đáp án đã chọn, không đúng</span></>
        : selected && onClick ? <Check size={17} aria-hidden="true" /> : null}</>
  return onClick ? <button className={className} type="button" onClick={onClick} aria-pressed={selected}>{contents}</button> : <div className={className}>{contents}</div>
}

function BlankInput({ answer, onSelect }) {
  return <label className="exercise-blank">
    <span>Câu trả lời của em</span>
    <input lang="en" type="text" value={answer ?? ''} onChange={event => onSelect(event.target.value)}
      placeholder="Nhập câu trả lời" autoComplete="off" autoCapitalize="none" spellCheck={false} />
  </label>
}

function AssociationInput({ question, answer, onSelect }) {
  const [active, setActive] = useState(null)
  const helpId = useId()
  const sourceButtons = useRef(new Map())
  const matching = questionType(question) === 'matching'
  const selected = question.items.find(item => item.id === active)
  const targetFor = id => question.targets.find(target => target.id === answer?.[id])
  const itemAt = id => matching ? question.items.find(item => answer?.[item.id] === id) : null
  const choose = (item, value, fromButton = false) => {
    onSelect(assignTarget(question, answer, item, value))
    if (fromButton) sourceButtons.current.get(item)?.focus()
    setActive(null)
  }
  return <div className="association-input">
    <p id={helpId} className="exercise-hint">{matching ? 'Chọn một từ, rồi chọn nghĩa để nối cặp. Mỗi nghĩa chỉ dùng một lần.' : 'Chọn một từ, rồi chọn nhóm. Mỗi nhóm có thể chứa nhiều từ.'}</p>
    <div className="association-columns" aria-describedby={helpId}>
      <div className="association-column" role="group" aria-label="Từ cần xếp">
        <p className="eyebrow">CHỌN TỪ</p>
        {question.items.map(item => {
          const target = targetFor(item.id)
          return <button type="button" className="association-choice" key={item.id} ref={element => {
            if (element) sourceButtons.current.set(item.id, element)
            else sourceButtons.current.delete(item.id)
          }} aria-pressed={active === item.id} onClick={() => setActive(current => current === item.id ? null : item.id)}>
            <span lang={item.lang ?? 'en'}>{item.label}</span>
            <small lang={target?.lang ?? (target ? 'en' : 'vi')}>{target?.label ?? 'Chưa chọn'}</small>
          </button>
        })}
      </div>
      <div className="association-column" role="group" aria-label={matching ? 'Nghĩa để nối' : 'Nhóm từ'}>
        <p className="eyebrow">{matching ? 'NỐI VỚI' : 'XẾP VÀO'}</p>
        {question.targets.map(target => {
          const paired = itemAt(target.id)
          return <button type="button" className="association-choice" key={target.id} disabled={!selected} onClick={() => choose(active, target.id, true)}>
            <span lang={target.lang ?? 'en'}>{target.label}</span>
            {paired ? <small lang={paired.lang ?? 'en'}>{paired.label}</small> : <ArrowRight size={16} aria-hidden="true" />}
          </button>
        })}
      </div>
    </div>
    <p role="status" className="exercise-hint">{selected ? <>Đang chọn: <strong lang={selected.lang ?? 'en'}>{selected.label}</strong></> :
      `${question.items.filter(item => targetFor(item.id)).length}/${question.items.length} mục đã chọn`}</p>
    <details className="association-alternative">
      <summary>Chọn hoặc sửa bằng danh sách</summary>
      {question.items.map(item => <label key={item.id}>
        <span lang={item.lang ?? 'en'}>{item.label}</span>
        <select className="select" value={answer?.[item.id] ?? ''} onChange={event => choose(item.id, event.target.value)}>
          <option value="">{matching ? 'Chọn nghĩa' : 'Chọn nhóm'}</option>
          {question.targets.map(target => <option key={target.id} value={target.id} lang={target.lang ?? 'en'}>{target.label}</option>)}
        </select>
      </label>)}
    </details>
  </div>
}

function WrittenReview({ question, answer }) {
  if (!isAssociation(question)) return <dl className="exercise-written-review">
    <div><dt>Em đã nhập</dt><dd lang={answer?.trim() ? 'en' : 'vi'}>{answer?.trim() || 'Chưa trả lời'}</dd></div>
    {question.correct?.length > 0 && <div><dt>Đáp án đúng</dt><dd lang="en">{question.correct.join(' / ')}</dd></div>}
  </dl>
  return <ul className="exercise-pair-review">
    {question.items.map(item => {
      const chosen = question.targets.find(target => target.id === answer?.[item.id])
      const correct = question.targets.find(target => target.id === question.correct?.[item.id])
      return <li key={item.id}><strong lang={item.lang ?? 'en'}>{item.label}</strong>
        <dl className="exercise-written-review">
          <div><dt>Em đã chọn</dt><dd lang={chosen?.lang ?? (chosen ? 'en' : 'vi')}>{chosen?.label ?? 'Chưa trả lời'}</dd></div>
          {correct && <div><dt>Đáp án đúng</dt><dd lang={correct.lang ?? 'en'}>{correct.label}</dd></div>}
        </dl>
      </li>
    })}
  </ul>
}

function AnswerComparison({ question, answer, options, lang }) {
  if (!options) return <WrittenReview question={question} answer={answer} />
  const chosen = options.find(([value]) => value === answer)?.[1]
  const correct = options.find(([value]) => value === question.correct)?.[1]
  return <dl className="exercise-written-review">
    <div><dt>Câu trả lời của em</dt><dd lang={chosen ? lang : 'vi'}>{chosen ?? 'Chưa trả lời'}</dd></div>
    {correct && <div><dt>Đáp án đúng</dt><dd lang={lang}>{correct}</dd></div>}
  </dl>
}

const reviewLabels = {
  correct: ['Đúng', Check],
  incorrect: ['Chưa đúng', BookOpen],
  unanswered: ['Chưa trả lời đủ', Minus],
  ungraded: ['Không tính điểm', Minus],
}

export function ExerciseQuestionCard({ question, index, answer, checked = false, review = false, onSelect, heading: Heading = 'h2', headingRef, showType = false, showTranscript = true }) {
  const type = questionType(question)
  const choice = type === 'choice' || type === 'boolean'
  const options = type === 'boolean' ? [[true, 'Đúng'], [false, 'Sai']] : question.options?.map((text, i) => [i, text])
  const answered = checked && !review && isAnswered(question, answer)
  const correct = checked && !review && isCorrect(question, answer)
  const outcome = review ? questionOutcome(question, answer) : undefined
  const [reviewLabel, ReviewIcon] = reviewLabels[outcome] ?? []
  const optionLang = type === 'boolean' ? 'vi' : 'en'
  return <section className="surface question-card">
    <div className="question-meta"><span className="eyebrow">CÂU {index + 1}</span>{showType && <span>{questionLabels[type]}</span>}
      {review && <span className={`answer-review-status answer-review-status--${outcome}`}><ReviewIcon size={14} aria-hidden="true" /> {reviewLabel}</span>}
    </div>
    <Heading className="question-prompt" ref={headingRef} tabIndex={headingRef ? -1 : undefined} lang={question.promptLang ?? 'en'}>{question.prompt}</Heading>
    {(question.audio || question.audioSrc) && <>
      <AudioPlayer text={question.audio} src={question.audioSrc} label={question.audioSrc ? 'Nghe từ mẫu' : undefined} />
      {(showTranscript || checked || review) && question.audio && <details className="audio-transcript"><summary>Xem lời nghe</summary><p lang="en">{question.audio}</p></details>}
    </>}
    {review ? <AnswerComparison question={question} answer={answer} options={options} lang={optionLang} />
      : choice ? <div className="answer-list">
      {options.map(([value, text], i) => <AnswerOption key={i} letter={String.fromCharCode(65 + i)} text={text} lang={optionLang} selected={answer === value}
        result={checked ? question.correct === value ? 'correct' : answer === value ? 'incorrect' : undefined : undefined}
        onClick={checked ? undefined : () => onSelect(value)} />)}
    </div> : checked ? <WrittenReview question={question} answer={answer} />
      : type === 'blank' ? <BlankInput answer={answer} onSelect={onSelect} />
        : isAssociation(question) && <AssociationInput question={question} answer={answer} onSelect={onSelect} />}
    {review && question.explanation && <div className="answer-review-explanation"><strong>Giải thích</strong><p lang={question.explanationLang ?? 'en'}>{question.explanation}</p></div>}
    {checked && !review && <Alert type={correct ? 'success' : 'error'}><strong>{correct ? 'Chính xác!' : answered ? 'Chưa chính xác' : 'Chưa trả lời đầy đủ'}</strong>
      {question.explanation && <p lang={question.explanationLang ?? 'en'}>{question.explanation}</p>}</Alert>}
  </section>
}
