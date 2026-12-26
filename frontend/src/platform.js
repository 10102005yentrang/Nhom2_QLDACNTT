// Nơi duy nhất biết trang đang chạy trong app Android (`vite build --mode app`, xem ANDROID.md).
// isApp được thay bằng hằng lúc build, nên bản web không tải phần nào của Capacitor.
import { dashboardPath, loginPath } from './demo-auth'
import { flushDrafts } from './live/draft-registry'

export const isApp = import.meta.env.MODE === 'app'
const server = import.meta.env.APP_SERVER_URL // ví dụ https://ten-may-chu, chỉ có trong app

// Hình và âm thanh mà API trả về nằm trên máy chủ, không nằm trong app.
export const mediaUrl = url => isApp ? new URL(url, server).href : url

// Lời cho học sinh được viết cho trang web; trong app thì đổi những chữ không còn đúng.
const appWords = [
  ['trang web', 'ứng dụng'], ['TRANG WEB', 'ỨNG DỤNG'], ['Trang không', 'Ứng dụng không'], ['trình duyệt', 'máy'],
  ['trong tab này', 'cho tới khi đóng ứng dụng'], ['tải lại trang', 'mở lại ứng dụng'],
]
export const appText = text => isApp ? appWords.reduce((result, [web, app]) => result.replaceAll(web, app), text) : text

export const apiFetch = (path, options) => isApp ? nativeFetch(path, options) : fetch(path, options)

// Gọi máy chủ bằng tầng mạng của Android: không vướng CORS và SameSite, cookie phiên do máy giữ.
// Trả về đối tượng giống Response, đủ cho api.js.
async function nativeFetch(path, { method, headers, body, signal }) {
  const { CapacitorHttp } = await import('@capacitor/core')
  const response = await Promise.race([
    CapacitorHttp.request({ url: server + path, method, headers, data: body, connectTimeout: 10_000, readTimeout: 20_000 }),
    new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))),
  ])
  const received = new Headers(response.headers)
  received.delete('Set-Cookie') // JavaScript không cần thấy cookie phiên
  return {
    ok: response.status >= 200 && response.status < 300,
    status: response.status,
    headers: received,
    // Capacitor đã đọc sẵn JSON thành đối tượng; loại khác, và 204, là chuỗi.
    text: async () => typeof response.data === 'string' ? response.data : JSON.stringify(response.data),
  }
}

// Gọi một lần khi giao diện đã hiện: tắt màn hình chờ, nối nút Back, dừng âm thanh và lưu nháp khi xuống nền,
// giữ ô đang gõ trên bàn phím.
export async function connectApp(router, stopPlayback) {
  if (!isApp) return
  const [{ App }, { SplashScreen }] = await Promise.all([import('@capacitor/app'), import('@capacitor/splash-screen')])
  SplashScreen.hide()
  App.addListener('backButton', () => goBack(router, App))
  const stopAudio = () => {
    stopPlayback()
    document.querySelectorAll('audio').forEach(audio => audio.pause())
  }
  // `pause` tới ngay khi rời app; visibilitychange tới trễ chừng một giây, tắt app trước đó là mất chữ.
  // draft-registry cũng lưu ở visibilitychange: phần đã gửi hoặc đang gửi thì không gửi lại.
  App.addListener('pause', () => { flushDrafts(); stopAudio() })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') stopAudio() })
  window.addEventListener('resize', showTypingField)
}

// Bàn phím làm trang thấp lại. WebView thường tự cuộn tới ô đang gõ nhưng có lần bỏ sót, để ô nằm dưới bàn phím.
function showTypingField() {
  const field = document.activeElement
  if (!field?.matches('input, textarea')) return
  const { top, bottom } = field.getBoundingClientRect()
  if (top > window.innerHeight - 40 || bottom < 40) field.scrollIntoView({ block: 'nearest' }) // 40: đủ thấy một dòng chữ
}

function goBack(router, App) {
  const dialog = document.querySelector('dialog[open]')
  if (dialog) return dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
  const menu = document.querySelector('.sidebar--open, #student-notice, .public-mobile-nav:not([hidden])')
  if (menu) return menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  const { pathname } = router.state.location
  // idx: số trang đã qua, do React Router ghi. Xuống nền chứ không thoát, để không mất bài.
  if (['/', dashboardPath].includes(pathname) || !window.history.state?.idx) return App.minimizeApp()
  // Trang trước của trang đăng nhập có thể là trang cần đăng nhập, quay lại đó sẽ bị đẩy về đây.
  if (pathname === loginPath) return router.navigate('/', { replace: true })
  router.navigate(-1)
}
