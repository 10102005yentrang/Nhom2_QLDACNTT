// Địa chỉ máy chủ của app Android, chọn lúc build bằng biến APP_SERVER_URL. Trong app không đổi được,
// để không ai lừa học sinh đăng nhập vào máy chủ giả. Mặc định: máy tính đang phát triển, qua `adb reverse`.
// http chỉ dành cho bản thử: các host này phải khớp android/app/src/debug/res/xml/network_security_config.xml.
const HTTP_HOSTS = ['10.0.2.2', '127.0.0.1']

export function appServerUrl(value = process.env.APP_SERVER_URL || 'http://127.0.0.1:5420') {
  const url = URL.parse(value)
  if (url?.origin !== value || !['http:', 'https:'].includes(url.protocol))
    throw new Error(`APP_SERVER_URL phải có dạng https://ten-may-chu, không kèm đường dẫn hay dấu / ở cuối: ${value}`)
  if (url.protocol === 'http:' && !HTTP_HOSTS.includes(url.hostname))
    throw new Error(`APP_SERVER_URL dùng http chỉ được với ${HTTP_HOSTS.join(' hoặc ')}: ${value}`)
  return url.origin
}
