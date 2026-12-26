// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { appServerUrl } from './app-server.js'

afterEach(() => vi.unstubAllEnvs())

describe('địa chỉ máy chủ của app', () => {
  it.each(['https://hoc.example.vn', 'https://hoc.example.vn:8443', 'http://127.0.0.1:5420', 'http://10.0.2.2:5420'])('nhận %s', value => {
    expect(appServerUrl(value)).toBe(value)
  })

  it.each([
    'https://hoc.example.vn/', 'https://hoc.example.vn/api', 'https://hoc.example.vn?a=1', 'https://hoc.example.vn#a',
    'https://em:mat-khau@hoc.example.vn', 'hoc.example.vn', '//hoc.example.vn', 'không phải địa chỉ',
    'ftp://127.0.0.1', 'file:///android_asset', 'javascript:alert(1)',
  ])('từ chối %s và nói dạng đúng', value => {
    expect(() => appServerUrl(value)).toThrow(/https:\/\/ten-may-chu/)
  })

  it.each(['http://hoc.example.vn', 'http://192.168.1.5:5420', 'http://localhost:5420', 'http://127.0.0.1.example.vn', 'http://10.0.2.20'])('từ chối http tới %s', value => {
    expect(() => appServerUrl(value)).toThrow(/http chỉ được với/)
  })

  it('lấy APP_SERVER_URL khi build; không đặt thì dùng máy tính đang phát triển', () => {
    vi.stubEnv('APP_SERVER_URL', 'https://hoc.example.vn')
    expect(appServerUrl()).toBe('https://hoc.example.vn')
    vi.stubEnv('APP_SERVER_URL', '')
    expect(appServerUrl()).toBe('http://127.0.0.1:5420')
    vi.stubEnv('APP_SERVER_URL', 'http://hoc.example.vn')
    expect(() => appServerUrl()).toThrow()
  })
})
