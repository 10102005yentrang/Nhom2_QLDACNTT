import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CloudOff, Save, Send } from 'lucide-react'
import { Button, ConfirmationModal, ProgressBar } from './components'
import { ComprehensionMaterial } from './comprehension'
import { draftFor, exerciseProgress, isAnswered } from './exercise-engine'
import { ExerciseQuestionCard } from './exercise-question'
import { percentage } from './learning'

export function ExerciseSession({ exercise, draft, completed, storageAvailable, onChange, onExit, onSubmit }) {
  const { questions, instructions, explanation, material } = exercise
  const { index, answers } = draftFor(questions, draft)
  const { requiredAnswered, requiredTotal } = exerciseProgress(questions, answers)
  const [confirm, setConfirm] = useState(false)
  const heading = useRef(null)
  const submitButton = useRef(null)
  const focusQuestion = useRef(false)
  const percent = percentage(requiredAnswered, requiredTotal)

  useEffect(() => {
    if (focusQuestion.current) {
      heading.current?.focus()
      focusQuestion.current = false
    }
  }, [index])

  if (!questions.length) return <p className="activity-instruction">Bài tập này chưa có câu hỏi.</p>

  function go(next) {
    if (next === index) return
    focusQuestion.current = true
    onChange(current => ({ ...current, index: next }))
  }

  function submit() {
    if (requiredAnswered < requiredTotal) setConfirm(true)
    else onSubmit(answers)
  }

  return <div className="exercise-session">
    <div className="exercise-instructions">
      <p lang="en">{instructions}</p>
      {explanation && <p lang="vi">{explanation}</p>}
    </div>
    <div className={`exercise-workspace${material ? ' exercise-workspace--material' : ''}`}>
      {material && <ComprehensionMaterial material={material} />}
      <div className="exercise-question-area">
        <div className="exercise-tracker">
          <div className="exercise-tracker-top">
            <div><span className="eyebrow">TIẾN ĐỘ TRẢ LỜI</span><p><strong>{requiredAnswered}/{requiredTotal}</strong> câu bắt buộc đã trả lời</p></div>
            {draft && <span className={`exercise-saved${storageAvailable ? '' : ' exercise-saved--unavailable'}`} role="status">
              {storageAvailable ? <><Save size={15} aria-hidden="true" /> Đã lưu bản nháp</> : <><CloudOff size={15} aria-hidden="true" /> Không thể lưu trên thiết bị</>}
            </span>}
          </div>
          <ProgressBar value={percent} label="Tỷ lệ câu bắt buộc đã trả lời" />
          <p className="exercise-completion"><strong>Hoạt động:</strong> {completed ? 'Đã hoàn thành · Tiến độ lượt làm này không làm mất kết quả đã lưu.'
            : requiredAnswered === requiredTotal ? 'Đã trả lời đủ câu bắt buộc. Nộp bài để ghi nhận hoàn thành.'
            : 'Chưa hoàn thành · Trả lời đủ các câu bắt buộc và nộp bài.'}</p>
          {material && <a className="comprehension-jump" href="#comprehension-material">{material.kind === 'listening' ? 'Về trình phát âm thanh' : 'Xem lại đoạn đọc'}</a>}
          <nav aria-label="Chuyển đến câu hỏi" className="exercise-question-nav">
            {questions.map((question, i) => {
              const answered = isAnswered(question, answers[i])
              return <button key={i} type="button" className={`exercise-question-link${answered ? ' is-answered' : ''}`} aria-current={index === i ? 'step' : undefined}
                aria-label={`Câu ${i + 1}, ${answered ? 'đã trả lời' : 'chưa trả lời đầy đủ'}`} onClick={() => go(i)}>
                {i + 1}{answered && <Check size={12} aria-hidden="true" />}
              </button>
            })}
          </nav>
        </div>
        <ExerciseQuestionCard key={index} question={questions[index]} index={index} answer={answers[index]} heading="h3" headingRef={heading} showType showTranscript={false}
          onSelect={value => onChange(current => ({ ...current, answers: current.answers.map((answer, i) => i === index ? value : answer) }))} />
        <nav className="exercise-stepper" aria-label="Câu trước và câu tiếp theo">
          <Button variant="secondary" disabled={index === 0} onClick={() => go(index - 1)}><ArrowLeft size={16} aria-hidden="true" /> Câu trước</Button>
          <Button variant="secondary" disabled={index === questions.length - 1} onClick={() => go(index + 1)}>Câu tiếp theo <ArrowRight size={16} aria-hidden="true" /></Button>
        </nav>
        <div className="exercise-footer">
          <Button variant="secondary" onClick={onExit}><Save size={16} aria-hidden="true" /> Lưu và thoát</Button>
          <Button ref={submitButton} onClick={submit}><Send size={16} aria-hidden="true" /> Nộp bài</Button>
        </div>
      </div>
    </div>
    {confirm && <ConfirmationModal title="Bạn vẫn còn câu hỏi chưa trả lời."
      description={`Còn ${requiredTotal - requiredAnswered} câu bắt buộc chưa trả lời đầy đủ. Nếu nộp bây giờ, lượt này chưa được tính hoàn thành.`}
      cancelLabel="Tiếp tục làm bài" confirmLabel="Vẫn nộp bài" confirmVariant="primary"
      onCancel={() => { setConfirm(false); submitButton.current?.focus() }} onConfirm={() => onSubmit(answers)} />}
  </div>
}
