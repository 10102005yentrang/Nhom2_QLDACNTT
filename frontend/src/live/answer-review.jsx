import { Check, ClipboardList, Minus, X } from 'lucide-react'
import { describeValue, isAnswered, isLooseMatch } from './answer-value'

const outcomes = {
  correct: ['Đúng', Check],
  incorrect: ['Chưa đúng', X],
  unanswered: ['Chưa trả lời đủ', Minus],
}

// Câu trả lời nhiều ý: mỗi ý một dòng.
const Lines = ({ lines }) => lines.map((line, index) => <span className="live-answer-line" key={index}>{line}</span>)

// Đúng/sai từng câu của một lượt đã nộp. `questions` rỗng khi hoạt động không còn mở được.
export function AnswerReview({ results, questions }) {
  const questionById = new Map(questions.map(question => [question.question_id, question]))
  const typed = questions.some(({ input }) => input.type === 'TEXT' || input.type === 'MULTI_FIELD')
  return <section className="result-answer-review" aria-labelledby="result-review-title">
    <div className="review-heading"><ClipboardList size={22} aria-hidden="true" /><h2 id="result-review-title">Xem lại câu trả lời</h2></div>
    {typed && <p className="exercise-hint">Máy chấm không phân biệt chữ hoa, chữ thường. Khi viết, em nhớ viết hoa tên riêng và đầu câu nhé.</p>}
    <ol className="review-list">{results.map((result, index) => {
      const question = questionById.get(result.question_id)
      const answered = question ? isAnswered(question, result.value) : result.value !== null
      const outcome = result.is_correct ? 'correct' : answered ? 'incorrect' : 'unanswered'
      const [label, Icon] = outcomes[outcome]
      const given = describeValue(question, result.value)
      return <li className="surface question-card" key={result.question_id}>
        <div className="question-meta"><span className="eyebrow">CÂU {index + 1}</span>
          <span className={`answer-review-status answer-review-status--${outcome}`}><Icon size={14} aria-hidden="true" /> {label}</span></div>
        {question && <p className="question-prompt" lang="en">{question.prompt}</p>}
        <dl className="exercise-written-review">
          <div><dt>Em trả lời</dt><dd lang={given.length ? 'en' : 'vi'}>{given.length ? <Lines lines={given} /> : 'Chưa trả lời'}</dd></div>
          <div><dt>Đáp án đúng</dt><dd lang="en"><Lines lines={describeValue(question, result.correct_value)} /></dd></div>
        </dl>
        {result.is_correct && isLooseMatch(question, result) && <p className="exercise-hint">Câu này được tính đúng. Em xem cách viết trong đáp án nhé.</p>}
      </li>
    })}</ol>
  </section>
}
