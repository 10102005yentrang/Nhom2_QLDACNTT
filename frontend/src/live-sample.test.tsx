// Tài khoản mẫu: vẫn chạy khi không có máy chủ, và không lẫn với tài khoản thật (quyết định F2).
import { describe, expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { fail, h1, ids, livePage, liveServer, openPage, press, skip, type } from './live.test.helper'

livePage()

const asSample = () => localStorage.setItem('english6-demo-session-v1', JSON.stringify({ id: 'demo' }))
const learning = (server: ReturnType<typeof liveServer>) => server.calls.filter(call => !call.path.startsWith('/api/auth/'))

describe('tài khoản mẫu', () => {
  it('mở được từ trang đăng nhập cả khi máy chủ hỏng', async () => {
    const server = liveServer({ signedIn: false })
    server.reply('GET', /./, 'network')
    server.reply('POST', /./, 'network')
    await openPage('/dang-nhap')
    fireEvent.click(await screen.findByRole('button', { name: 'Dùng tài khoản mẫu' }))
    await h1('Chào Minh Anh!')
    expect(learning(server)).toHaveLength(0)
  })

  it.each([
    ['/hoc', 'Chào Minh Anh!'], ['/chuong-trinh', 'Chương trình học'], ['/chuong-trinh/1', /./], ['/tien-do', 'Tiến độ học tập'],
    ['/lich-su', 'Lịch sử làm bài'], ['/tu-vung', /./], ['/tai-khoan', /./],
  ])('%s mở được và không gọi API học', async (path, title) => {
    asSample()
    const server = liveServer({ signedIn: false })
    await openPage(path)
    await h1(title)
    await skip(2000)
    expect(window.location.pathname).toBe(path)
    expect(learning(server)).toHaveLength(0)
  })

  it('thoát tài khoản mẫu thì về đăng nhập, không gọi đăng xuất của máy chủ', async () => {
    asSample()
    const server = liveServer({ signedIn: false })
    await openPage('/tai-khoan')
    await h1(/./)
    fireEvent.click(screen.getAllByRole('button', { name: 'Đăng xuất' })[0])
    await h1('Đăng nhập')
    expect(server.sent('POST', '/api/auth/logout')).toHaveLength(0)
    expect(localStorage.getItem('english6-demo-session-v1')).toBeNull()
  })
})

describe('tài khoản thật không lẫn dữ liệu mẫu', () => {
  it.each(['/hoc', '/chuong-trinh', '/tien-do', '/lich-su', '/tu-vung', '/tai-khoan'])('%s chỉ hiện dữ liệu của máy chủ', async path => {
    liveServer()
    await openPage(path)
    await h1(/./)
    await skip(1000)
    expect(document.body.textContent).toContain('Đỗ Lan Chi')
    expect(document.body.textContent).not.toMatch(/Minh Anh|My New School|My House|dữ liệu mẫu/i)
  })

  it('đường dẫn chỉ có ở bản mẫu thì báo không tìm thấy', async () => {
    liveServer()
    await openPage('/chuong-trinh/on-tap/1')
    await h1(/Không tìm thấy/)
  })

  it('đang xem mẫu, thoát ra rồi đăng nhập thật thì thấy đúng dữ liệu thật', async () => {
    asSample()
    liveServer({ signedIn: false })
    await openPage('/hoc')
    await h1('Chào Minh Anh!')
    fireEvent.click(screen.getAllByRole('button', { name: 'Đăng xuất' })[0])
    await h1('Đăng nhập')
    type(screen.getByLabelText('Tên đăng nhập'), 'lanchi6b')
    type(screen.getByLabelText('Mật khẩu'), 'mat-khau-thu')
    press(/^Đăng nhập/)
    await h1('Chào Đỗ Lan Chi!')
    expect(document.body.textContent).not.toMatch(/Minh Anh|My New School/)
    expect(screen.getAllByText('Sunny Kites').length).toBeGreaterThan(0)
  })

  it('máy chủ hỏng thì báo lỗi, không lấy dữ liệu mẫu ra thay', async () => {
    const server = liveServer()
    server.reply('GET', /^\/api\/(units|progress|attempts|lessons)/, fail(500, 'INTERNAL_ERROR', 'Lỗi server'))
    await openPage(`/chuong-trinh/${ids.unit}`)
    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/My New School|INTERNAL|Lỗi server/)
  })
})
