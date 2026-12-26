import { ArrowRight, Backpack, BedSingle, BookOpen, Check, ClipboardList, CloudOff, Flower2, Gift, Lamp, LibraryBig, Map, Mountain, Pencil, Presentation, Save, ShieldCheck, Sparkles, Store, TreeDeciduous, UserRound, Volleyball } from 'lucide-react'
import { Link } from 'react-router'
import { activityPath } from './catalog'
import { ActivityStepMeter, Button, StatusBadge, WordActions } from './components'
import { selfTaskProgress } from './learning'
import { appText } from './platform'
import { ReflectionChecklist } from './self-practice.jsx'
import { reflectionReady } from './self-practice.js'
import { projectDraft, projectNotesLimit } from './unit-wrap-up.js'

const sampleIcons = { book: LibraryBig, ball: Volleyball, board: Presentation, lamp: Lamp, bed: BedSingle,
  friend: UserRound, spark: Sparkles, pen: Pencil, shop: Store, tree: TreeDeciduous, arrow: ArrowRight,
  mountain: Mountain, bag: Backpack, shield: ShieldCheck, flower: Flower2, gift: Gift }
const assessmentOptions = [['yes', 'Em đã làm được'], ['practice', 'Em cần luyện thêm']]

function SavedNote({ draft, available }) {
  return <small className="wrap-saved" role="status">{!draft ? appText('Bản nháp sẽ tự lưu trên trình duyệt này.') :
    available ? <><Save size={15} aria-hidden="true" /> Đã lưu bản nháp</> : <><CloudOff size={15} aria-hidden="true" /> Không thể lưu trên thiết bị</>}</small>
}

export function LookingBackGuide({ unit, revision, student, done, onConfirm }) {
  const quizLink = activityPath(unit.id, 'looking-back', 'luyen-tap')
  return <div className="wrap-stack">
    <header className="wrap-intro">
      <span className="tile-icon tile-icon--blue"><BookOpen size={22} aria-hidden="true" /></span>
      <div><span className="eyebrow">ÔN TẬP CUỐI UNIT</span><h3>Ghi nhớ trước khi luyện tập</h3><p>Nhắc lại nghĩa của từ và đọc các ví dụ ngữ pháp. Sau đó, thử bài nối cặp, điền từ và trắc nghiệm.</p></div>
    </header>
    <div className="wrap-grid">
      <section className="wrap-card">
        <span className="eyebrow">01 · VOCABULARY</span><h3>Ôn từ vựng</h3>
        <ul className="revision-words">{unit.words.map(word => <li key={word.id}>
          <div><strong lang="en">{word.word}</strong><small>{word.meaning}</small></div>
          <WordActions word={word} saved={student.saved.includes(word.id)} onToggle={() => student.toggleWord(word.id)} />
        </li>)}</ul>
        <Link className="wrap-link" to={activityPath(unit.id, 'a-closer-look-1', 'tu-vung')}>Mở bài từ vựng <ArrowRight size={15} aria-hidden="true" /></Link>
      </section>
      <section className="wrap-card">
        <span className="eyebrow">02 · GRAMMAR</span><h3>Ôn ngữ pháp</h3>
        <dl className="revision-grammar">{revision.grammar.map(topic => <div key={topic.title}>
          <dt lang="en">{topic.title}</dt><dd>{topic.explanation}<blockquote lang="en">{topic.examples[0]}</blockquote></dd>
        </div>)}</dl>
        <Link className="wrap-link" to={activityPath(unit.id, 'practice', 'ngu-phap')}>Mở bài ngữ pháp <ArrowRight size={15} aria-hidden="true" /></Link>
      </section>
    </div>
    <div className="activity-confirm">
      <span>{done ? 'Em đã lưu tiến độ ôn kiến thức.' : 'Xác nhận đã ôn để lưu tiến độ.'}</span>
      {done ? <Button to={quizLink}>Luyện tập tổng hợp <ArrowRight size={16} aria-hidden="true" /></Button>
        : <Button onClick={onConfirm}><Check size={16} aria-hidden="true" /> Đã ôn từ vựng và ngữ pháp</Button>}
    </div>
  </div>
}

function ProjectSample({ project, unit }) {
  return <figure className="project-sample" data-theme={unit.color}>
    <div className="project-paper">
      <span className="project-paper-tape" aria-hidden="true" />
      <span className="project-paper-index">UNIT {String(unit.id).padStart(2, '0')} / PROJECT</span>
      <strong lang="en">{project.title}</strong>
      <div className="project-paper-sketch" lang="en">{project.sampleItems.map(([symbol, label]) => {
        const Icon = sampleIcons[symbol]
        return <span key={label}><Icon size={29} strokeWidth={1.65} aria-hidden="true" />{label}</span>
      })}</div>
      <p lang="en">{project.sampleLine}</p>
    </div>
    <figcaption>Minh họa dự án mẫu · Em có thể trình bày theo cách riêng.</figcaption>
  </figure>
}

export function ProjectSummary({ project, response, showChecklist = false }) {
  const { notes, checklist } = projectDraft(project, response)
  return <div className="wrap-card project-saved">
    <div><span className="eyebrow">ĐÃ GHI NHẬN</span><h3>Ghi chú dự án</h3></div>
    <p>{notes || 'Em chưa lưu ghi chú cho dự án này.'}</p>
    <small>{Object.keys(checklist).length}/{project.checklist.length} mục chuẩn bị đã đánh dấu</small>
    {showChecklist && response != null && <ul className="project-result-checklist" role="list">{project.checklist.map((item, index) =>
      <li key={item}>{item} <strong>{checklist[index] ? 'Đã đánh dấu' : 'Chưa đánh dấu'}</strong></li>)}</ul>}
  </div>
}

export function ProjectActivity({ unit, project, draft, recorded, done, storageAvailable, onChange, onComplete }) {
  const complete = done && draft === undefined
  const model = projectDraft(project, draft ?? recorded)
  const checked = Object.keys(model.checklist).length
  return <div className="wrap-stack">
    <header className="wrap-intro">
      <span className="tile-icon tile-icon--blue"><Map size={22} aria-hidden="true" /></span>
      <div><span className="eyebrow">{appText('DỰ ÁN CÁ NHÂN · THỰC HIỆN NGOÀI TRANG WEB')}</span><h3 lang="en">{project.title}</h3><p>{project.objective}</p></div>
    </header>
    <div className="wrap-grid project-guide">
      <div className="wrap-card"><span className="eyebrow">HƯỚNG DẪN</span><h3>Các bước thực hiện</h3>
        <ol className="project-steps">{project.steps.map((step, index) => <li key={step}><span aria-hidden="true">{index + 1}</span>{step}</li>)}</ol>
        <h4>Vật liệu gợi ý</h4>
        <ul className="project-materials">{project.materials.map(material => <li key={material}>{material}</li>)}</ul>
      </div>
      <ProjectSample project={project} unit={unit} />
    </div>
    {complete ? <>
      <ProjectSummary project={project} response={recorded} />
      <div className="activity-confirm"><StatusBadge status="done" /><Button variant="secondary" onClick={() => onChange(model)}><Pencil size={16} aria-hidden="true" /> Cập nhật ghi chú và chuẩn bị</Button></div>
    </> : <form className="wrap-card project-editor" onSubmit={event => { event.preventDefault(); onComplete({ ...model, confirmed: true }) }}>
      <fieldset className="project-checklist">
        <legend>Checklist chuẩn bị <small>(không bắt buộc)</small></legend>
        <span className="muted small">{checked}/{project.checklist.length} mục đã đánh dấu</span>
        {project.checklist.map((item, index) => <label key={item}><input type="checkbox" checked={model.checklist[index] === true}
          onChange={event => onChange({ ...model, checklist: { ...model.checklist, [index]: event.target.checked } })} />{item}</label>)}
      </fieldset>
      <label className="field"><span className="field-label">Ghi chú của em <small>(không bắt buộc)</small></span>
        <textarea rows={4} maxLength={projectNotesLimit} value={model.notes} onChange={event => onChange({ ...model, notes: event.target.value })}
          placeholder="Ghi lại ý tưởng, từ khóa hoặc việc cần làm…" />
      </label>
      <SavedNote draft={draft !== undefined} available={storageAvailable} />
      <div className="activity-confirm"><span>Em tự thực hiện dự án. Không cần tải ảnh hoặc video lên.</span>
        <Button type="submit"><Check size={16} aria-hidden="true" /> {done ? 'Lưu cập nhật' : 'Xác nhận đã hoàn thành dự án'}</Button></div>
    </form>}
  </div>
}

export function AssessmentChecklist({ unit, activity, choices, readOnly, onChange }) {
  return <ReflectionChecklist statements={activity.statements} choices={choices} options={assessmentOptions} lang="en" readOnly={readOnly} onChange={onChange}
    renderSupport={index => {
      const { lesson, activity: task, label } = activity.assessment[index]
      return choices?.[index] === 'practice' && <Link className="wrap-link assessment-link" to={activityPath(unit.id, lesson, task)}>{label} <ArrowRight size={15} aria-hidden="true" /></Link>
    }} />
}

export function AssessmentActivity({ unit, activity, draft, recorded, done, storageAvailable, onChange, onComplete }) {
  const readOnly = done && draft === undefined
  const choices = draft?.choices ?? draft ?? recorded ?? {}
  const progress = selfTaskProgress(activity, choices, false)
  return <div className="wrap-stack">
    <header className="wrap-intro wrap-intro--green">
      <span className="tile-icon tile-icon--green"><ClipboardList size={22} aria-hidden="true" /></span>
      <div><span className="eyebrow">TỰ ĐÁNH GIÁ CUỐI UNIT</span><h3>Em đã làm được những gì?</h3><p>Chọn một mức cho mỗi mục tiêu. Chọn “Em cần luyện thêm” vẫn được tính hoàn thành; em sẽ thấy bài học gợi ý để luyện lại.</p></div>
    </header>
    <form className="wrap-card assessment-editor" onSubmit={event => { event.preventDefault(); if (!readOnly && reflectionReady(activity.statements, choices)) onComplete(choices) }}>
      {readOnly && progress.done < progress.total && <p>Lượt trước đã được ghi nhận hoàn thành nhưng chưa có đủ các lựa chọn tự đánh giá.</p>}
      <ActivityStepMeter progress={progress} label="Tiến độ tự đánh giá" completed={readOnly && progress.done === progress.total}>
        {progress.done}/{progress.total} mục tiêu đã tự đánh giá
      </ActivityStepMeter>
      <AssessmentChecklist unit={unit} activity={activity} choices={choices} readOnly={readOnly}
        onChange={(index, value) => onChange({ ...choices, [index]: value })} />
      <div className="activity-confirm">
        {readOnly ? <><StatusBadge status="done" /><Button variant="secondary" onClick={() => onChange(choices)}>Tự đánh giá lại <ArrowRight size={16} aria-hidden="true" /></Button></>
          : <><SavedNote draft={draft !== undefined} available={storageAvailable} /><Button type="submit" disabled={!reflectionReady(activity.statements, choices)}><Check size={16} aria-hidden="true" /> Lưu tự đánh giá</Button></>}
      </div>
    </form>
  </div>
}
