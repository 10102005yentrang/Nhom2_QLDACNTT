import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ConfirmationModal } from './components'
import { loginPath } from './demo-auth'
import { useDemoSession } from './session'

// Đăng xuất và các hộp thoại khi chưa đăng xuất được. Trả { start, busy, label, dialog }.
export function useLogout() {
  const { logout } = useDemoSession()
  const navigate = useNavigate()
  const [problem, setProblem] = useState(null) // unsaved | failed
  const [busy, setBusy] = useState(false)

  async function run(force) {
    setBusy(true)
    setProblem(null)
    try {
      if (await logout({ force })) return navigate(loginPath, { replace: true })
      setProblem('unsaved')
    } catch { setProblem('failed') }
    setBusy(false)
  }

  const dialog = problem && <ConfirmationModal
    title={problem === 'unsaved' ? 'Bài của em chưa lưu được' : 'Chưa đăng xuất được'}
    description={problem === 'unsaved' ? 'Nếu đăng xuất bây giờ, phần vừa làm sẽ mất. Em nên ở lại, kiểm tra mạng rồi thử lưu lại.'
      : 'Tài khoản của em vẫn đang mở trên máy này. Em kiểm tra mạng rồi thử lại nhé.'}
    cancelLabel="Ở lại" confirmLabel={problem === 'unsaved' ? 'Vẫn đăng xuất' : 'Thử lại'} confirmVariant={problem === 'unsaved' ? 'danger' : 'primary'}
    onCancel={() => setProblem(null)} onConfirm={() => run(problem === 'unsaved')} />
  return { start: () => run(false), busy, label: busy ? 'Đang đăng xuất…' : 'Đăng xuất', dialog }
}
