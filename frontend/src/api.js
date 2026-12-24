// Gọi API của backend theo docs/system-design/API_Contract.md. Mọi lỗi đều là ApiError có message
// tiếng Việt hiện được cho học sinh; code, fields và retryAfter theo contract mục 1 và 7.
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

let onExpired = () => {}
// Đăng ký hàm chạy khi một API báo hết phiên. Chỉ phiên đăng nhập (session.jsx) dùng.
export function setExpiredHandler(handler) {
  onExpired = handler
}

// Trả nguyên body { data, meta }, hoặc null khi 204.
async function send(method, path, body) {
  const text = body === undefined ? undefined : JSON.stringify(body)
  let response
  let result
  try {
    response = await fetch(path, {
      method,
      headers: text === undefined ? undefined : { 'Content-Type': 'application/json' },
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
  if (error.code === 'UNAUTHENTICATED') onExpired()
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

export const api = {
  get: async path => (await send('GET', path)).data,
  // Kèm meta, dùng cho danh sách có trang.
  getPage: path => send('GET', path),
  post: async (path, body) => (await send('POST', path, body))?.data,
  put: async (path, body) => (await send('PUT', path, body))?.data,
}
