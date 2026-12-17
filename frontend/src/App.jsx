import { useEffect, useRef, useState } from 'react'
import { Bell, BookOpen, ChartNoAxesColumnIncreasing, ChevronDown, ClipboardList, GraduationCap, House, Languages, Link2, LogOut, Menu, Sparkles, UserRound, X } from 'lucide-react'
import { createBrowserRouter, Link, Navigate, NavLink, Outlet, RouterProvider, useLocation, useNavigate } from 'react-router'
import { Avatar, Brand, Breadcrumb, Button, EmptyState, LoadingState } from './components'
import { Home } from './dashboard'
import Progress from './progress-page'
import { Catalog } from './curriculum'
import { Review } from './review'
import { Account, History, Vocabulary } from './library'
import { Lesson, Result, Unit } from './learn'
import { units } from './catalog'
import { canAccess, getUnitStatus } from './learning'
import { StudentProvider, useStudent } from './store'
import { dashboardPath, loginPath, registerPath } from './demo-auth'
import { DemoSessionProvider, useDemoSession } from './session'
import { Landing, PublicLayout } from './welcome'
import { Login, Registration } from './auth-pages'
import { AdminHome, ParentHome, RoleLayout, TeacherHome } from './role-pages'
import { SchoolCatalog, SchoolHistory, SchoolHome, SchoolProgress, SchoolUnit } from './school'

// A student signed in on the app server gets the server-fed page; the sample account keeps the Figma one.
const byAccount = (Sample, School) => function Page() {
  return useDemoSession().session?.server ? <School /> : <Sample />
}

const navigation = [
  { label: 'Trang chủ', to: dashboardPath, icon: House },
  { label: 'Chương trình học', to: '/chuong-trinh', icon: BookOpen },
  { label: 'Tiến độ học tập', to: '/tien-do', icon: ChartNoAxesColumnIncreasing },
  { label: 'Lịch sử làm bài', to: '/lich-su', icon: ClipboardList },
  { label: 'Từ vựng', to: '/tu-vung', icon: Languages },
  { label: 'Tài khoản', to: '/tai-khoan', icon: UserRound },
]

function NavItem({ item: { label, to, icon: Icon }, onNavigate }) {
  return <NavLink className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''}`} to={to} end={to === dashboardPath} onClick={onNavigate}>
    <Icon size={20} strokeWidth={1.85} aria-hidden="true" /><span>{label}</span>
  </NavLink>
}

function Sidebar({ open, close, closeButton }) {
  const { logout } = useDemoSession()
  const navigate = useNavigate()
  return <aside className={`sidebar ${open ? 'sidebar--open' : ''}`} id="student-sidebar">
    <div className="sidebar-top">
      <Brand to={dashboardPath} onClick={close} />
      <button className="icon-button sidebar-close" ref={closeButton} type="button" onClick={close} aria-label="Đóng menu"><X size={21} /></button>
    </div>
    <nav className="nav" aria-label="Điều hướng chính">
      <p className="nav-label">HỌC TẬP</p>
      {navigation.slice(0, 5).map(item => <NavItem item={item} key={item.to} onNavigate={close} />)}
      <p className="nav-label nav-label--personal">CÁ NHÂN</p>
      <NavItem item={navigation[5]} onNavigate={close} />
      <button className="nav-item nav-signout" type="button" onClick={() => { logout(); navigate(loginPath, { replace: true }) }}>
        <LogOut size={20} strokeWidth={1.85} aria-hidden="true" /> Đăng xuất
      </button>
    </nav>
    <div className="sidebar-bottom">
      <div className="sidebar-tip">
        <span className="tip-icon"><Sparkles size={17} aria-hidden="true" /></span>
        <strong>Mỗi ngày một chút!</strong>
        <p>Kiên trì học tiếng Anh để tiến bộ mỗi ngày nhé.</p>
      </div>
      <span className="sidebar-caption"><GraduationCap size={15} aria-hidden="true" /> English 6 · Global Success</span>
    </div>
  </aside>
}

function Header({ location, open, toggle, menuButton }) {
  const student = useStudent()
  const { profile, seenNotice, markNotice } = student
  const [noticeOpen, setNoticeOpen] = useState(false)
  const notice = useRef(null)
  const [section, id, lesson] = location.pathname.split('/').filter(Boolean)
  const current = navigation.find(item => item.to === `/${section || ''}`)
  const unit = section === 'chuong-trinh' && units.find(item => item.id === Number(id))
  const unitOpen = unit && canAccess(getUnitStatus(unit, student))
  const crumbs = [{ label: 'Không gian học tập', to: dashboardPath }]
  const sectionLink = section === 'lich-su' && typeof location.state?.historySearch === 'string'
    ? { pathname: '/lich-su', search: location.state.historySearch } : current?.to
  crumbs.push({ label: current?.label || 'Không tìm thấy', ...(id && sectionLink ? { to: sectionLink } : {}) })
  if (unit) crumbs.push({ label: `Unit ${id}`, ...(lesson && unitOpen ? { to: `/chuong-trinh/${id}` } : {}) })
  if (unitOpen && lesson) crumbs.push({ label: unit.lessons.find(item => item.id === lesson)?.title || 'Bài học' })
  if (section === 'chuong-trinh' && id === 'on-tap' && lesson) crumbs.push({ label: `Review ${lesson}` })
  if (section === 'lich-su' && id) crumbs.push({ label: 'Kết quả' })

  useEffect(() => {
    if (!noticeOpen) return
    const outside = event => { if (!notice.current?.contains(event.target)) setNoticeOpen(false) }
    const escape = event => {
      if (event.key === 'Escape') {
        setNoticeOpen(false)
        notice.current?.querySelector('button')?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [noticeOpen])

  return <header className="topbar">
    <div className="topbar-inner">
      <div className="header-left">
        <button className="icon-button menu-toggle" ref={menuButton} type="button" onClick={toggle} aria-label={open ? 'Đóng menu' : 'Mở menu'} aria-controls="student-sidebar" aria-expanded={open}>{open ? <X size={23} /> : <Menu size={23} />}</button>
        <Breadcrumb items={crumbs} />
      </div>
      <div className="header-actions">
        <div ref={notice} className="notice-wrap">
          <button type="button" className="icon-button notification-button" aria-label="Thông báo" aria-expanded={noticeOpen} aria-controls={noticeOpen ? 'student-notice' : undefined} onClick={() => { setNoticeOpen(!noticeOpen); if (!noticeOpen) markNotice() }}>
            <Bell size={21} strokeWidth={1.8} />{!seenNotice && profile.reminders && <span className="notification-dot" />}
          </button>
          {noticeOpen && <section className="notification-popover surface" id="student-notice"><h2>Thông báo</h2>
            {profile.reminders ? <><p>Mục tiêu của em là học {profile.goal} phút mỗi ngày. Cùng luyện tập một chút nhé!</p><Link to="/chuong-trinh" onClick={() => setNoticeOpen(false)}>Xem chương trình học</Link></> : <p>Em đã tắt lời nhắc học tập.</p>}
          </section>}
        </div>
        <span className="header-divider" />
        <Link className="profile-link" to="/tai-khoan" aria-label={`Tài khoản của ${profile.name}`}><Avatar /><span><strong>{profile.name}</strong><small>Học sinh lớp 6</small></span><ChevronDown size={15} className="profile-chevron" aria-hidden="true" /></Link>
      </div>
    </div>
  </header>
}

function Shell() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const menuButton = useRef(null)
  const closeButton = useRef(null)
  const closeMenu = () => {
    setOpen(false)
    requestAnimationFrame(() => menuButton.current?.focus())
  }
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])
  useEffect(() => {
    if (!open) return
    closeButton.current?.focus()
    const desktop = window.matchMedia('(width > 1010px)')
    const resize = event => { if (event.matches) setOpen(false) }
    const escape = event => { if (event.key === 'Escape') closeMenu() }
    desktop.addEventListener('change', resize)
    document.addEventListener('keydown', escape)
    return () => {
      desktop.removeEventListener('change', resize)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return <div className="app-shell">
    <Sidebar open={open} close={open ? closeMenu : undefined} closeButton={closeButton} />
    {open && <button className="nav-scrim" type="button" tabIndex={-1} onClick={closeMenu} aria-label="Đóng menu" />}
    <div className="app-main" inert={open}>
      <a className="skip-link" href="#main-content">Đến nội dung chính</a>
      <Header key={location.pathname} location={location} open={open} toggle={() => setOpen(true)} menuButton={menuButton} />
      <main className="page-container" id="main-content" tabIndex={-1}><Outlet /></main>
    </div>
  </div>
}

export function NotFound() {
  return <EmptyState page icon={Link2} title="Không tìm thấy trang" description="Đường dẫn này có thể không tồn tại hoặc đã thay đổi." action={<Button to="/">Về trang chủ</Button>} />
}

function ProtectedWorkspace() {
  const { session } = useDemoSession()
  if (!session) return <Navigate to={loginPath} replace state={{ signInRequired: true }} />
  return <StudentProvider key={session.id} account={session}><Shell /></StudentProvider>
}

const router = createBrowserRouter([{
  path: '/',
  HydrateFallback: LoadingState,
  children: [
    { Component: PublicLayout, children: [
      { index: true, Component: Landing },
      { path: loginPath, Component: Login },
      { path: registerPath, Component: Registration },
      { path: '*', Component: NotFound },
    ] },
    { Component: RoleLayout, children: [
      { path: 'giao-vien', Component: TeacherHome },
      { path: 'phu-huynh', Component: ParentHome },
      { path: 'quan-tri', Component: AdminHome },
    ] },
    { Component: ProtectedWorkspace, children: [
      { path: dashboardPath, Component: byAccount(Home, SchoolHome) },
      { path: 'chuong-trinh', Component: byAccount(Catalog, SchoolCatalog) },
      { path: 'chuong-trinh/on-tap/:reviewId', Component: Review },
      { path: 'chuong-trinh/:unitId', Component: byAccount(Unit, SchoolUnit) },
      { path: 'chuong-trinh/:unitId/:lessonId', Component: Lesson },
      { path: 'tien-do', Component: byAccount(Progress, SchoolProgress) },
      { path: 'lich-su', Component: byAccount(History, SchoolHistory) },
      { path: 'lich-su/:attemptId', Component: Result },
      { path: 'tu-vung', Component: Vocabulary },
      { path: 'tai-khoan', Component: Account },
    ] },
  ],
}])

export default function App() {
  return <DemoSessionProvider><RouterProvider router={router} /></DemoSessionProvider>
}
