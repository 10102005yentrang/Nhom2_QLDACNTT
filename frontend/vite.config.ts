/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  // API_TARGET points the proxy at another app instance, e.g. a throwaway one for testing.
  const api = loadEnv(mode, '.', 'API_').API_TARGET || 'http://127.0.0.1:4100'
  return {
    plugins: [react(), tailwindcss()],
    // app/server.mjs rejects any Host or Origin other than its own, so the proxy rewrites both.
    server: {
      host: '127.0.0.1', port: 5173, strictPort: true,
      proxy: { '/api': { target: api, changeOrigin: true, headers: { origin: api } } },
    },
    test: { environment: 'jsdom' },
  }
})
