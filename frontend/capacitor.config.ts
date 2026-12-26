import type { CapacitorConfig } from '@capacitor/cli'
import { appServerUrl } from './app-server.js'

const config: CapacitorConfig = {
  appId: 'vn.edu.english6.app',
  appName: 'English 6',
  webDir: 'dist-app',
  // Bản debug mặc định ghi cả mật khẩu và cookie phiên ra logcat.
  loggingBehavior: 'none',
  backgroundColor: '#ffffff',
  // Tailwind 4 cần Chromium 111; WebView cũ hơn thì hiện errorPath thay cho màn hình trắng.
  android: { minWebViewVersion: 111 },
  server: {
    // Trang và máy chủ phải cùng http hoặc cùng https, nếu không WebView chặn hình và âm thanh.
    androidScheme: appServerUrl().startsWith('http:') ? 'http' : 'https',
    errorPath: 'cap-nhat.html',
  },
  plugins: {
    // Giao diện chỉ có nền sáng nên chữ trên thanh trạng thái luôn đậm, kể cả khi máy để nền tối.
    SystemBars: { style: 'LIGHT', insetsHandling: 'css', initialViewportFitValueHint: 'cover' },
    // platform.js tắt màn hình chờ khi trang đã vẽ; quá 5 giây thì tự tắt.
    SplashScreen: { launchShowDuration: 5000, launchAutoHide: true, launchFadeOutDuration: 200 },
  },
}

export default config
