import { useEffect, useState } from 'react'
import { ArrowDown, ArrowRight, AudioLines, BookOpen, Check, ChevronDown, Compass, Headphones, Languages, Layers3, ListChecks, Menu, MessageCircle, NotebookPen, PenLine, Sparkles, Target, X } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router'
import { Brand, Button, StatusBadge, UnitCover } from './components'
import { units } from './catalog'
import { dashboardPath, loginPath, registerPath } from './demo-auth'
import { useDemoSession } from './session'

const sections = [
  ['gioi-thieu', 'Giới thiệu'],
  ['chuong-trinh', 'Chương trình'],
  ['lo-trinh', 'Lộ trình học'],
]

function SectionLinks({ onClick }) {
  return sections.map(([id, label]) => <Link to={`/#${id}`} key={id} onClick={onClick}>{label}</Link>)
}

function PublicHeader({ signedIn }) {
  const [open, setOpen] = useState(false)
  const start = signedIn ? dashboardPath : registerPath
  return <header className="public-header">
    <div className="public-wrap public-header-row">
      <Brand onClick={() => setOpen(false)} />
      <nav className="public-nav" aria-label="Điều hướng trang giới thiệu"><SectionLinks /></nav>
      <div className="public-header-actions">
        {!signedIn && <Button to={loginPath} variant="secondary" className="public-login">Đăng nhập</Button>}
        <Button to={start} className="public-start">{signedIn ? 'Vào học' : 'Bắt đầu học'}</Button>
        <button className="icon-button public-menu-toggle" type="button" aria-label={open ? 'Đóng menu' : 'Mở menu'} aria-expanded={open} aria-controls="public-mobile-navigation"
          onClick={() => setOpen(!open)} onKeyDown={event => { if (event.key === 'Escape') setOpen(false) }}>{open ? <X size={22} /> : <Menu size={22} />}</button>
      </div>
      <nav id="public-mobile-navigation" className="public-mobile-nav" aria-label="Điều hướng trên thiết bị di động" hidden={!open}
        onKeyDown={event => { if (event.key === 'Escape') { setOpen(false); event.currentTarget.parentElement.querySelector('.public-menu-toggle')?.focus() } }}>
        <SectionLinks onClick={() => setOpen(false)} />
      </nav>
    </div>
  </header>
}

export function PublicLayout() {
  const { session } = useDemoSession()
  const { pathname, hash, key } = useLocation()
  useEffect(() => {
    const destination = hash && document.getElementById(hash.slice(1))
    if (destination) destination.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash, key])
  return <div className="public-shell">
    <a className="skip-link" href="#public-main">Đến nội dung chính</a>
    <PublicHeader key={pathname} signedIn={Boolean(session)} />
    <main className="public-main" id="public-main" tabIndex={-1}><Outlet /></main>
    <footer className="public-footer">
      <div className="public-wrap public-footer-row">
        <div><Brand /><p>Không gian tự học tiếng Anh dành cho học sinh lớp 6.</p></div>
        <nav aria-label="Liên kết cuối trang"><SectionLinks /></nav>
      </div>
      <div className="public-wrap public-footer-end"><span>English 6 – Learn &amp; Grow</span><span>Bản thử nghiệm học tập · Global Success 6</span></div>
    </footer>
  </div>
}

const benefits = [
  [Compass, 'blue', 'Học theo nhịp của em', 'Chia bài học thành từng bước nhỏ. Em có thể dừng lại, ôn tập và quay lại khi sẵn sàng.'],
  [ListChecks, 'green', 'Luyện tập có phản hồi', 'Nộp bài xong, em biết câu nào đúng, câu nào chưa đúng và xem được đáp án.'],
  [Target, 'amber', 'Thấy mình tiến bộ', 'Theo dõi bài đã hoàn thành và xem lại điểm của những lượt đã nộp.'],
]

const skills = [
  [Languages, 'Từ vựng', 'Tra từ, phiên âm và nghĩa theo từng chủ đề.'],
  [NotebookPen, 'Ngữ pháp', 'Hiểu cấu trúc qua những câu quen thuộc.'],
  [AudioLines, 'Phát âm', 'Học quy tắc phát âm và tập đọc to các từ.'],
  [Headphones, 'Nghe', 'Làm quen với bài hội thoại. Âm thanh sẽ được thêm dần.'],
  [MessageCircle, 'Nói', 'Đọc thành tiếng và tập nói theo câu mẫu.'],
  [BookOpen, 'Đọc', 'Đọc bài ngắn và trả lời câu hỏi.'],
  [PenLine, 'Viết', 'Tập đặt câu với từ mới và mẫu câu đã học.'],
]

const steps = [
  ['Bắt đầu từ Unit 1', 'Đọc bài hội thoại và làm quen với từ mới của chủ đề đầu tiên.'],
  ['Học và luyện tập', 'Ôn ngữ pháp, trả lời câu hỏi, nộp bài rồi xem lại đáp án.'],
  ['Mở khóa chủ đề tiếp theo', 'Hoàn thành các hoạt động bắt buộc để mở chủ đề tiếp theo, hoặc quay lại ôn khi cần.'],
]

function PublicHeading({ tag, title, description, id }) {
  return <div className="public-section-heading">
    <span className="eyebrow public-eyebrow">{tag}</span>
    <h2 id={id}>{title}</h2>
    {description && <p>{description}</p>}
  </div>
}

export function Landing() {
  const { session } = useDemoSession()
  const [expanded, setExpanded] = useState(false)
  const start = session ? dashboardPath : registerPath
  // Quay lại từ trang khác thì tab còn giữ tiêu đề của trang đó.
  useEffect(() => { document.title = 'English 6 – Learn & Grow' }, [])
  return <>
    <section className="public-hero" aria-labelledby="landing-title">
      <div className="public-wrap public-hero-grid">
        <div className="public-hero-copy">
          <span className="welcome-pill"><Sparkles size={15} aria-hidden="true" /> TIẾNG ANH 6 · GLOBAL SUCCESS</span>
          <h1 id="landing-title">Học tiếng Anh lớp 6 <span>dễ dàng mỗi ngày</span></h1>
          <p>Tự học theo chương trình <strong>Global Success 6</strong> với các chủ đề gần gũi, bài tập ngắn và lộ trình rõ ràng. Mỗi ngày một chút, em sẽ thấy mình tiến bộ!</p>
          <div className="public-hero-actions">
            <Button to={start}>{session ? 'Tiếp tục học' : 'Bắt đầu học'} <ArrowRight size={19} aria-hidden="true" /></Button>
            <Button variant="secondary" to="/#chuong-trinh">Xem chương trình <ArrowDown size={17} aria-hidden="true" /></Button>
            {!session && <Link className="text-arrow" to={loginPath}>Dùng thử với dữ liệu mẫu <ArrowRight size={16} aria-hidden="true" /></Link>}
          </div>
          <ul className="hero-highlights"><li><Check size={16} /> 12 chủ đề</li><li><Check size={16} /> Tự học theo nhịp riêng</li></ul>
        </div>
        <div className="public-art">
          <img src="/study-welcome.webp" width="1000" height="750" alt="Bạn học sinh mở sách bên chồng sách và chiếc máy bay giấy" fetchPriority="high" />
          <div className="art-note"><span className="tile-icon tile-icon--blue"><BookOpen size={19} /></span><span><strong>Góc học tập của em</strong><small>Mỗi ngày một chút!</small></span></div>
        </div>
      </div>
    </section>

    <section className="public-section benefits-section" id="gioi-thieu" aria-labelledby="benefits-title">
      <div className="public-wrap">
        <PublicHeading tag="THÓI QUEN TỐT" id="benefits-title" title="Học chủ động, tiến bộ mỗi ngày" description="Những bài học vừa sức giúp em tự tin hơn khi dùng tiếng Anh." />
        <div className="benefit-grid">{benefits.map(([Icon, tone, title, text]) => <article className="surface benefit-card" key={title}>
          <span className={`tile-icon tile-icon--${tone}`}><Icon size={23} strokeWidth={1.85} /></span><h3>{title}</h3><p>{text}</p>
        </article>)}</div>
      </div>
    </section>

    <section className="public-section curriculum-section" id="chuong-trinh" aria-labelledby="curriculum-title">
      <div className="public-wrap">
        <PublicHeading tag="CHƯƠNG TRÌNH GLOBAL SUCCESS 6" id="curriculum-title" title="12 chủ đề, từ những điều gần gũi" description="Từ trường học, gia đình và bạn bè đến những thành phố, kỳ quan và ngôi nhà tương lai." />
        <div className="unit-grid public-unit-grid" id="curriculum-preview">{units.slice(0, expanded ? units.length : 3).map(unit => <article className="unit-card public-unit-card" key={unit.id}>
          <UnitCover unit={unit} />
          <div className="unit-card-body"><div className="unit-meta"><span className="unit-number">UNIT {String(unit.id).padStart(2, '0')}</span>{!unit.published && <StatusBadge status="upcoming" />}</div><h3 lang="en">{unit.title}</h3><p>{unit.translation}</p></div>
        </article>)}</div>
        <div className="curriculum-more"><Button variant="secondary" aria-expanded={expanded} aria-controls="curriculum-preview" onClick={() => setExpanded(!expanded)}>{expanded ? 'Thu gọn chủ đề' : 'Xem cả 12 chủ đề'} <ChevronDown className={expanded ? 'is-up' : ''} size={18} /></Button></div>
      </div>
    </section>

    <section className="public-section skills-section" aria-labelledby="skills-title">
      <div className="public-wrap">
        <PublicHeading tag="NỘI DUNG LUYỆN TẬP" id="skills-title" title="Tiếng Anh không chỉ là học từ mới" description="Làm quen với ngôn ngữ qua các bài học, câu ví dụ và hoạt động tự luyện." />
        <ul className="skills-grid">{skills.map(([Icon, title, description]) => <li className="surface skill-card" key={title}>
          <span className="tile-icon tile-icon--blue"><Icon size={20} /></span><div><h3>{title}</h3><p>{description}</p></div>
        </li>)}</ul>
      </div>
    </section>

    <section className="public-section journey-section" id="lo-trinh" aria-labelledby="journey-title">
      <div className="public-wrap">
        <PublicHeading tag="LỘ TRÌNH HỌC" id="journey-title" title="Từng bước đến chủ đề tiếp theo" description="Em sẽ biết nên học gì trước và khi nào sẵn sàng để đi tiếp." />
        <ol className="journey-grid">{steps.map(([title, text], i) => <li key={title}>
          <span className="journey-number">{i + 1}</span><h3>{title}</h3><p>{text}</p>
        </li>)}</ol>
        <div className="start-banner">
          <div><span className="start-banner-icon"><Layers3 size={22} /></span><div><h2>Sẵn sàng cho bài học đầu tiên?</h2><p>Khám phá Unit 1 – <span lang="en">My New School</span> ngay hôm nay.</p></div></div>
          <Button to={start} variant="white">{session ? 'Vào học' : 'Bắt đầu học'} <ArrowRight size={18} /></Button>
        </div>
      </div>
    </section>
  </>
}
