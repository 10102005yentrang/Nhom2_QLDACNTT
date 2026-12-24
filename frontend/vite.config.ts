/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', ['API_', 'DEV_'])
  const api = env.API_TARGET || 'http://127.0.0.1:4000'
  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: env.DEV_HOST || '127.0.0.1',
      port: 5173,
      strictPort: true,
      // xfwd: gửi IP của trình duyệt cho backend (X-Forwarded-For) để chống dò mật khẩu.
      proxy: { '/api': { target: api, changeOrigin: true, xfwd: true } },
    },
    test: { environment: 'jsdom', testTimeout: 20_000 },
  }
})
