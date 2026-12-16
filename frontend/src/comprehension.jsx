import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, BookOpen, Headphones, LoaderCircle, Pause, Play, RotateCcw, VolumeX } from 'lucide-react'
import { activityPath } from './catalog'
import { Button, StatusBadge } from './components'
import { activityComplete } from './learning'

const timeLabel = seconds => {
  const total = Math.max(0, Math.floor(seconds))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

function AudioUnavailable({ error, onRetry }) {
  return <div className="comprehension-player-message" role={error ? 'alert' : 'status'}>
    <VolumeX size={20} aria-hidden="true" />
    <div><strong>{error ? 'Không tải được âm thanh' : 'Âm thanh mẫu chưa có'}</strong>
      <p>{error ? 'Em có thể thử tải lại hoặc lưu bản nháp để quay lại sau.' : 'Hoạt động này chưa có tệp âm thanh để phát.'}</p></div>
    {error && <Button variant="secondary" onClick={onRetry}><RotateCcw size={15} aria-hidden="true" /> Tải lại</Button>}
  </div>
}

const initialMedia = { status: 'loading', duration: 0, position: 0, playing: false, buffering: false, playError: false }

function FilePlayer({ src }) {
  const audio = useRef(null)
  const [media, setMedia] = useState(initialMedia)
  const { status, duration, position, playing, buffering, playError } = media
  useEffect(() => {
    const element = audio.current
    return () => element?.pause()
  }, [])
  const update = next => setMedia(current => ({ ...current, ...next }))
  const syncTime = event => {
    const { duration, currentTime } = event.currentTarget
    update({ duration: Number.isFinite(duration) ? duration : 0, position: currentTime })
  }
  function start(replay = false) {
    const element = audio.current
    if (!element) return
    if (replay && element.readyState > 0) element.currentTime = 0
    update({ playError: false })
    element.play().catch(error => {
      if (error.name !== 'AbortError') setMedia(current => ({ ...current, playing: false, buffering: false, playError: current.status !== 'error' }))
    })
  }

  return <div className="comprehension-file-player" role="group" aria-label="Trình phát bài nghe">
    <audio ref={audio} src={src} preload="metadata"
      onLoadedMetadata={event => { syncTime(event); update({ status: 'ready' }) }}
      onDurationChange={syncTime} onTimeUpdate={syncTime} onSeeked={syncTime}
      onPlay={() => update({ playing: true })}
      onPlaying={() => update({ status: 'ready', buffering: false, playError: false })}
      onCanPlay={() => update({ status: 'ready', buffering: false })}
      onWaiting={event => { if (!event.currentTarget.paused) update({ buffering: true }) }}
      onPause={() => update({ playing: false, buffering: false })}
      onEnded={event => { syncTime(event); update({ playing: false, buffering: false }) }}
      onError={() => update({ status: 'error', playing: false, buffering: false, playError: false })} />
    {status === 'error' ? <AudioUnavailable error onRetry={() => { setMedia(initialMedia); audio.current?.load() }} /> : <>
      <label className="comprehension-audio-timeline">
        <span className="sr-only">Vị trí phát âm thanh</span>
        <input type="range" min="0" max={duration || 1} step="0.1" value={Math.min(position, duration)} disabled={!duration}
          aria-valuetext={duration ? `${timeLabel(position)} trên ${timeLabel(duration)}` : 'Chưa tải xong'}
          onChange={event => { if (audio.current && duration) { audio.current.currentTime = event.target.valueAsNumber; update({ position: audio.current.currentTime }) } }} />
        <span className="comprehension-audio-time"><span>{timeLabel(position)}</span><span>{duration ? timeLabel(duration) : '–:–'}</span></span>
      </label>
      <div className="comprehension-audio-actions">
        <Button onClick={() => playing ? audio.current?.pause() : start()}>
          {playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />} {playing ? 'Tạm dừng' : 'Phát'}
        </Button>
        <Button variant="secondary" disabled={!duration} onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> Nghe lại từ đầu</Button>
      </div>
      {(status === 'loading' || buffering || playError) && <p className="comprehension-audio-status" role="status">
        {!playError && <LoaderCircle size={16} className="comprehension-spinner" aria-hidden="true" />}
        {playError ? 'Chưa phát được âm thanh. Em hãy nhấn Phát để thử lại.' : buffering ? 'Đang đệm âm thanh…' : 'Đang tải âm thanh…'}
      </p>}
    </>}
  </div>
}

export function ComprehensionMaterial({ material }) {
  const reading = material.kind === 'reading'
  const titleId = useId()
  return <section className={`surface comprehension-material comprehension-material--${material.kind}`} id="comprehension-material" aria-labelledby={titleId} tabIndex={-1}>
    {material.illustration && <img className="comprehension-art" src={material.illustration.src} alt={material.illustration.alt} width="508" height="508" />}
    <div className="comprehension-material-body">
      <div><span className="eyebrow">{reading ? 'BÀI ĐỌC MẪU' : 'BÀI NGHE MẪU'}</span><h3 id={titleId} lang="en">{material.title}</h3></div>
      {reading ? <>
        <div className="comprehension-passage" lang="en">{material.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div>
        {!!material.glossary?.length && <details className="comprehension-glossary">
          <summary>Từ vựng hỗ trợ</summary>
          <dl>{material.glossary.map(([term, meaning]) => <div key={term}><dt lang="en">{term}</dt><dd>{meaning}</dd></div>)}</dl>
        </details>}
      </> : <>
        {material.src ? <><FilePlayer key={material.src} src={material.src} /><p className="comprehension-hint">Âm thanh mẫu dùng giọng đọc tổng hợp.</p></> : <AudioUnavailable />}
        <p className="comprehension-hint">Em có thể nghe lại trong khi trả lời.</p>
      </>}
    </div>
  </section>
}

export function ComprehensionTranscript({ material }) {
  if (material?.kind !== 'listening' || !material.transcript?.length) return null
  return <details className="surface comprehension-transcript" open>
    <summary><Headphones size={17} aria-hidden="true" /> Lời nghe · <span lang="en">{material.title}</span></summary>
    <div className="comprehension-transcript-body">
      {material.src && <FilePlayer src={material.src} />}
      <div className="comprehension-passage" lang="en">{material.transcript.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div>
    </div>
  </details>
}

export function ComprehensionReviewLinks({ units, student }) {
  const links = units.flatMap(unit => unit.lessons.flatMap(lesson => lesson.activities
    .filter(activity => activity.exercise?.material)
    .map(activity => ({ unit, lesson, activity, material: activity.exercise.material }))))
  if (!links.length) return null
  return <section className="surface comprehension-review-links" aria-label="Ôn luyện nghe và đọc">
    <header><h2>Ôn luyện nghe và đọc</h2><p>Mở lại bài đọc hoặc bài nghe của từng Unit để luyện trả lời câu hỏi.</p></header>
    <ul>{links.map(({ unit, lesson, activity, material }) => {
      const reading = material.kind === 'reading'
      const Icon = reading ? BookOpen : Headphones
      const done = activityComplete(student, unit.id, lesson.id, activity)
      return <li key={`${unit.id}/${activity.id}`}>
        <Button to={activityPath(unit.id, lesson.id, activity.id)} variant="secondary" className="comprehension-review-link">
          <span className="tile-icon tile-icon--blue"><Icon size={17} aria-hidden="true" /></span>
          <span className="comprehension-review-link-copy"><span>Unit {unit.id} · {reading ? 'Đọc hiểu' : 'Nghe hiểu'}</span><strong lang="en">{material.title}</strong></span>
          {done && <StatusBadge status="done" />}
          <ArrowRight size={15} aria-hidden="true" />
        </Button>
      </li>
    })}</ul>
  </section>
}
