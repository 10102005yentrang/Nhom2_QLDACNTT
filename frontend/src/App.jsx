import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Bell, BookOpen, ChartNoAxesColumnIncreasing, ChevronDown, ClipboardList, CloudOff, FlaskConical, GraduationCap, House, Languages, Link2, LogOut, Menu, RotateCcw, Sparkles, UserRound, X } from 'lucide-react'
import { createBrowserRouter, Link, Navigate, NavLink, Outlet, RouterProvider, useLocation, useNavigationType } from 'react-router'
import { Avatar, Brand, Breadcrumb, Button, EmptyState, LoadingState, stopPlayback } from './components'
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
import { useLogout } from './logout'
import { usePageTitle } from './page'
import { appText, connectApp, isApp } from './platform'
import { Landing, PublicLayout } from './welcome'
import { Login, Registration } from './auth-pages'
import { LiveFrame } from './live/shell'
import { LiveHome } from './live/home'
import { LiveCatalog } from './live/catalog'
import { LiveUnit } from './live/unit'
import { LiveLesson } from './live/lesson'
import { LiveProgress } from './live/progress'
import { LiveAttempt, LiveHistory } from './live/history'
import { LiveVocabulary } from './live/vocabulary'
import { LiveAccount } from './live/account'

// Học sinh đăng nhập thật dùng trang gọi API (thư mục live); tài khoản mẫu giữ trang Figma.
const byAccount = (Sample, Live) => function Page() {
  return useDemoSession().session?.server ? <Live /> : <Sample />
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
  const logout = useLogout()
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
      <button className="nav-item nav-signout" type="button" disabled={logout.busy} onClick={logout.start}>
        <LogOut size={20} strokeWidth={1.85} aria-hidden="true" /> {logout.label}
      </button>
      {logout.dialog}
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

function Header({ open, toggle, menuButton, breadcrumb, actions }) {
  return <header className="topbar">
    <div className="topbar-inner">
      <div className="header-left">
        <button className="icon-button menu-toggle" ref={menuButton} type="button" onClick={toggle} aria-label={open ? 'Đóng menu' : 'Mở menu'} aria-controls="student-sidebar" aria-expanded={open}>{open ? <X size={23} /> : <Menu size={23} />}</button>
        {breadcrumb}
      </div>
      <div className="header-actions">{actions}</div>
    </div>
  </header>
}

function SampleBreadcrumb() {
  const location = useLocation()
  const student = useStudent()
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
  usePageTitle(crumbs.at(-1).label)
  return <Breadcrumb items={crumbs} />
}

function SampleActions() {
  const { profile, seenNotice, markNotice } = useStudent()
  const [noticeOpen, setNoticeOpen] = useState(false)
  const notice = useRef(null)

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

  return <>
        <div ref={notice} className="notice-wrap">
          <button type="button" className="icon-button notification-button" aria-label="Thông báo" aria-expanded={noticeOpen} aria-controls={noticeOpen ? 'student-notice' : undefined} onClick={() => { setNoticeOpen(!noticeOpen); if (!noticeOpen) markNotice() }}>
            <Bell size={21} strokeWidth={1.8} />{!seenNotice && profile.reminders && <span className="notification-dot" />}
          </button>
          {noticeOpen && <section className="notification-popover surface" id="student-notice"><h2>Thông báo</h2>
            {profile.reminders ? <><p>Mục tiêu của em là học {profile.goal} phút mỗi ngày. Cùng luyện tập một chút nhé!</p><Link to="/chuong-trinh" onClick={() => setNoticeOpen(false)}>Xem chương trình học</Link></> : <p>Em đã tắt lời nhắc học tập.</p>}
          </section>}
        </div>
        <span className="header-divider" />
        <Link className="profile-link" to="/tai-khoan" aria-label={`Tài khoản của ${profile.name} Học sinh lớp 6`}><Avatar /><span><strong>{profile.name}</strong> <small>Học sinh lớp 6</small></span><ChevronDown size={15} className="profile-chevron" aria-hidden="true" /></Link>
  </>
}

function SampleFrame() {
  const { pathname } = useLocation()
  return <Shell breadcrumb={<SampleBreadcrumb />} actions={<SampleActions key={pathname} />}
    notice={<p className="sample-banner"><FlaskConical size={16} aria-hidden="true" /> <span>{appText('Em đang dùng tài khoản mẫu. Tiến độ chỉ lưu ở trình duyệt này, không lưu vào tài khoản thật.')}</span> <Link to={registerPath}>Đăng ký</Link></p>} />
}

// Mở trang mới thì về đầu trang; bấm Back hay Forward thì về đúng chỗ đang đọc lúc rời đi. Trang nào
// cũng tải dữ liệu rồi mới đủ dài, nên việc trả lại chỗ cũ phải chờ, trình duyệt không tự làm được.
const RESTORE_LIMIT_MS = 5000
function useScrollPlace() {
  const { key, pathname, search, hash } = useLocation()
  const goingBack = useNavigationType() === 'POP'
  const places = useRef(new Map())
  const lastPath = useRef(null)
  const place = key + pathname + search + hash

  useEffect(() => {
    history.scrollRestoration = 'manual'
    return () => { history.scrollRestoration = 'auto' }
  }, [])

  useLayoutEffect(() => {
    const saved = goingBack ? places.current.get(place) : undefined
    const newPage = lastPath.current !== pathname
    lastPath.current = pathname
    let waiting = false
    const remember = () => { if (!waiting) places.current.set(place, window.scrollY) }
    window.addEventListener('scroll', remember, { passive: true })
    if (!saved) {
      if (newPage || saved === 0) window.scrollTo(0, 0)
      remember()
      return () => window.removeEventListener('scroll', remember)
    }

    waiting = true
    const resize = new ResizeObserver(() => {
      if (document.documentElement.scrollHeight - window.innerHeight < saved) return
      stop()
      window.scrollTo(0, saved)
    })
    // Em đã tự cuộn hay bấm trong lúc chờ thì thôi, không kéo em đi chỗ khác.
    const signals = ['wheel', 'touchstart', 'pointerdown', 'keydown']
    const timer = setTimeout(stop, RESTORE_LIMIT_MS)
    function stop() {
      waiting = false
      clearTimeout(timer)
      resize.disconnect()
      signals.forEach(name => window.removeEventListener(name, stop))
    }
    signals.forEach(name => window.addEventListener(name, stop, { passive: true }))
    resize.observe(document.body)
    return () => {
      stop()
      window.removeEventListener('scroll', remember)
    }
  }, [place, goingBack, pathname])
}

function Shell({ breadcrumb, actions, notice }) {
  const [open, setOpen] = useState(false)
  useScrollPlace()
  const menuButton = useRef(null)
  const closeButton = useRef(null)
  const closeMenu = () => {
    setOpen(false)
    requestAnimationFrame(() => menuButton.current?.focus())
  }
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
      <Header breadcrumb={breadcrumb} actions={actions} open={open} toggle={() => setOpen(true)} menuButton={menuButton} />
      {notice}
      <main className="page-container" id="main-content" tabIndex={-1}><Outlet /></main>
    </div>
  </div>
}

export function NotFound() {
  usePageTitle('Không tìm thấy trang')
  return <EmptyState page icon={Link2} title="Không tìm thấy trang" description="Đường dẫn này có thể không tồn tại hoặc đã thay đổi." action={<Button to="/">Về trang chủ</Button>} />
}

// Chưa biết ai đang học: đang hỏi máy chủ, hoặc chưa hỏi được.
function SessionPending() {
  const { status, recheck } = useDemoSession()
  if (status === 'checking') return <LoadingState />
  return <EmptyState page icon={CloudOff} title="Chưa kết nối được" description="Em kiểm tra mạng rồi thử lại nhé."
    action={<Button onClick={recheck}><RotateCcw size={17} aria-hidden="true" /> Thử lại</Button>} />
}

// App luôn mở ở "/": đã đăng nhập thì vào học luôn, không qua trang giới thiệu.
function AppPublicLayout() {
  const { status, session } = useDemoSession()
  const { pathname } = useLocation()
  if (pathname === '/' && status !== 'ready') return <SessionPending />
  if (pathname === '/' && session) return <Navigate to={dashboardPath} replace />
  return <PublicLayout />
}

function ProtectedWorkspace() {
  const { status, session, reason } = useDemoSession()
  const { pathname, search } = useLocation()
  if (status !== 'ready') return <SessionPending />
  // Tự đăng xuất thì không nhớ trang cũ: người dùng máy tiếp theo có thể là em khác.
  if (!session) return <Navigate to={loginPath} replace state={reason === 'signedOut' ? null : { signInRequired: true, expired: reason === 'expired', from: pathname + search }} />
  if (session.server) return <LiveFrame key={session.id} Shell={Shell} />
  return <StudentProvider key={session.id} account={session}><SampleFrame /></StudentProvider>
}

const router = createBrowserRouter([{
  path: '/',
  HydrateFallback: LoadingState,
  children: [
    { Component: isApp ? AppPublicLayout : PublicLayout, children: [
      { index: true, Component: Landing },
      { path: loginPath, Component: Login },
      { path: registerPath, Component: Registration },
      { path: '*', Component: NotFound },
    ] },
    { Component: ProtectedWorkspace, children: [
      { path: dashboardPath, Component: byAccount(Home, LiveHome) },
      { path: 'chuong-trinh', Component: byAccount(Catalog, LiveCatalog) },
      { path: 'chuong-trinh/on-tap/:reviewId', Component: byAccount(Review, NotFound) },
      { path: 'chuong-trinh/:unitId', Component: byAccount(Unit, LiveUnit) },
      { path: 'chuong-trinh/:unitId/:lessonId', Component: byAccount(Lesson, LiveLesson) },
      { path: 'tien-do', Component: byAccount(Progress, LiveProgress) },
      { path: 'lich-su', Component: byAccount(History, LiveHistory) },
      { path: 'lich-su/:attemptId', Component: byAccount(Result, LiveAttempt) },
      { path: 'tu-vung', Component: byAccount(Vocabulary, LiveVocabulary) },
      { path: 'tai-khoan', Component: byAccount(Account, LiveAccount) },
    ] },
  ],
}])

export default function App() {
  useEffect(() => { connectApp(router, stopPlayback) }, [])
  return <DemoSessionProvider><RouterProvider router={router} /></DemoSessionProvider>
}
