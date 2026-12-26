/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { appServerUrl } from './app-server.js'

// Những thứ chỉ app Android cần (`vite build --mode app`, xem ANDROID.md); bản web không đi qua đây.
function androidApp(server: string): Plugin {
  // Trang chỉ chạy mã đóng gói sẵn. API đi qua CapacitorHttp nên connect-src không cần máy chủ.
  const policy = ["default-src 'self'", `img-src 'self' ${server}`, `media-src 'self' ${server}`,
    "object-src 'none'", "base-uri 'none'", "form-action 'none'"].join('; ')
  return {
    name: 'android-app',
    enforce: 'pre',
    // Trang báo khi WebView quá cũ, xem capacitor.config.ts.
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'cap-nhat.html', source: readFileSync('cap-nhat.html', 'utf8') })
    },
    transformIndexHtml: {
      order: 'pre',
      handler: html => ({
        html: html.replace('initial-scale=1.0', 'initial-scale=1.0, viewport-fit=cover'),
        tags: [
          { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
          { tag: 'link', attrs: { rel: 'stylesheet', href: '/src/app.css' }, injectTo: 'head' },
        ],
      }),
    },
  }
}

// Cùng bộ header với backend (middleware/browser-security.js). Máy chủ web khi triển khai cũng phải đặt.
const securityHeaders = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' }

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', ['API_', 'DEV_'])
  const api = env.API_TARGET || 'http://127.0.0.1:4000'
  const appServer = mode === 'app' ? appServerUrl() : undefined
  return {
    plugins: [appServer ? androidApp(appServer) : null, react(), tailwindcss()],
    ...(appServer && {
      define: { 'import.meta.env.APP_SERVER_URL': JSON.stringify(appServer) },
      build: { outDir: 'dist-app' },
    }),
    server: {
      host: env.DEV_HOST || '127.0.0.1',
      port: 5173,
      strictPort: true,
      headers: securityHeaders,
      // xfwd: gửi IP của trình duyệt cho backend (X-Forwarded-For) để chống dò mật khẩu.
      proxy: { '/api': { target: api, changeOrigin: true, xfwd: true } },
    },
    preview: { headers: securityHeaders },
    test: { environment: 'jsdom', testTimeout: 20_000 },
  }
})
