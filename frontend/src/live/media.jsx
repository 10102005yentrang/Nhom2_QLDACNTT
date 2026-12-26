import { useRef, useState } from 'react'
import { ImageOff, RotateCcw } from 'lucide-react'
import { Alert, Button } from '../components'
import { isApp, mediaUrl } from '../platform'

// Trình phát có sẵn của trình duyệt: phát, tạm dừng, tua, nghe lại, dùng được bằng bàn phím.
export function LiveAudio({ audio, label = 'Âm thanh của bài' }) {
  const player = useRef(null)
  const [failed, setFailed] = useState(false)
  if (!audio?.url) return null
  return <div className="live-audio">
    <audio ref={player} controls preload="metadata" src={mediaUrl(audio.url)} aria-label={label}
      controlsList={isApp ? 'nodownload' : undefined} // app không tải file về máy được
      onError={() => setFailed(true)} onCanPlay={() => setFailed(false)} />
    {failed && <Alert type="error">Không tải được âm thanh.{' '}
      <Button variant="secondary" onClick={() => { setFailed(false); player.current?.load() }}><RotateCcw size={16} aria-hidden="true" /> Thử lại</Button></Alert>}
  </div>
}

// Không có hình (chưa có quyền dùng, hoặc file lỗi) thì hiện chú thích thay hình.
export function LiveImage({ media, caption }) {
  const [attempt, setAttempt] = useState(0)
  const [failed, setFailed] = useState(false)
  if (!media?.url && !caption) return null
  return <figure className="live-image">
    {media?.url && !failed
      ? <img key={attempt} src={mediaUrl(media.url)} alt={caption || 'Hình minh họa của bài'} onError={() => setFailed(true)} />
      : <p className="live-image-missing"><ImageOff size={20} aria-hidden="true" /> {failed ? 'Không tải được hình.' : 'Chưa có hình.'}
        {failed && <Button variant="secondary" onClick={() => { setFailed(false); setAttempt(attempt + 1) }}><RotateCcw size={16} aria-hidden="true" /> Thử lại</Button>}</p>}
    {caption && <figcaption lang="en">{caption}</figcaption>}
  </figure>
}
