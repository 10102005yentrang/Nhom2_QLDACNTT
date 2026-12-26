# App Android

App dùng lại toàn bộ giao diện web, đóng gói bằng Capacitor 8.7.2. Giao diện nằm sẵn trong app; bài học, điểm, hình và âm thanh lấy từ máy chủ nên phải có mạng.

## Chuẩn bị

- Node ≥ 22.22, JDK 21 (biến `JAVA_HOME`), Android SDK có platform 36 (biến `ANDROID_HOME`, ví dụ `C:/Users/<tên>/AppData/Local/Android/Sdk`).
- `npm ci` trong thư mục `frontend`.
- Các lệnh dưới đây chạy trong `frontend` bằng Git Bash. `adb` nằm trong `$ANDROID_HOME/platform-tools`.

## Bản thử

```bash
npm run android:build                                                # máy chủ http://127.0.0.1:5420
APP_SERVER_URL=http://127.0.0.1:5173 npm run android:build           # frontend chạy cổng khác
adb reverse tcp:5420 tcp:5420                                        # dùng đúng cổng ở trên
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

- Máy ảo và điện thoại thật cắm USB (đã bật gỡ lỗi USB) làm giống nhau. `adb reverse` cho máy Android gọi cổng của máy tính; phải chạy lại sau khi cắm lại cáp hoặc khởi động lại máy. Quên bước này thì app báo "Chưa kết nối được".
- Không dùng địa chỉ `10.0.2.2` trên máy ảo khi không cần: máy ảo 36.2.12 làm mất vài byte của file lớn nên hình không hiện.
- Bản thử chỉ gọi http tới `127.0.0.1` và `10.0.2.2`.

## Bản phát hành

```bash
APP_SERVER_URL=https://ten-may-chu npm run android:build -- release
```

File ra ở `android/app/build/outputs/apk/release/`, chưa ký nên chưa cài được. Địa chỉ http thì lệnh dừng và báo lỗi. Đổi máy chủ phải build lại; trong app không có chỗ đổi, để không ai lừa học sinh đăng nhập vào máy chủ giả.

## Sửa ở đâu

| Việc | File |
|---|---|
| Gọi API, địa chỉ hình và âm thanh, nút Back, dừng âm thanh và lưu nháp khi rời app, lời riêng cho app | `src/platform.js` |
| Chừa thanh trạng thái, tai thỏ; khác biệt giao diện so với web | `src/app.css` |
| CSP, bỏ font Google (chỉ khi `--mode app`) | `vite.config.ts` |
| Địa chỉ máy chủ | `app-server.js` |
| Tên app, màn hình chờ, thanh trạng thái, bản WebView thấp nhất | `capacitor.config.ts` |
| Trang báo khi WebView của máy quá cũ | `cap-nhat.html` |
| Đổi cỡ chữ của máy khi app đang mở | `MainActivity.java` |
| Icon, quyền, theme | `android/app/src/main/` |

- App mở ở `/`: đã đăng nhập thì vào thẳng Trang chủ, chưa thì hiện trang giới thiệu (`AppPublicLayout` trong `src/App.jsx`).
- App cần Android 7 trở lên và WebView 111 trở lên. Để xem trang báo WebView cũ, tạm đặt `minWebViewVersion` thành số lớn hơn bản trong máy.
- Phiên đăng nhập là cookie do Android giữ, JavaScript không đọc được. Không bật `CapacitorHttp.enabled`, `CapacitorCookies.enabled` hay `loggingBehavior`: log mặc định ghi cả mật khẩu và cookie.
- Không commit `dist-app/`, thư mục build, APK, keystore.

## Còn thiếu

- Khóa ký, máy chủ https công khai, đưa lên Google Play.
- Học khi mất mạng, thông báo đẩy.
- App chỉ lưu nháp trên máy chủ. Tắt hẳn app ngay khi vừa rời app thì chữ vừa gõ có thể chưa kịp gửi và bị mất; mạng chậm thì cũng vậy.
- iOS: cần máy Mac có Xcode; chưa làm.
