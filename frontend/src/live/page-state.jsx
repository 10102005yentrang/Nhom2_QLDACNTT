import { ArrowLeft, CloudOff, FileQuestion, RotateCcw, Clock3, LockKeyhole } from 'lucide-react'
import { Alert, Button, EmptyState, LoadingState } from '../components'
import { usePage } from '../page'

// Màn hình thay cho nội dung khi chưa có dữ liệu. `requests`: kết quả của useApi mà trang cần.
export function PageState({ requests, crumbs = [], lockMessage }) {
  const error = requests.find(request => !request.data && request.error)?.error
  if (!error) return <LoadingState />
  const retry = () => requests.forEach(request => { if (request.error) request.reload() })
  return <PageError error={error} onRetry={retry} crumbs={crumbs} lockMessage={lockMessage} />
}

export function PageError({ error, onRetry, crumbs = [], lockMessage }) {
  const back = <Button to="/chuong-trinh" variant="secondary"><ArrowLeft size={17} aria-hidden="true" /> Về chương trình học</Button>
  const view = {
    UNIT_LOCKED: [LockKeyhole, 'Nội dung này chưa được mở khóa', lockMessage ?? 'Hoàn thành Unit trước để mở nội dung này.', back],
    UNIT_NOT_PUBLISHED: [Clock3, 'Nội dung sắp có', 'Bài này chưa được phát hành. Em học các bài khác trước nhé.', back],
  }[error.code] ?? (error.status === 404 || error.code === 'INVALID_ID'
    ? [FileQuestion, 'Không tìm thấy nội dung', 'Nội dung này không có hoặc đã thay đổi.', back]
    : [CloudOff, 'Chưa tải được nội dung', error.message, <Button onClick={onRetry}><RotateCcw size={17} aria-hidden="true" /> Thử lại</Button>])
  const [icon, title, description, action] = view
  usePage(title, [...crumbs, { label: title }])
  return <EmptyState page icon={icon} title={title} description={description} action={action} />
}

// Một phần phụ của trang tải lỗi, phần còn lại vẫn dùng được.
export function PartState({ request }) {
  if (!request.error) return <LoadingState />
  return <Alert type="error">{request.error.message}{' '}
    <Button variant="secondary" onClick={request.reload}><RotateCcw size={16} aria-hidden="true" /> Thử lại</Button></Alert>
}
