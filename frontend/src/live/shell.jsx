import { useMemo, useState } from 'react'
import { ChevronDown, X } from 'lucide-react'
import { Link } from 'react-router'
import { Alert, Avatar, Breadcrumb } from '../components'
import { dashboardPath } from '../demo-auth'
import { CrumbContext } from '../page'
import { useDemoSession } from '../session'
import './live.css'

// Khung trang của học sinh đăng nhập bằng tài khoản thật: như bản mẫu, nhưng đường dẫn đầu trang
// do từng trang khai báo, vì tên Unit và bài học chỉ có sau khi tải.
export function LiveFrame({ Shell }) {
  const { session, switched, closeSwitchedNotice } = useDemoSession()
  const [crumbs, setCrumbs] = useState([])
  const items = useMemo(() => [{ label: 'Không gian học tập', to: dashboardPath }, ...crumbs], [crumbs])
  return <CrumbContext value={setCrumbs}>
    <Shell breadcrumb={<Breadcrumb items={items} />} actions={
      <Link className="profile-link" to="/tai-khoan" aria-label={`Tài khoản của ${session.name} Học sinh lớp 6`}>
        <Avatar /><span><strong>{session.name}</strong> <small>Học sinh lớp 6</small></span>
        <ChevronDown size={15} className="profile-chevron" aria-hidden="true" />
      </Link>}
      notice={switched && <div className="page-notice"><Alert type="error"><span>Máy này vừa đăng nhập tài khoản khác. Trang đã chuyển sang tài khoản của <strong>{session.name}</strong>. Không phải em thì em đăng xuất nhé.</span>
        <button type="button" className="icon-button" aria-label="Đóng thông báo" onClick={closeSwitchedNotice}><X size={18} aria-hidden="true" /></button></Alert></div>} />
  </CrumbContext>
}
