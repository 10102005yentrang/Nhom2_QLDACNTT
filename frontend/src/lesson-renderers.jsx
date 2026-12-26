import { BookOpen, Check, Lightbulb, PenLine } from 'lucide-react'
import { ActivityStepMeter, AudioPlayer, Button, StatusBadge } from './components'
import { selfTaskProgress, taskReady } from './learning'
import { appText } from './platform'
import { GrammarStudy, PronunciationStudy, VocabularyStudy } from './skill-experiences'
import { ReflectionChecklist } from './self-practice.jsx'

export function LessonContent({ blocks, saved, toggleWord, studyDraft, saveStudy }) {
  return blocks.map((block, index) => <ContentBlock key={`${block.type}-${index}`} block={block} saved={saved} toggleWord={toggleWord}
    study={studyDraft?.[index] ?? {}} updateStudy={update => saveStudy(index, update)} />)
}

function ContentBlock({ block, saved, toggleWord, study, updateStudy }) {
  switch (block.type) {
    case 'dialogue':
      return <>
        <p className="activity-instruction">Nghe hoặc đọc đoạn hội thoại, sau đó thử đọc theo từng lượt.</p>
        <div className={`dialogue-layout${block.illustration ? ' with-illustration' : ''}`}>
          {block.illustration && <figure className="lesson-illustration"><img src={block.illustration.src} alt={block.illustration.alt} width="508" height="508" /></figure>}
          <ol className="dialogue-lines" lang="en">{block.lines.map((line, i) =>
            <li key={line}><span className="dialogue-speaker" aria-label={`Speaker ${i % 2 ? 'B' : 'A'}`}>{i % 2 ? 'B' : 'A'}</span><p>{line}</p></li>
          )}</ol>
        </div>
        <AudioPlayer text={block.lines.join(' ')} label={appText('Nghe hội thoại (giọng đọc trình duyệt)')} />
      </>
    case 'vocabulary':
      return <VocabularyStudy words={block.words} questions={block.questions} saved={saved} toggleWord={toggleWord} study={study} updateStudy={updateStudy} />
    case 'pronunciation':
      return <PronunciationStudy words={block.words} sample={block.sample} recordings={block.recordings} questions={block.questions} study={study} updateStudy={updateStudy} showCheck={block.showCheck} />
    case 'grammar':
      return <GrammarStudy topics={block.topics} study={study} updateStudy={updateStudy} />
    case 'note':
      return <aside className="lesson-note"><Lightbulb size={20} aria-hidden="true" /><div><strong lang="en">Remember!</strong><p lang="en">{block.text}</p></div></aside>
    case 'reading':
      return <div className="reading-passage"><div className="eyebrow"><BookOpen size={16} aria-hidden="true" /> ĐOẠN ĐỌC</div><h3 lang="en">{block.title}</h3><p lang="en">{block.text}</p></div>
    case 'audio':
      return <>
        <p className="activity-instruction">{block.showText ? 'Nghe đoạn tiếng Anh rồi đọc theo.' : 'Nghe một lượt để hiểu ý chính. Nghe lại để tìm chi tiết.'}</p>
        {block.showText && <p className="listen-line" lang="en">{block.text}</p>}
        <AudioPlayer text={block.text} />
        {!block.showText && <details className="lesson-transcript"><summary>Xem lời nghe</summary><p lang="en">{block.text}</p></details>}
      </>
    case 'prompt':
      return <div className="learning-prompt"><PenLine size={19} aria-hidden="true" /><p lang="en">{block.text}</p></div>
    default:
      return null
  }
}

export function SelfTask({ activity, response, done, onChange, onComplete }) {
  const write = activity.task === 'write'
  const assess = activity.task === 'check'
  const progress = selfTaskProgress(activity, response, done)
  return <div className="self-task">
    {write && <label className="field"><span className="field-label">Bài viết của em</span><textarea value={typeof response === 'string' ? response : ''}
      onChange={event => onChange(event.target.value)} readOnly={done} maxLength={1000} rows={5} placeholder="Viết câu trả lời bằng tiếng Anh…" lang="en" /></label>}
    {assess && <>
      <p className="activity-instruction">Chọn một mức cho mỗi câu. Em vẫn có thể hoàn thành nếu cần luyện thêm.</p>
      <ReflectionChecklist lang="en" statements={activity.statements} choices={response} readOnly={done}
        onChange={(i, value) => onChange({ ...response, [i]: value })} />
    </>}
    <ActivityStepMeter progress={progress} label={assess ? 'Tiến độ tự đánh giá' : 'Tiến độ hoạt động'} completed={done}>
      {assess ? `${progress.done}/${progress.total} mục tự đánh giá` : done ? '1/1 bước đã hoàn thành' : '0/1 bước đã hoàn thành'}
    </ActivityStepMeter>
    {!write && !assess && <p className="activity-instruction">Luyện nói thành tiếng, rồi tự đánh dấu khi em đã thực hành.</p>}
    <div className="activity-confirm">
      <span>{write && !done ? appText('Bản nháp được lưu trên trình duyệt này.') : 'Tự đánh giá · Không chấm điểm'}</span>
      {done ? <StatusBadge status="done" /> : <Button disabled={!taskReady(activity, response)} onClick={onComplete}>
        <Check size={17} aria-hidden="true" />{assess ? 'Lưu tự đánh giá' : write ? 'Xác nhận hoàn thành' : 'Em đã luyện nói'}
      </Button>}
    </div>
  </div>
}
