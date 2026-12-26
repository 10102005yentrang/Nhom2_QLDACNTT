import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, ArrowRight, BookOpen, Bookmark, Check, ChevronRight, CircleAlert, CircleCheck, Clock3, LockKeyhole, NotebookPen, Play, Search, Square, UnlockKeyhole, Volume2, X } from 'lucide-react'
import { canAccess, getUnitStatus, unitProgress } from './learning'
import { TopicDrawing } from './topic-drawings'

export function Button({ to, variant = 'primary', className = '', children, ...props }) {
  const classes = `button button--${variant} ${className}`
  return to !== undefined
    ? <Link className={classes} to={to} {...props}>{children}</Link>
    : <button className={classes} type="button" {...props}>{children}</button>
}

export function InputField({ label, icon: Icon, id, trailing, error, 'aria-describedby': description, ...props }) {
  return <div className="field">
    {label && <label className="field-label" htmlFor={id}>{label}</label>}
    <div className={`input-wrap ${Icon ? 'input-wrap--icon' : ''} ${trailing ? 'input-wrap--trailing' : ''}`}>
      {Icon && <Icon size={18} aria-hidden="true" />}
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={[description, error && `${id}-error`].filter(Boolean).join(' ') || undefined} {...props} />
      {trailing && <span className="input-trailing">{trailing}</span>}
    </div>
    {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
  </div>
}

export function Brand({ to = '/', onClick }) {
  return <Link to={to} className="brand" aria-label="English 6 – Learn & Grow, Trang chủ" onClick={onClick}>
    <span className="brand-mark"><BookOpen size={24} strokeWidth={1.65} aria-hidden="true" /></span>
    <span className="brand-copy"><strong>English 6</strong><small>Learn &amp; Grow</small></span>
  </Link>
}

export function SelectField({ label, children, id, ...props }) {
  return <label className="field" htmlFor={id}>
    {label && <span className="field-label">{label}</span>}
    <select className="select" id={id} {...props}>{children}</select>
  </label>
}

export function Avatar({ large = false }) {
  return <span className={`avatar ${large ? 'avatar--large' : ''}`} aria-hidden="true">
    <svg viewBox="0 0 40 40" fill="none">
      <circle cx="20" cy="20" r="20" fill="#FFE8D2" />
      <path d="M5 40c1.5-7 6.9-11 15-11s13.5 4 15 11" fill="#6193EF" />
      <path d="M16.8 25h6.4v6a3.2 3.2 0 0 1-6.4 0v-6Z" fill="#ED9B76" />
      <path d="M10.6 21.5c-.4-3.2-.6-7.9 1.5-10.2 1.8-2 3.8-2.4 5.3-2.5-1.5-4.8 6.6-5.1 7.3-.2 4.8 1.5 5.5 5.6 5 12.5l-3.2 5.1H14Z" fill="#243859" />
      <path d="M27.8 19.5c0 5-3.1 9.5-7.8 9.5s-7.8-4.5-7.8-9.5c0-1 .1-2.1.4-3.1 3.5 0 5.9-1.4 7.3-3.3 1.7 2 4.8 3.7 7.5 3.3.2 1 .4 2.1.4 3.1Z" fill="#F6B58E" />
      <path d="M17.6 24.1c1.7 1.7 3.3 1.7 4.9 0" stroke="#A74D46" strokeWidth="1" strokeLinecap="round" />
      <circle cx="16.6" cy="20.5" r=".8" fill="#243859" /><circle cx="23.5" cy="20.5" r=".8" fill="#243859" />
    </svg>
  </span>
}

export function ProgressBar({ value, label, color = 'blue' }) {
  return <div className={`progress-track progress-track--${color}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}><span style={{ width: `${value}%` }} /></div>
}

export function ActivityStepMeter({ progress, label, children, completed }) {
  return <div className="activity-step-meter">
    <div><span>{children}</span><strong>{progress.percent}%</strong></div>
    <ProgressBar value={progress.percent} label={label} color={completed ? 'green' : 'blue'} />
  </div>
}

const statuses = {
  done: ['Hoàn thành', CircleCheck],
  learning: ['Đang học', Play],
  locked: ['Đã khóa', LockKeyhole],
  ready: ['Chưa học', null],
  upcoming: ['Sắp có', Clock3],
  open: ['Đã mở', UnlockKeyhole],
}

export function StatusBadge({ status }) {
  const [label, Icon] = statuses[status]
  return <span className={`badge badge--${status}`}>{Icon && <Icon size={12} aria-hidden="true" />}{label}</span>
}

export function Breadcrumb({ items, label = 'Đường dẫn' }) {
  return <nav className="breadcrumb" aria-label={label}>
    {items.map((item, i) => <span key={item.label}>
      {i > 0 && <ChevronRight size={14} aria-hidden="true" />}
      {item.to ? <Link to={item.to}>{item.label}</Link> : <strong aria-current="page">{item.label}</strong>}
    </span>)}
  </nav>
}

function CoverDrawing({ art }) {
  if (art === 'school') return <>
    <path d="M113 92h94" stroke="#9DBEF9" strokeWidth="3" strokeLinecap="round" />
    <path d="M159 26v15" stroke="#507EE4" strokeWidth="2.5" strokeLinecap="round" /><path d="m160 28 17 2-17 6" fill="#60A5FA" />
    <path d="M122 60h76v31h-76z" fill="#9FC5FF" /><path d="M119 60h82v-5l-8-5h-66l-8 5z" fill="#497DE9" />
    <path d="M144 52h32v39h-32z" fill="#F7FBFF" /><path d="m139 54 21-16 21 16z" fill="#255DCF" />
    <path d="M154 91V75a6 6 0 0 1 12 0v16z" fill="#5A8EF5" />
    <circle cx="160" cy="58" r="5" fill="#DCEAFF" /><path d="M160 55v3l2 1" fill="none" stroke="#3970E1" strokeWidth="1.5" strokeLinecap="round" />
    {[[128,65],[137,65],[183,65],[192,65],[128,77],[137,77],[183,77],[192,77]].map(([x,y]) => <rect key={`${x}-${y}`} x={x} y={y} width="4" height="6" rx="1" fill="#F2F7FF" />)}
  </>
  if (art === 'house') return <>
    <path d="M117 94h88" stroke="#96DCC4" strokeWidth="3" strokeLinecap="round" />
    <path d="M132 62h58v31h-58z" fill="#FAFFFD" /><path d="M142 42h9v14h-9z" fill="#6FCBAF" />
    <path d="m122 64 39-28 39 28h-13l-26-19-26 19z" fill="#29A985" stroke="#29A985" strokeWidth="3.5" strokeLinejoin="round" />
    <path d="M155 93V76a7 7 0 0 1 14 0v17z" fill="#85D9BF" />
    <rect x="138" y="68" width="11" height="11" rx="2" fill="#A7E6D3" /><rect x="175" y="68" width="10" height="11" rx="2" fill="#A7E6D3" />
    <circle cx="161" cy="57" r="4" fill="#A7E6D3" />
    <path d="M199 92v-9m-3 3 3 3 4-4" stroke="#2EA786" strokeWidth="2" strokeLinecap="round" /><path d="M118 92v-8m-3 3 3 3 3-3" stroke="#2EA786" strokeWidth="2" strokeLinecap="round" />
  </>
  if (art === 'friends') return <>
    <path d="M119 92h82" stroke="#CDBDF8" strokeWidth="3" strokeLinecap="round" />
    <path d="M123 83c0-9 8-15 17-15s17 6 17 15v7h-34z" fill="#A88BEF" />
    <path d="M163 83c0-9 8-15 17-15s17 6 17 15v7h-34z" fill="#A88BEF" />
    <circle cx="140" cy="57" r="11" fill="#A88BEF" /><circle cx="180" cy="57" r="11" fill="#A88BEF" />
    <path d="M141 85c0-11 8-18 19-18s19 7 19 18v6h-38z" fill="#7654DC" />
    <circle cx="160" cy="54" r="13" fill="#7654DC" /><path d="M147 53c0-8 7-14 13-14 8 0 13 6 13 14-5 0-11-3-14-6-3 3-7 5-12 6Z" fill="#6644C5" />
    <path d="M155 57c2 2.5 7 2.5 9 0" stroke="#DCD0FF" strokeWidth="1.8" strokeLinecap="round" />
  </>
  return <TopicDrawing art={art} />
}

export function UnitCover({ unit }) {
  return <div className={`unit-cover unit-cover--${unit.color}`} aria-hidden="true">
    <svg viewBox="0 0 320 118" preserveAspectRatio="xMidYMid slice">
      <circle cx="50" cy="105" r="71" fill="none" stroke="currentColor" strokeOpacity=".17" />
      <circle cx="50" cy="105" r="55" fill="none" stroke="currentColor" strokeOpacity=".14" />
      <circle cx="287" cy="1" r="57" fill="currentColor" fillOpacity=".07" />
      <ellipse cx="160" cy="62" rx="58" ry="49" fill="white" fillOpacity=".30" />
      <path d="M93 39v10m-5-5h10m132 21v10m-5-5h10m-23-37v7m-3.5-3.5h7" stroke="currentColor" strokeOpacity=".56" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="109" cy="75" r="2" fill="currentColor" fillOpacity=".35" /><circle cx="248" cy="43" r="2.5" fill="currentColor" fillOpacity=".26" />
      <CoverDrawing art={unit.art} />
    </svg>
  </div>
}

export const unitLockMessage = 'Hoàn thành Unit trước để mở khóa bài học này.'
export const comingSoonMessage = 'Tập 2 chưa được phát hành.'

export function UnitCard({ unit, student, catalog = false }) {
  const status = getUnitStatus(unit, student)
  const accessible = canAccess(status)
  const { done, total, percent } = unitProgress(unit, student)
  const path = `/chuong-trinh/${unit.id}`
  const body = <>
    <UnitCover unit={unit} />
    <div className="unit-card-body">
      <div className="unit-meta"><span className="unit-number">UNIT {String(unit.id).padStart(2, '0')}</span><StatusBadge status={catalog && accessible ? 'open' : status} /></div>
      <h3 lang="en">{unit.title}</h3>
      <p className="unit-translation">{unit.translation}</p>
      <div className="unit-progress">
        <div className="unit-progress-label"><span>{accessible ? done : 0}/{total} hoạt động bắt buộc</span><b>{accessible ? percent : 0}%</b></div>
        <ProgressBar label={`Tiến độ Unit ${unit.id}`} value={accessible ? percent : 0} color={status === 'done' ? 'green' : 'blue'} />
      </div>
      {!accessible && <p className="unit-access-note">{status === 'locked' ? unitLockMessage : comingSoonMessage}</p>}
      {catalog && <div className="catalog-card-actions">
        {accessible && <StatusBadge status={status} />}
        {accessible
          ? <Button to={path} variant={status === 'done' ? 'secondary' : 'primary'} aria-label={`${status === 'done' ? 'Ôn lại' : 'Vào học'} Unit ${unit.id}: ${unit.title}`}>{status === 'done' ? 'Ôn lại' : 'Vào học'} <ArrowRight size={16} aria-hidden="true" /></Button>
          : status === 'locked' ? <Button to={path} variant="secondary" aria-label={`Xem điều kiện mở khóa Unit ${unit.id}`}>Xem điều kiện mở khóa</Button>
            : <Button disabled>Sắp có</Button>}
      </div>}
    </div>
  </>
  if (!catalog && accessible) return <Link className="unit-card" to={path} aria-label={`Unit ${unit.id}: ${unit.title} – ${unit.translation}`}>{body}</Link>
  return <article className={`unit-card${catalog ? ' catalog-unit-card' : ''}${accessible ? '' : ' unit-card--blocked'}`}>{body}</article>
}

export function LessonCard({ lesson, number, to, progress, status }) {
  const done = status === 'done'
  const action = done ? 'Ôn lại' : status === 'learning' ? 'Tiếp tục' : 'Bắt đầu'
  return <article className="surface lesson-detail-card">
    <div className="lesson-detail-card-header">
      <span className={`tile-icon tile-icon--${done ? 'green' : 'blue'}`} aria-hidden="true">{String(number).padStart(2, '0')}</span>
      <div><h3 lang="en">{lesson.title}</h3><p>{lesson.skill} · {lesson.activities.length} hoạt động</p></div>
      <StatusBadge status={status} />
    </div>
    <div className="lesson-detail-card-progress">
      <div><span>{progress.done}/{progress.total} bắt buộc</span><strong>{progress.percent}%</strong></div>
      <ProgressBar value={progress.percent} color={done ? 'green' : 'blue'} label={`Tiến độ ${lesson.title}`} />
    </div>
    <Button to={to} variant={status === 'learning' ? 'primary' : 'secondary'} aria-label={`${action}: ${lesson.title}`}>{action} <ArrowRight size={15} aria-hidden="true" /></Button>
  </article>
}

export function ActivityCard({ icon: Icon, title, children, tone = 'blue' }) {
  return <section className="surface activity-card"><div className="activity-heading"><span className={`tile-icon tile-icon--${tone}`}><Icon size={21} /></span><h2>{title}</h2></div>{children}</section>
}

export function AccessNotice({ status, description }) {
  const upcoming = status === 'upcoming'
  return <EmptyState page icon={upcoming ? Clock3 : LockKeyhole} title={upcoming ? 'Nội dung sắp có' : 'Nội dung này chưa được mở khóa'}
    description={description ?? (upcoming ? comingSoonMessage : unitLockMessage)}
    action={<Button to={upcoming ? '/chuong-trinh?tap=2' : '/chuong-trinh'} variant="secondary"><ArrowLeft size={17} aria-hidden="true" /> Về chương trình học</Button>} />
}

export function Alert({ type = 'success', children }) {
  const Icon = type === 'error' ? CircleAlert : CircleCheck
  return <div className={`alert alert--${type}`} role={type === 'error' ? 'alert' : 'status'}><Icon size={20} /><div>{children}</div></div>
}

let stopActivePlayback
export const stopPlayback = () => stopActivePlayback?.()

export function AudioPlayer({ text, src, compact = false, label = 'Nghe phát âm' }) {
  const [status, setStatus] = useState('idle')
  const [canSpeak, setCanSpeak] = useState(true)
  const playback = useRef(null)
  const stop = useCallback((update = true) => {
    const active = playback.current
    if (!active) return
    playback.current = null
    if (stopActivePlayback === stop) stopActivePlayback = undefined
    active.stop()
    if (update) setStatus('idle')
  }, [])

  useEffect(() => {
    setCanSpeak(Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance))
    setStatus('idle')
    return () => stop(false)
  }, [stop, src, text])

  function play() {
    if (playback.current) return stop()
    stopActivePlayback?.()
    let job
    const finish = next => {
      if (playback.current !== job) return
      playback.current = null
      stopActivePlayback = undefined
      setStatus(next)
    }
    const audio = src ? new Audio(src) : null
    if (audio) {
      job = { stop: () => audio.pause(), run: () => audio.play().catch(() => finish('error')) }
      audio.onended = () => finish('idle')
      audio.onerror = () => finish('error')
    } else if (text && canSpeak) {
      const speech = new window.SpeechSynthesisUtterance(text)
      speech.lang = 'en-GB'
      speech.rate = 0.86
      job = { stop: () => window.speechSynthesis.cancel(), run: () => window.speechSynthesis.speak(speech) }
      speech.onend = () => finish('idle')
      speech.onerror = event => finish(['interrupted', 'canceled'].includes(event.error) ? 'idle' : 'error')
    } else return
    playback.current = job
    stopActivePlayback = stop
    setStatus('playing')
    try { job.run() } catch { finish('error') }
  }

  if (!src && (!text || !canSpeak)) return null
  const PlayingIcon = status === 'playing' ? Square : Volume2
  return <span className={`audio-player ${compact ? 'audio-player--compact' : ''}`}>
    <button className={compact ? 'icon-button audio-button' : 'button button--secondary'} type="button" onClick={play} aria-label={status === 'playing' ? 'Dừng phát âm' : label}><PlayingIcon size={19} aria-hidden="true" />{!compact && (status === 'playing' ? 'Dừng phát' : label)}</button>
    {status === 'error' && <small role="alert">Không phát được âm thanh.</small>}
  </span>
}

export function Checklist({ items }) {
  return <ul className="checklist">{items.map(item => <li key={item.label}><span className={item.done ? 'checklist-mark is-done' : 'checklist-mark'}>{item.done && <Check size={13} />}</span>{item.label}<span className="sr-only">{item.done ? ' – Đã hoàn thành' : ' – Chưa hoàn thành'}</span></li>)}</ul>
}

export function ConfirmationModal({ title, description, onCancel, onConfirm, cancelLabel = 'Hủy', confirmLabel = 'Xác nhận', confirmVariant = 'danger' }) {
  const ref = useRef(null)
  useEffect(() => { ref.current?.showModal() }, [])
  const close = callback => { ref.current?.close(); callback() }
  return <dialog className="modal" ref={ref} aria-labelledby="confirm-title" aria-describedby="confirm-description" onCancel={event => { event.preventDefault(); close(onCancel) }}>
    <button className="icon-button modal-close" type="button" aria-label="Đóng" onClick={() => close(onCancel)}><X size={21} /></button>
    <span className="tile-icon tile-icon--amber"><CircleAlert /></span><h2 id="confirm-title">{title}</h2><p id="confirm-description">{description}</p>
    <div className="modal-actions"><Button variant="secondary" autoFocus onClick={() => close(onCancel)}>{cancelLabel}</Button><Button variant={confirmVariant} onClick={() => close(onConfirm)}>{confirmLabel}</Button></div>
  </dialog>
}

export function LoadingState() {
  return <div className="loading surface" role="status"><span /> Đang tải nội dung…</div>
}

export function EmptyState({ icon: Icon = Search, title, description, action, page = false }) {
  const Heading = page ? 'h1' : 'h2'
  return <div className="empty-state surface"><span className="tile-icon tile-icon--blue"><Icon size={24} /></span><Heading>{title}</Heading><p>{description}</p>{action}</div>
}

export function WordActions({ word, saved, onToggle, recordedOnly = false }) {
  return <div className="word-actions">
    <AudioPlayer text={recordedOnly ? undefined : word.word} src={word.audioSrc} compact label={`Nghe từ ${word.word}`} key={word.id} />
    <button className={`icon-button ${saved ? 'is-bookmarked' : ''}`} type="button" aria-label={saved ? `Bỏ lưu ${word.word}` : `Lưu ${word.word}`} aria-pressed={saved} onClick={onToggle}><Bookmark size={19} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" /></button>
  </div>
}

export function WordCard({ word, saved, onToggle, subtitle, rich = false, recordedOnly = false }) {
  return <article className="word-card surface">
    {rich && word.illustration && <img className="word-card-art" src={word.illustration} alt="" width="312" height="312" loading="lazy" />}
    <div className="word-card-top"><div><h3 lang="en">{word.word}</h3><p className="word-phonetic">{word.phonetic}</p>{rich && word.partOfSpeech && <span className="word-type">{word.partOfSpeech}</span>}</div><WordActions word={word} saved={saved} onToggle={onToggle} recordedOnly={recordedOnly} /></div>
    <p className="word-meaning">{word.meaning}</p><p className="word-example" lang="en">{word.example}</p>{subtitle && <span className="unit-number">{subtitle}</span>}
  </article>
}

export function PageIntro({ kicker, title, description, action }) {
  return <div className="page-intro"><div>{kicker && <div className="eyebrow">{kicker}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>
}

export function TextArrow({ to, children }) {
  return <Link className="text-arrow" to={to}>{children}<ArrowRight size={16} aria-hidden="true" /></Link>
}
