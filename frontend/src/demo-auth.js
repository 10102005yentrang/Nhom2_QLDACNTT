export const dashboardPath = '/hoc'
export const loginPath = '/dang-nhap'
export const registerPath = '/dang-ky'
export const demoPassword = 'English6Demo'
export const demoAccount = { id: 'demo', username: 'demo', name: 'Minh Anh' }
export const normalizeUsername = username => username.trim().toLowerCase()

export function readDemoProfile(value) {
  if (!value || typeof value.id !== 'string' || typeof value.username !== 'string' || typeof value.name !== 'string') return null
  const username = normalizeUsername(value.username)
  if (!value.id || !username || !value.name.trim()) return null
  return { id: value.id, username, name: value.name }
}

function validateNewPassword(password, confirmation) {
  const errors = {}
  if (!password.trim()) errors.password = 'Em hãy nhập mật khẩu.'
  else if (password.length < 6) errors.password = 'Mật khẩu cần có ít nhất 6 ký tự.'
  if (!confirmation.trim()) errors.confirmation = 'Em hãy nhập lại mật khẩu.'
  else if (confirmation !== password) errors.confirmation = 'Mật khẩu xác nhận không khớp.'
  return errors
}

export function validatePasswordChange({ current, password, confirmation }, expectedPassword) {
  const errors = {}
  if (!current.trim()) errors.current = 'Em hãy nhập mật khẩu hiện tại.'
  else if (current !== expectedPassword) errors.current = 'Mật khẩu hiện tại chưa đúng.'
  return {
    ...errors,
    ...validateNewPassword(password, confirmation),
    ...(password === expectedPassword ? { password: 'Mật khẩu mới phải khác mật khẩu hiện tại.' } : {}),
  }
}

export function validateLogin({ username, password }) {
  const errors = {}
  if (!normalizeUsername(username)) errors.username = 'Em hãy nhập tên đăng nhập.'
  if (!password.trim()) errors.password = 'Em hãy nhập mật khẩu.'
  return errors
}
