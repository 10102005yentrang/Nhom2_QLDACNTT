export const dashboardPath = '/hoc'
export const loginPath = '/dang-nhap'
export const registerPath = '/dang-ky'
export const demoPassword = 'English6Demo'
export const demoAccount = { id: 'demo', username: 'demo', name: 'Minh Anh' }
export const normalizeUsername = username => username.trim().toLowerCase()

export function validateNewPassword(password, confirmation) {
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

// Báo sớm trước khi gửi; máy chủ kiểm tra lại cùng quy tắc (contract mục 3).
export function validateRegistration({ full_name: fullName, username, password, confirmation }) {
  const errors = {}
  if (!fullName.trim()) errors.full_name = 'Em hãy nhập họ và tên.'
  if (!/^[a-z0-9_.]{3,32}$/.test(normalizeUsername(username))) errors.username = 'Tên đăng nhập cần 3–32 ký tự, chỉ gồm chữ không dấu, số, dấu chấm hoặc gạch dưới.'
  return { ...errors, ...validateNewPassword(password, confirmation) }
}

export function validateLogin({ username, password }) {
  const errors = {}
  if (!normalizeUsername(username)) errors.username = 'Em hãy nhập tên đăng nhập.'
  if (!password.trim()) errors.password = 'Em hãy nhập mật khẩu.'
  return errors
}
