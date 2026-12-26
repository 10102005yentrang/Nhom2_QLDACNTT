// Gọi API của backend theo docs/system-design/API_Contract.md. Mọi lỗi đều là ApiError có message
// tiếng Việt hiện được cho học sinh; code, fields và retryAfter theo contract mục 1 và 7.
import { apiFetch } from './platform'

const messages = {
  offline: 'Không kết nối được. Em kiểm tra mạng rồi thử lại nhé.',
  server: 'Trang học đang gặp sự cố. Em thử lại sau ít phút nhé.',
}
const TIMEOUT_MS = 20_000
// Trình duyệt chỉ cho phần gửi nền (keepalive) tối đa 64 KB; một ký tự tiếng Việt chiếm tới 3 byte.
const KEEPALIVE_LIMIT = 20_000

export class ApiError extends Error {
  constructor(status, { code, message, fields, retryAfter } = {}) {
    super(message ?? messages.server)
    this.status = status // 0: không tới được máy chủ
    this.code = code
    this.fields = fields ?? {}
    this.retryAfter = retryAfter // giây, chỉ có khi 429
  }

  // Lỗi có thể tự hết khi gửi lại y hệt.
  get retryable() {
    return this.status === 0 || this.status === 429 || this.status >= 500
  }
}

// Hai việc dưới đây chỉ phiên đăng nhập (session.jsx) dùng.
// Học sinh mà tab này đang hiện, hoặc null khi chưa đăng nhập hay đang dùng tài khoản mẫu.
let currentStudent = null
export function setCurrentStudent(studentId) {
  currentStudent = studentId
}
// Hàm nhận (mã lỗi, học sinh đã gửi request) khi máy chủ báo hết phiên hoặc đã đổi tài khoản.
let onSessionLost = () => {}
export function setSessionLostHandler(handler) {
  onSessionLost = handler
}

// Trả nguyên body { data, meta }, hoặc null khi 204.
// Mọi tab dùng chung cookie, nên luôn gửi kèm học sinh của tab: tab khác đã đăng nhập em khác thì
// máy chủ từ chối (ACCOUNT_CHANGED) thay vì ghi vào tài khoản của em đó (contract mục 7).
async function send(studentId, method, path, body) {
  const text = body === undefined ? undefined : JSON.stringify(body)
  let response
  let result
  try {
    response = await apiFetch(path, {
      method,
      headers: {
        ...(text !== undefined && { 'Content-Type': 'application/json' }),
        ...(studentId !== null && { 'X-Student-Id': String(studentId) }),
      },
      body: text,
      // Rời trang khi đang lưu thì trình duyệt vẫn gửi nốt.
      keepalive: method !== 'GET' && (text?.length ?? 0) < KEEPALIVE_LIMIT,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    result = await response.text()
  } catch {
    throw new ApiError(0, { message: messages.offline })
  }
  const json = parse(result)
  if (response.ok) {
    if (response.status !== 204 && !json) throw new ApiError(502)
    return json
  }

  const error = json?.error ?? {}
  if (error.code === 'UNAUTHENTICATED' || error.code === 'ACCOUNT_CHANGED') onSessionLost(error.code, studentId)
  throw new ApiError(response.status, {
    code: error.code,
    // Lỗi 5xx nói chuyện kỹ thuật (cơ sở dữ liệu, proxy), không hiện cho học sinh.
    message: response.status >= 500 ? undefined : error.message,
    fields: error.fields,
    retryAfter: Number(response.headers.get('Retry-After')) || undefined,
  })
}

function parse(text) {
  try { return JSON.parse(text) } catch { return null }
}

const createApi = studentOf => ({
  get: async path => (await send(studentOf(), 'GET', path)).data,
  // Kèm meta, dùng cho danh sách có trang.
  getPage: path => send(studentOf(), 'GET', path),
  post: async (path, body) => (await send(studentOf(), 'POST', path, body))?.data,
  put: async (path, body) => (await send(studentOf(), 'PUT', path, body))?.data,
})

// Dùng trong các trang: gửi theo học sinh đang hiện.
export const api = createApi(() => currentStudent)
// Dùng cho việc còn chạy sau khi rời trang (lưu nháp): luôn gửi theo học sinh đã mở bài.
export const apiFor = studentId => createApi(() => studentId)
