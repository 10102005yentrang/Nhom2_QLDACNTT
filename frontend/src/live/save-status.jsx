import { CloudOff, LoaderCircle, RotateCcw, Save } from 'lucide-react'
import { useStore } from './store'

// Tình trạng tự lưu. "Đã lưu" chỉ hiện khi máy chủ đã nhận thay đổi mới nhất.
export function SaveStatus({ saver, idleText = '' }) {
  const { status, error } = useStore(saver.store)
  const reason = error?.fields.text_answer ?? (error?.code === 'INVALID_ANSWER' ? 'Có câu trả lời quá dài hoặc không hợp lệ.' : error?.status ? error.message : 'Em kiểm tra mạng nhé.')
  return <div className="live-save">
    <span role="status">{status === 'idle' ? idleText
      : status === 'saving' ? <span className="exercise-saved live-save--busy"><LoaderCircle size={15} aria-hidden="true" /> Đang lưu…</span>
        : status === 'saved' ? <span className="exercise-saved"><Save size={15} aria-hidden="true" /> Đã lưu</span>
          : <span className="exercise-saved exercise-saved--unavailable"><CloudOff size={15} aria-hidden="true" /> Chưa lưu được. {reason}</span>}</span>
    {status === 'error' && <button type="button" className="button button--secondary" onClick={saver.flush}><RotateCcw size={15} aria-hidden="true" /> Thử lưu lại</button>}
  </div>
}
