// Phần chỉ có trong app Android (platform.js), với Capacitor giả. Lớp mạng giả trả đúng dạng của
// HttpRequestHandler.java: JSON đã đọc thành đối tượng, Set-Cookie nằm trong headers.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen } from '@testing-library/react'
import { button, h1, ids, lessonUrl, livePage, liveServer, openActivity, openPage, press, skip, until, wait } from './live.test.helper'

type Json = any
const SERVER = 'https://hoc.example.vn'
const native = vi.hoisted(() => ({
  loaded: [] as string[],
  request: vi.fn(),
  minimizeApp: vi.fn(),
  exitApp: vi.fn(),
  hide: vi.fn(),
  listeners: {} as Record<string, () => void>,
}))
vi.mock('@capacitor/core', () => { native.loaded.push('core'); return { CapacitorHttp: { request: native.request } } })
vi.mock('@capacitor/app', () => {
  native.loaded.push('app')
  return { App: { minimizeApp: native.minimizeApp, exitApp: native.exitApp, addListener: (name: string, run: () => void) => { native.listeners[name] = run } } }
})
vi.mock('@capacitor/splash-screen', () => { native.loaded.push('splash'); return { SplashScreen: { hide: native.hide } } })

livePage()
beforeEach(() => {
  native.loaded.length = 0
  native.listeners = {}
  for (const spy of [native.request, native.minimizeApp, native.exitApp, native.hide]) spy.mockReset()
  vi.resetModules()
})
afterEach(() => vi.unstubAllEnvs())

const asApp = () => {
  vi.stubEnv('MODE', 'app')
  vi.stubEnv('APP_SERVER_URL', SERVER)
}
const reply = (status: number, data: Json = '', headers: Record<string, string> = {}) => ({ status, data, headers, url: SERVER })
const quietRouter = () => ({ state: { location: { pathname: '/' } }, navigate: vi.fn() })

describe('bản web', () => {
  it('apiFetch là fetch với đúng các tham số, không nạp Capacitor', async () => {
    const answer = new Response('{}')
    const fetch = vi.fn(async (..._args: Json[]) => answer)
    vi.stubGlobal('fetch', fetch)
    const { apiFetch, isApp } = await import('./platform')
    const options = { method: 'PUT', keepalive: true, signal: AbortSignal.timeout(1000) } as Json
    expect(isApp).toBe(false)
    expect(await apiFetch('/api/units', options)).toBe(answer)
    expect(fetch.mock.calls).toEqual([['/api/units', options]])
    expect(fetch.mock.calls[0][1]).toBe(options)
    expect(native.loaded).toEqual([])
  })

  it('mediaUrl và appText trả nguyên', async () => {
    const { appText, mediaUrl } = await import('./platform')
    for (const value of ['/api/trial-media/a.mp3', 'https://cdn.example.vn/a.mp3']) expect(mediaUrl(value)).toBe(value)
    expect(appText('Trang web này lưu trên trình duyệt trong tab này')).toBe('Trang web này lưu trên trình duyệt trong tab này')
  })

  it('connectApp không làm gì: âm thanh vẫn phát khi chuyển sang tab khác', async () => {
    const { connectApp } = await import('./platform')
    const stopPlayback = vi.fn()
    await connectApp(quietRouter() as Json, stopPlayback)
    setVisibility('hidden')
    expect([native.loaded, native.listeners, stopPlayback.mock.calls]).toEqual([[], {}, []])
  })
})

// App luôn mở ở "/". Bản web thì "/" luôn là trang giới thiệu.
const landing = () => screen.queryByRole('heading', { level: 1, name: /Học tiếng Anh lớp 6/ })
it('bản web: đã đăng nhập vẫn xem được trang giới thiệu', async () => {
  const server = liveServer()
  await openPage('/')
  await screen.findAllByRole('link', { name: 'Vào học' }, wait)
  expect([landing() !== null, window.location.pathname, server.calls.length > 0, native.loaded]).toEqual([true, '/', true, []])
})

describe('gọi máy chủ từ app', () => {
  beforeEach(asApp)
  const failure = async (run: Promise<unknown>): Promise<Json> => run.then(() => { throw new Error('phải báo lỗi') }, error => error)
  const loadApi = () => import('./api')

  it('ghép địa chỉ máy chủ, giữ phương thức, học sinh và chuỗi JSON', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    native.request.mockResolvedValue(reply(200, { data: { saved: true } }))
    const { apiFor } = await loadApi()
    expect(await apiFor(31).put('/api/attempts/5/answers', { answers: [{ question_id: 1, value: 'Đúng "rồi"' }] })).toEqual({ saved: true })
    const [sent] = native.request.mock.calls[0]
    expect(sent).toMatchObject({ url: `${SERVER}/api/attempts/5/answers`, method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'X-Student-Id': '31' }, data: '{"answers":[{"question_id":1,"value":"Đúng \\"rồi\\""}]}' })
    expect(sent.connectTimeout).toBeLessThanOrEqual(20_000)
    expect(sent.readTimeout).toBeLessThanOrEqual(20_000)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('JSON mà Capacitor đã đọc sẵn vẫn thành chuỗi JSON ở text()', async () => {
    const body = { data: [{ word: 'classmate', meaning_vi: 'bạn cùng lớp' }], meta: { total: 1 } }
    native.request.mockResolvedValue(reply(200, body))
    const { apiFetch } = await import('./platform')
    const response = await apiFetch('/api/vocabulary', { method: 'GET', headers: {}, signal: new AbortController().signal } as Json)
    expect([response.ok, response.status, JSON.parse(await response.text())]).toEqual([true, 200, body])
    expect(await (await loadApi()).api.getPage('/api/vocabulary')).toEqual(body)
  })

  it('204 không có nội dung là thành công', async () => {
    native.request.mockResolvedValue(reply(204))
    expect(await (await loadApi()).api.post('/api/auth/logout')).toBeUndefined()
  })

  it('lỗi 4xx giữ mã, lời báo và lỗi từng ô', async () => {
    native.request.mockResolvedValue(reply(400, { error: { code: 'VALIDATION_ERROR', message: 'Em xem lại nhé', fields: { username: 'Tên ngắn quá' } } }))
    const error = await failure((await loadApi()).api.post('/api/auth/register', {}))
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION_ERROR', message: 'Em xem lại nhé', fields: { username: 'Tên ngắn quá' }, retryable: false })
  })

  it.each(['Retry-After', 'retry-after'])('429 giữ thời gian chờ ở %s', async name => {
    native.request.mockResolvedValue(reply(429, { error: { code: 'TOO_MANY_ATTEMPTS', message: 'Em chờ nhé' } }, { [name]: '290' }))
    expect(await failure((await loadApi()).api.post('/api/auth/login', {}))).toMatchObject({ status: 429, retryAfter: 290, retryable: true })
  })

  it.each([[500, { error: { code: 'INTERNAL', message: 'ER_CON_COUNT_ERROR' } }], [502, '<html>Bad Gateway</html>']])('lỗi %i không hiện chuyện kỹ thuật', async (status, data) => {
    native.request.mockResolvedValue(reply(status, data))
    const error = await failure((await loadApi()).api.get('/api/units'))
    expect(error).toMatchObject({ status, retryable: true })
    expect(error.message).toMatch(/đang gặp sự cố/)
  })

  it('không tới được máy chủ thì là lỗi mạng, thử lại được', async () => {
    native.request.mockRejectedValue(new Error('java.net.ConnectException: Failed to connect'))
    const error = await failure((await loadApi()).api.get('/api/units'))
    expect(error).toMatchObject({ status: 0, retryable: true })
    expect(error.message).toMatch(/Không kết nối được/)
  })

  it('máy chủ im lặng quá 20 giây thì báo lỗi mạng, không chờ mãi', async () => {
    const clock = new AbortController()
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(clock.signal)
    native.request.mockReturnValue(new Promise(() => {}))
    const settled = vi.fn()
    const waiting = failure((await loadApi()).api.get('/api/units')).then(error => { settled(error); return error })
    await until(() => expect(native.request).toHaveBeenCalled())
    expect([timeout.mock.calls, settled.mock.calls]).toEqual([[[20_000]], []])
    clock.abort(new DOMException('signal timed out', 'TimeoutError'))
    expect(await waiting).toMatchObject({ status: 0, retryable: true })
  })

  it.each(['Set-Cookie', 'set-cookie'])('cookie phiên ở %s không lọt ra ngoài', async name => {
    native.request.mockResolvedValue(reply(200, { data: {} }, { [name]: 'e6_session=bi-mat; HttpOnly', 'Content-Type': 'application/json' }))
    const { apiFetch } = await import('./platform')
    const response = await apiFetch('/api/auth/login', { method: 'POST', headers: {}, signal: new AbortController().signal } as Json) as Json
    expect(response.headers.get('Content-Type')).toBe('application/json')
    expect(JSON.stringify([...response.headers, ...Object.values(response).filter(value => typeof value !== 'function')])).not.toMatch(/e6_session|bi-mat/)
    expect(Object.keys(response).sort()).toEqual(['headers', 'ok', 'status', 'text'])
  })

  it.each([['UNAUTHENTICATED', 401], ['ACCOUNT_CHANGED', 409]])('%s báo hết phiên của đúng em đã gửi', async (code, status) => {
    native.request.mockResolvedValue(reply(status, { error: { code, message: 'x' } }))
    const { apiFor, setSessionLostHandler } = await loadApi()
    const lost = vi.fn()
    setSessionLostHandler(lost)
    expect(await failure(apiFor(31).get('/api/units'))).toMatchObject({ status, code })
    expect(lost.mock.calls).toEqual([[code, 31]])
  })
})

describe('đường dẫn hình, âm thanh và lời trong app', () => {
  beforeEach(asApp)

  it('mediaUrl ghép máy chủ vào đường dẫn tương đối, giữ nguyên địa chỉ đủ', async () => {
    const { mediaUrl } = await import('./platform')
    expect(mediaUrl('/api/trial-media/U01%20a.mp3')).toBe(`${SERVER}/api/trial-media/U01%20a.mp3`)
    expect(mediaUrl('https://cdn.example.vn/a.webp')).toBe('https://cdn.example.vn/a.webp')
  })

  it.each([
    ['Em làm bài này ngoài trang web. Trang không ghi âm.', 'Em làm bài này ngoài ứng dụng. Ứng dụng không ghi âm.'],
    ['THỰC HIỆN NGOÀI TRANG WEB', 'THỰC HIỆN NGOÀI ỨNG DỤNG'],
    ['Dữ liệu mẫu, chỉ lưu trên trình duyệt này.', 'Dữ liệu mẫu, chỉ lưu trên máy này.'],
    ['Em học bài nào trước cũng được.', 'Em học bài nào trước cũng được.'],
  ])('appText: %s', async (web, app) => {
    expect((await import('./platform')).appText(web)).toBe(app)
  })
})

function setVisibility(state: 'hidden' | 'visible') {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state)
  document.dispatchEvent(new Event('visibilitychange'))
}

// Cả ứng dụng thật, máy chủ giả đứng sau CapacitorHttp giả.
describe('app đang chạy', () => {
  beforeEach(asApp)

  function appServer(options?: Parameters<typeof liveServer>[0]) {
    const server = liveServer(options)
    const web = globalThis.fetch
    native.request.mockImplementation(async ({ url, method, headers, data }: Json) => {
      const { origin, pathname, search } = new URL(url)
      expect(origin).toBe(SERVER)
      const response = await web(pathname + search, { method, headers, body: data })
      const text = await response.text()
      return reply(response.status, text && JSON.parse(text), Object.fromEntries(response.headers))
    })
    return server
  }
  const back = async () => {
    await until(() => expect(native.listeners.backButton).toBeTypeOf('function'))
    await act(async () => { native.listeners.backButton() })
  }
  const at = (path: string) => until(() => expect(window.location.pathname + window.location.search).toBe(path))

  it('tắt màn hình chờ khi giao diện đã hiện', async () => {
    appServer()
    await openPage('/hoc')
    await until(() => expect(native.hide).toHaveBeenCalled())
    await h1(/Chào/)
  })

  it('Back ở trang chủ đưa app xuống nền, kể cả khi đã đi nhiều trang', async () => {
    appServer()
    await openPage('/tien-do')
    fireEvent.click(await screen.findByRole('link', { name: 'Trang chủ' }, wait))
    await h1(/Chào/)
    expect(window.history.state.idx).toBeGreaterThan(0)
    await back()
    expect(native.minimizeApp).toHaveBeenCalledTimes(1)
    expect([native.exitApp.mock.calls.length, window.location.pathname]).toEqual([0, '/hoc'])
  })

  it('Back ở trang thường quay về trang trước; hết trang để lùi thì xuống nền', async () => {
    appServer()
    await openPage('/tu-vung')
    await h1('Từ vựng')
    fireEvent.click(screen.getByRole('link', { name: 'Tiến độ học tập' }))
    await at('/tien-do')
    await back()
    await at('/tu-vung')
    expect(native.minimizeApp).not.toHaveBeenCalled()
    await back()
    expect([native.minimizeApp.mock.calls.length, window.location.pathname]).toEqual([1, '/tu-vung'])
  })

  it('menu đang mở: Back chỉ đóng menu', async () => {
    appServer()
    await openPage('/tu-vung')
    await h1('Từ vựng')
    press('Mở menu')
    expect(document.querySelector('.sidebar--open')).not.toBeNull()
    await back()
    expect(document.querySelector('.sidebar--open')).toBeNull()
    expect([native.minimizeApp.mock.calls.length, window.location.pathname]).toEqual([0, '/tu-vung'])
  })

  it('hộp thoại đang mở: Back đóng hộp thoại, không nộp, câu đã chọn còn nguyên', async () => {
    const server = appServer()
    await openActivity(ids.quiz, 'Read about the kite club.')
    const choice = (await screen.findAllByRole('button', { name: /True/ }, wait))[0]
    fireEvent.click(choice)
    press('Nộp bài')
    await screen.findByRole('dialog', { name: 'Em còn câu chưa trả lời' }, wait)
    await back()
    expect(document.querySelector('dialog[open]')).toBeNull()
    expect(choice.getAttribute('aria-pressed')).toBe('true')
    expect(server.calls.filter(call => call.path.endsWith('/submit'))).toEqual([])
    expect([native.minimizeApp.mock.calls.length, window.location.pathname + window.location.search]).toEqual([0, lessonUrl(ids.lesson, ids.quiz)])
    // Trang phải biết hộp thoại đã đóng, nếu không thì nút Nộp bài hết tác dụng.
    press('Nộp bài')
    await screen.findByRole('dialog', { name: 'Em còn câu chưa trả lời' }, wait)
  })

  it('menu và thông báo của trang giới thiệu, tài khoản mẫu cũng đóng bằng Back', async () => {
    appServer({ signedIn: false })
    await openPage('/dang-ky')
    await h1('Tạo tài khoản')
    press('Mở menu')
    await back()
    expect([button('Mở menu').getAttribute('aria-expanded'), native.minimizeApp.mock.calls.length]).toEqual(['false', 0])
    fireEvent.click(screen.getAllByRole('link', { name: 'Đăng nhập' })[0])
    fireEvent.click(await screen.findByRole('button', { name: 'Dùng tài khoản mẫu' }, wait))
    fireEvent.click(await screen.findByRole('button', { name: 'Thông báo' }, wait))
    expect(document.getElementById('student-notice')).not.toBeNull()
    await back()
    expect([document.getElementById('student-notice'), native.minimizeApp.mock.calls.length]).toEqual([null, 0])
  })

  it('đăng xuất rồi Back: về trang giới thiệu, không về bài của em vừa thoát', async () => {
    appServer()
    await openPage('/tu-vung')
    await h1('Từ vựng')
    fireEvent.click(screen.getByRole('link', { name: 'Tiến độ học tập' }))
    await at('/tien-do')
    fireEvent.click(screen.getByRole('button', { name: 'Đăng xuất' }))
    await h1('Đăng nhập')
    await back()
    await at('/')
    await back()
    expect([native.minimizeApp.mock.calls.length, window.location.pathname]).toEqual([1, '/'])
    expect(document.body.textContent).not.toContain('Lan Chi')
  })

  it('xuống nền: dừng trình phát trong trang, mở lại không tự phát', async () => {
    appServer({ change: (data: Json) => { data.activities.find((item: Json) => item.activity_id === ids.quiz).media = [
      { media_id: 1, media_type: 'AUDIO', url: '/api/trial-media/X.mp3', duration_sec: 9 }] } })
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    await openActivity(ids.quiz, 'Read about the kite club.')
    const player = await screen.findByLabelText('Âm thanh của bài', {}, wait)
    expect([player.getAttribute('src'), player.getAttribute('controlslist')]).toEqual([`${SERVER}/api/trial-media/X.mp3`, 'nodownload'])
    await until(() => expect(native.listeners.backButton).toBeTypeOf('function'))
    pause.mockClear()
    await act(async () => setVisibility('visible'))
    expect(pause).not.toHaveBeenCalled()
    await act(async () => setVisibility('hidden'))
    expect(pause.mock.contexts).toEqual([player])
    await act(async () => setVisibility('visible'))
    expect(play).not.toHaveBeenCalled()
  })

  it('xuống nền: dừng cả tiếng đọc từ, vốn không nằm trong trang', async () => {
    const { AudioPlayer, stopPlayback } = await import('./components')
    const { connectApp } = await import('./platform')
    const { createElement } = await import('react')
    const { render } = await import('@testing-library/react')
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    await connectApp(quietRouter() as Json, stopPlayback)
    render(createElement(AudioPlayer as Json, { src: `${SERVER}/kite.mp3`, label: 'Nghe từ kite' }))
    press('Nghe từ kite')
    expect([button('Dừng phát âm').tagName, pause.mock.calls.length]).toEqual(['BUTTON', 0])
    await act(async () => setVisibility('hidden'))
    expect(pause).toHaveBeenCalledTimes(1)
    expect(button('Nghe từ kite')).toBeTruthy()
  })

  it('xuống nền: câu vừa chọn được gửi đi ngay, không chờ một giây', async () => {
    const server = appServer()
    await openActivity(ids.quiz, 'Read about the kite club.')
    fireEvent.click((await screen.findAllByRole('button', { name: /True/ }, wait))[0])
    await act(async () => setVisibility('hidden'))
    await skip(200) // ngắn hơn hẹn tự lưu một giây
    expect(server.calls.filter(call => call.method === 'PUT').length).toBe(1)
  })

  // `pause` của Android tới trước visibilitychange chừng một giây; tắt hẳn app trong lúc đó không được mất chữ.
  it('rời app: lưu nháp và dừng tiếng ngay ở pause, visibilitychange tới sau không gửi lần nữa', async () => {
    const server = appServer()
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    await openActivity(ids.quiz, 'Read about the kite club.')
    await until(() => expect(native.listeners.pause).toBeTypeOf('function'))
    const player = document.body.appendChild(document.createElement('audio'))
    const saves = () => server.calls.filter(call => call.method === 'PUT').length
    fireEvent.click((await screen.findAllByRole('button', { name: /True/ }, wait))[0])
    const answer = server.hold('PUT', /answers$/)
    await act(async () => { native.listeners.pause() })
    expect(pause.mock.contexts).toEqual([player])
    await skip(200) // ngắn hơn hẹn tự lưu một giây
    expect(saves()).toBe(1)
    await act(async () => setVisibility('hidden')) // lần trước còn đang gửi
    await answer()
    await act(async () => setVisibility('hidden')) // đã gửi xong
    await skip(1500)
    expect(saves()).toBe(1)
    player.remove()
  })

  it('bàn phím hiện lên che ô đang gõ thì cuộn ô vào chỗ nhìn thấy, ô đang hiện thì để yên', async () => {
    const { connectApp } = await import('./platform')
    await connectApp(quietRouter() as Json, () => {})
    const field = document.body.appendChild(document.createElement('input'))
    const scroll = vi.spyOn(field, 'scrollIntoView').mockImplementation(() => {})
    const resizeAt = (top: number, bottom: number) => {
      scroll.mockClear()
      vi.spyOn(field, 'getBoundingClientRect').mockReturnValue({ top, bottom } as Json)
      window.dispatchEvent(new Event('resize'))
      return scroll.mock.calls.length > 0
    }
    vi.stubGlobal('innerHeight', 126) // chiều cao còn lại khi điện thoại xoay ngang và có bàn phím
    expect(resizeAt(159, 203)).toBe(false) // không gõ vào ô này
    field.focus()
    expect([resizeAt(159, 203), resizeAt(-60, -16), resizeAt(41, 85)]).toEqual([true, true, false])
    field.remove()
  })

  it('mở app khi không tới được máy chủ: báo chưa kết nối, Thử lại thì vào học', async () => {
    const server = appServer()
    const answer = native.request.getMockImplementation()!
    native.request.mockRejectedValue(new Error('timeout'))
    await openPage('/hoc')
    await h1('Chưa kết nối được')
    native.request.mockImplementation(answer)
    press('Thử lại')
    await h1(/Chào/)
    expect(server.calls.length).toBeGreaterThan(0)
  })

  it('mở app khi đã đăng nhập: chờ rồi vào thẳng trang chủ, không thoáng thấy trang giới thiệu', async () => {
    const server = appServer()
    const answer = server.hold('GET', '/api/auth/me')
    await openPage('/')
    await screen.findByText(/Đang tải nội dung/, {}, wait)
    expect(landing()).toBeNull()
    await answer()
    await h1(/Chào/)
    expect([window.location.pathname, window.history.state.idx]).toEqual(['/hoc', 0]) // thay trang "/", không để lại nó phía sau
    await back()
    expect([native.minimizeApp.mock.calls.length, window.location.pathname]).toEqual([1, '/hoc'])
  })

  it('mở app khi chưa đăng nhập: thấy trang giới thiệu, vào được trang đăng nhập', async () => {
    appServer({ signedIn: false })
    await openPage('/')
    await h1(/Học tiếng Anh lớp 6/)
    fireEvent.click(screen.getAllByRole('link', { name: 'Đăng nhập' })[0])
    await h1('Đăng nhập')
  })

  it('mở app ở "/" khi không tới được máy chủ: có Thử lại, được thì vào học', async () => {
    appServer()
    const answer = native.request.getMockImplementation()!
    native.request.mockRejectedValue(new Error('timeout'))
    await openPage('/')
    await h1('Chưa kết nối được')
    expect(landing()).toBeNull()
    native.request.mockImplementation(answer)
    press('Thử lại')
    await h1(/Chào/)
    expect(window.location.pathname).toBe('/hoc')
  })

  it('không tới được máy chủ vẫn mở được trang đăng nhập và đăng ký', async () => {
    native.request.mockRejectedValue(new Error('timeout'))
    await openPage('/dang-ky')
    await h1('Tạo tài khoản')
  })
})
