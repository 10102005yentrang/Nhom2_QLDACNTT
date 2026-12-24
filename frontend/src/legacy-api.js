// Không dùng nữa: chỉ role-pages.jsx và school.jsx (giữ để tham khảo) còn gọi. API thật ở api.js.
// The app server (C_APPLICATION_SOURCE/app, port 4100) behind the Vite /api proxy: same origin,
// so the HttpOnly session cookie travels with every call and never reaches JavaScript.
export const rolePaths = { student: '/hoc', teacher: '/giao-vien', parent: '/phu-huynh', admin: '/quan-tri' }

const offline = 'Không kết nối được máy chủ. Hãy kiểm tra ứng dụng ở cổng 4100 đang chạy.'

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export async function api(path, body) {
  let response
  try {
    response = await fetch(path, body === undefined ? {} : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
  } catch { throw new ApiError(0, offline) }
  const data = await response.json().catch(() => null)
  // The Express backend sends { error: { code, message } }; the demo server sends { error: 'text' }.
  if (!response.ok) throw new ApiError(response.status, data?.error?.message ?? data?.error ?? offline)
  return data
}
