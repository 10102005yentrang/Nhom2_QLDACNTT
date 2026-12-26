import { useEffect, useId, useRef } from 'react'
import { ArrowRight, BookOpen, Check, ClipboardList, CloudOff, Headphones, MessageCircle, PenLine, RotateCcw, Save, Send, Sparkles } from 'lucide-react'
import { ActivityStepMeter, AudioPlayer, Button } from './components'
import { selfTaskProgress } from './learning'
import { appText } from './platform'
import { practiceDraft, practiceReady, practiceTextLimit, reflectionOptions, wordCount } from './self-practice.js'

export function ReflectionChecklist({ statements, choices, lang = 'vi', readOnly = false, onChange, options = reflectionOptions, renderSupport }) {
  const prefix = useId()
  return <div className="reflection-checklist">
    {statements.map((statement, index) => readOnly ? <div className="reflection-item" key={statement}>
      <p lang={lang}>{statement}</p>
      <span className={`reflection-result reflection-result--${choices?.[index] ?? 'empty'}`}>
        {options.find(([value]) => value === choices?.[index])?.[1] ?? 'Chưa tự đánh giá'}
      </span>
      {renderSupport?.(index)}
    </div> : <fieldset className="reflection-item" key={statement}>
      <legend lang={lang}>{statement}</legend>
      <div className="reflection-options">{options.map(([value, label]) => <label key={value}>
        <input className="sr-only" type="radio" name={`${prefix}-${index}`} value={value} checked={choices?.[index] === value} onChange={() => onChange(index, value)} />
        <span>{label}</span>
      </label>)}</div>
      {renderSupport?.(index)}
    </fieldset>)}
  </div>
}

function LanguageSupport({ title, entries }) {
  return <section className="practice-resource">
    <h4>{title}</h4>
    <dl>{entries.map(([english, meaning]) => <div key={english}><dt lang="en">{english}</dt><dd>{meaning}</dd></div>)}</dl>
  </section>
}

function PracticePrompts({ title, items, lang = 'en' }) {
  return <section className="practice-resource">
    <h4>{title}</h4>
    <ol className="practice-prompts" lang={lang}>{items.map((item, index) =>
      <li key={item}><span aria-hidden="true">{index + 1}</span><p>{item}</p></li>)}</ol>
  </section>
}

function PracticeDialogue({ lines }) {
  return <details className="practice-dialogue" open>
    <summary>Hội thoại mẫu</summary>
    <ol>{lines.map((line, index) => <li key={index}>
      <span aria-label={`Vai ${index % 2 ? 'B' : 'A'}`}>{index % 2 ? 'B' : 'A'}</span><p lang="en">{line}</p>
    </li>)}</ol>
    <div className="practice-audio"><AudioPlayer text={lines.join(' ')} label="Nghe hội thoại mẫu" />
      <small>{appText('Giọng đọc của trình duyệt, nếu được hỗ trợ.')}</small>
    </div>
  </details>
}

function PracticeMaterials({ activity, headingRef }) {
  const guide = activity.practice
  const writing = activity.task === 'write'
  const speaking = activity.task === 'speak'
  const Icon = writing ? PenLine : speaking ? MessageCircle : Headphones
  return <div className="practice-materials">
    <header className="practice-intro">
      <span className="tile-icon tile-icon--blue"><Icon size={21} aria-hidden="true" /></span>
      <div>
        <span className="eyebrow">{writing ? 'WRITING · LẬP Ý VÀ VIẾT' : speaking ? 'SPEAKING · LUYỆN MỘT MÌNH' : 'EVERYDAY ENGLISH · TỰ LUYỆN GIAO TIẾP'}</span>
        <h3 lang="en" tabIndex={headingRef ? -1 : undefined} ref={headingRef}>{guide.title}</h3>
        <p lang={writing || speaking ? 'en' : 'vi'}>{writing || speaking ? guide.instructions : 'Tưởng tượng em ở trong tình huống dưới đây. Nói thành tiếng theo cả hai vai, rồi thử đổi một chi tiết.'}</p>
      </div>
    </header>
    <div className="practice-resource-grid">
      <LanguageSupport title={writing ? 'Từ vựng gợi ý' : speaking ? 'Từ vựng hữu ích' : 'Cách nói hữu ích'} entries={guide.vocabulary ?? guide.expressions} />
      {writing ? <PracticePrompts title="Dàn ý gợi ý" items={guide.outline} /> : speaking ? <section className="practice-resource">
        <h4>Mẫu câu gợi ý</h4>
        <ul className="practice-frames" lang="en">{guide.patterns.map(pattern => <li key={pattern}>{pattern}</li>)}</ul>
      </section> : <PracticePrompts title="Câu hỏi tình huống" items={guide.situations} />}
    </div>
    {!writing && <>
      <PracticeDialogue lines={guide.dialogue} />
      <PracticePrompts title={speaking ? 'Chuẩn bị trước khi nói' : 'Cách tự luyện hai vai'} lang="vi" items={speaking ?
        [guide.cue, 'Đọc hội thoại theo cả hai vai. Dừng sau một câu hỏi để tự nghĩ câu trả lời.', 'Nói lại bằng ý của em, không cần đọc nguyên văn mẫu.'] :
        ['Đọc một tình huống. Nói lời mở đầu, dừng một nhịp, rồi tự trả lời trong vai còn lại.', 'Đổi một địa điểm, tên hoặc chi tiết trong tình huống và thử nói lại. Không cần có bạn luyện cùng.']} />
    </>}
  </div>
}

function WritingComparison({ activity, text }) {
  return <div className="practice-writing-review">
    <div className="practice-writing-pair">
      <section className="practice-resource"><h4>Bài viết của em</h4><p className="practice-writing-text" lang="en">{text}</p></section>
      <section className="practice-resource practice-model"><h4>Bài viết mẫu</h4><p className="practice-writing-text" lang="en">{activity.practice.sample}</p></section>
    </div>
    <aside className="practice-writing-tip"><Sparkles size={18} aria-hidden="true" /><div><strong>Gợi ý tự rà soát</strong>
      <p>{activity.practice.guidance} Bài mẫu chỉ là một cách viết, không phải đáp án duy nhất.</p></div></aside>
  </div>
}

export function PracticeSummary({ activity, response }) {
  const model = practiceDraft(activity, response)
  const hasReflection = Object.keys(model.checklist).length > 0
  return <div className="practice-summary-content">
    {activity.task === 'write' && model.text.trim() && <WritingComparison activity={activity} text={model.text} />}
    {hasReflection ? <section className="practice-reflection">
      <h3>Tự đánh giá đã lưu</h3>
      <ReflectionChecklist statements={activity.practice.checklist} choices={model.checklist} readOnly />
    </section> : <p className="practice-note">Lượt luyện trước đã được ghi nhận nhưng chưa có checklist tự đánh giá.</p>}
  </div>
}

export function SelfPractice({ activity, draft, recorded, completed, storageAvailable, onChange, onComplete }) {
  const writing = activity.task === 'write'
  const speaking = activity.task === 'speak'
  const model = practiceDraft(activity, draft)
  const previous = practiceDraft(activity, recorded?.response)
  const hasSavedWork = practiceReady(activity, previous) || (writing && wordCount(previous.text) > 0)
  const phase = completed && hasSavedWork && draft === undefined ? 'done' : model.stage
  const words = writing ? wordCount(model.text) : 0
  const stageHeading = useRef(null)
  const nextFocus = useRef(null)

  useEffect(() => {
    if (nextFocus.current === phase) {
      stageHeading.current?.focus()
      nextFocus.current = null
    }
  }, [phase])

  function reflect(event) {
    event.preventDefault()
    if (writing && !words) return
    nextFocus.current = 'reflect'
    onChange({ ...model, stage: 'reflect' })
  }

  function finish(event) {
    event.preventDefault()
    if (!practiceReady(activity, model)) return
    nextFocus.current = 'done'
    onComplete(model)
  }

  function returnToWork(restart = false) {
    nextFocus.current = 'work'
    onChange(restart ? practiceDraft(activity) : { ...model, stage: 'work', checklist: {} })
  }

  const progress = selfTaskProgress(activity, phase === 'done' ? recorded?.response : model, false)
  const meter = <ActivityStepMeter progress={progress} label="Tiến độ tự đánh giá lượt luyện" completed={phase === 'done'}>
    {progress.done}/{progress.total} mục tự đánh giá {phase === 'done' ? 'đã lưu' : 'đã chọn'}
  </ActivityStepMeter>
  return <div className="self-practice">
    <PracticeMaterials activity={activity} headingRef={phase === 'work' ? stageHeading : undefined} />
    {phase === 'work' && <form className="practice-action-panel" onSubmit={reflect}>
      {completed && <p className="practice-note">Em có thể luyện lại mà không mất tiến độ đã lưu.</p>}
      {meter}
      {writing ? <>
        <label className="practice-editor"><span>Bài viết của em</span>
          <textarea value={model.text} onChange={event => onChange({ ...model, text: event.target.value })}
            maxLength={practiceTextLimit} rows={6} placeholder="Bắt đầu viết bằng tiếng Anh…" lang="en" /></label>
        <div className="practice-draft-meta"><span>{words} từ</span>
          {draft === undefined ? <span>Bản nháp sẽ tự lưu khi em viết.</span> :
            <span role="status">{storageAvailable ? <><Save size={15} aria-hidden="true" /> Đã lưu bản nháp</> : <><CloudOff size={15} aria-hidden="true" /> Không lưu được trên thiết bị</>}</span>}
        </div>
      </> : <p className="practice-note">Luyện thành tiếng theo nhịp của em. Trang không dùng micro hay ghi âm.</p>}
      <div className="practice-actions">
        <span>{writing ? 'Nộp bản viết để mở bài mẫu và tự đánh giá.' : 'Xong lượt luyện, em hãy mở phần tự đánh giá.'}</span>
        <Button type="submit" disabled={writing && !words}>{writing ? <Send size={16} aria-hidden="true" /> : <Check size={17} aria-hidden="true" />}
          {writing ? 'Nộp bài viết' : speaking ? 'Đã luyện nói' : 'Đã luyện giao tiếp'}
        </Button>
      </div>
    </form>}
    {phase === 'reflect' && <form className="practice-reflection" onSubmit={finish}>
      <div className="practice-reflection-heading"><span className="tile-icon tile-icon--green"><ClipboardList size={20} aria-hidden="true" /></span><div>
        <h3 tabIndex={-1} ref={stageHeading}>{writing ? 'Xem lại và tự đánh giá' : 'Tự đánh giá lượt luyện'}</h3>
        <p>{writing ? 'So sánh bài của em với bài mẫu, rồi tự nhận xét.' : 'Nghĩ về lượt vừa luyện rồi chọn một mức cho mỗi mục.'}</p>
      </div></div>
      {writing && <WritingComparison activity={activity} text={model.text} />}
      <ReflectionChecklist statements={activity.practice.checklist} choices={model.checklist}
        onChange={(index, value) => onChange({ ...model, checklist: { ...model.checklist, [index]: value } })} />
      {meter}
      <p className="practice-note">Chọn “Cần luyện thêm” vẫn hoàn thành hoạt động. Đây là nhận xét của em, không phải điểm số.</p>
      <div className="practice-actions">
        {writing && <Button variant="secondary" onClick={() => returnToWork()}>Chỉnh sửa bài viết</Button>}
        <Button type="submit" disabled={!practiceReady(activity, model)}><Check size={17} aria-hidden="true" /> Lưu tự đánh giá</Button>
      </div>
    </form>}
    {phase === 'done' && <div className="practice-finished">
      <div className="practice-reflection-heading"><span className="tile-icon tile-icon--green"><Check size={20} aria-hidden="true" /></span><div>
        <h3 tabIndex={-1} ref={stageHeading}>Đã hoàn thành lượt luyện tập</h3>
        <p>Tiến độ ghi nhận việc em đã luyện tập, không xác nhận em đã thành thạo kỹ năng.</p>
      </div></div>
      {progress.done === progress.total && meter}
      <PracticeSummary activity={activity} response={recorded?.response} />
      <div className="practice-actions"><span>Lượt mới không thay đổi kết quả đã lưu.</span>
        <Button variant="secondary" onClick={() => returnToWork(true)}><RotateCcw size={16} aria-hidden="true" /> {writing ? 'Viết lại' : 'Luyện lại'} <ArrowRight size={15} aria-hidden="true" /></Button>
      </div>
    </div>}
  </div>
}
