# frontend — Web App (React + Vite + Tailwind)

Giao diện web tự học Tiếng Anh 6, dựng từ prototype Figma Make "English 6 – Learn & Grow" (xem [UIUX_Figma.md](../docs/ui-ux/UIUX_Figma.md)).

Có hai chế độ, dùng chung component và CSS nhưng **không dùng chung dữ liệu**:

| Chế độ | Dữ liệu | Trang |
|---|---|---|
| Tài khoản thật (đăng ký, đăng nhập) | API trong [API_Contract.md](../docs/system-design/API_Contract.md), đi qua proxy `/api` | `src/live/` |
| "Dùng tài khoản mẫu" | Học liệu tự biên soạn trong mã nguồn, tiến độ trong `localStorage`, chấm bằng `exercise-engine.js` | `dashboard.jsx`, `curriculum.jsx`, `learn.jsx`... |

`App.jsx` chọn trang theo phiên (`byAccount`).

## Technology Stack

| Thành phần | Công nghệ | Phiên bản |
|---|---|---|
| Giao diện | React | 19.3 |
| Ngôn ngữ | TypeScript (`tsc --noEmit`) | 7.0 |
| Dev server, build | Vite + @vitejs/plugin-react | 8.4 / 6.3 |
| CSS | CSS của Figma Make trong `src/index.css` + Tailwind CSS (`@tailwindcss/vite`) | 4.3 |
| Điều hướng | React Router, data mode (`createBrowserRouter`) | 8.5 |
| Icon | lucide-react (như Figma Make) | 1.9 |
| Kiểm thử | Vitest + jsdom + Testing Library | 5.1 / 31.3 / 16.3 |
| Môi trường | Node.js | ≥ 22.22 |

Không dùng ESLint, thư viện state hay UI kit. Mã Figma viết bằng JSX/JS (`allowJs`, không kiểm tra kiểu); `src/live/` cũng viết JSX/JS cho đồng nhất.

## Cài đặt và chạy

Chạy cả hệ thống bằng Docker Compose ở thư mục gốc, xem [README.md](../README.md). Chạy riêng frontend khi backend đã chạy ở cổng 4000:

~~~powershell
npm install
npm run dev
~~~

Biến `API_TARGET` đổi đích proxy, ví dụ `$env:API_TARGET='http://127.0.0.1:3420'`.

| Lệnh | Việc |
|---|---|
| `npm run dev` | Dev server cổng 5173 |
| `npm test` | Vitest |
| `npm run typecheck` | Kiểm tra kiểu |
| `npm run build` | Typecheck rồi build ra `dist/` (không commit) |
| `npm run android:build` | Đóng gói app Android, xem [ANDROID.md](ANDROID.md) |

## Cấu trúc

```
src/
├── App.jsx                  # Router, khung trang, chọn trang theo loại tài khoản
├── api.js                   # Gọi API: ApiError (status, code, fields, retryAfter), báo hết phiên
├── session.jsx, logout.jsx  # Phiên đăng nhập, đăng xuất an toàn khi còn bài chưa lưu
├── page.jsx                 # Tiêu đề trang và breadcrumb
├── platform.js, app.css     # Phần riêng của app Android
├── components.jsx, index.css, exercise-question.jsx   # Dùng chung cho hai chế độ
├── welcome.jsx, auth-pages.jsx   # Giới thiệu, đăng nhập, đăng ký
├── live/                    # Tài khoản thật
│   ├── home, catalog, unit, lesson, progress, history, vocabulary, account (.jsx)   # Trang
│   ├── blocks, media, questions (.jsx)          # Vẽ nội dung bài, hình, âm thanh, câu hỏi
│   ├── auto-activity, self-activity (.jsx)      # Bài tự chấm; bài tự đánh giá và bài chỉ đọc
│   ├── answer-draft, self-draft, saver, draft-registry, store (.js)   # Tự lưu nháp
│   ├── use-api.js, page-state.jsx, model.js     # Tải dữ liệu, trạng thái trang, tên gọi và đường dẫn
│   └── live.css
├── dashboard, curriculum, learn, review, progress-page, library (.jsx), *-content.js ...   # Tài khoản mẫu
└── role-pages.jsx, school.jsx, legacy-api.js    # Không còn trang nào dùng, giữ để tham khảo (API cũ /api/state)
```

## Tự lưu nháp

- Bản nháp nằm ngoài component (`live/draft-registry.js`), nên chuyển trang khi đang lưu không làm mất chữ.
- Gom thay đổi khoảng một giây, mỗi lúc chỉ gửi một request, chỉ gửi câu đã đổi. Lỗi mạng, 429 hoặc 5xx thì tự thử lại sau 3, 6, 15, 30 giây.
- "Đã lưu" chỉ hiện khi máy chủ đã nhận thay đổi mới nhất. Đóng trang thì gửi nốt bằng `keepalive`, và trình duyệt hỏi lại nếu còn phần chưa lưu.
- Bài làm của tài khoản thật không ghi vào `localStorage`, vì máy ở nhà hoặc ở trường có thể nhiều em dùng chung. Đổi lại, tải lại trang khi đang mất mạng thì phần chưa lưu sẽ mất.

## Bảng route

| Path | Trang |
|---|---|
| `/` | Giới thiệu |
| `/dang-nhap`, `/dang-ky` | Đăng nhập (và "Dùng tài khoản mẫu"), đăng ký |
| `/hoc` | Trang chủ học sinh |
| `/chuong-trinh?tap=` | Unit và Review theo tập |
| `/chuong-trinh/:unitId` | Unit hoặc Review, có "Now I can" ở cuối |
| `/chuong-trinh/:unitId/:lessonId?hoat-dong=` | Bài học, làm từng hoạt động |
| `/chuong-trinh/on-tap/:reviewId` | Review, chỉ tài khoản mẫu |
| `/tien-do` | Tiến độ |
| `/lich-su?trang=&hoat-dong=`, `/lich-su/:attemptId` | Lịch sử, chi tiết một lượt |
| `/tu-vung?unit=` | Từ vựng |
| `/tai-khoan` | Hồ sơ, đổi mật khẩu |
| khác | Không tìm thấy trang |

Với tài khoản thật, `:unitId`, `:lessonId`, `hoat-dong` và `:attemptId` là ID do API trả về. Trang học sinh cần phiên; chưa có hoặc hết phiên thì về `/dang-nhap`, đăng nhập xong quay lại trang đang mở. Tự đăng xuất thì không nhớ trang cũ.

## Quy tắc
1. Frontend không tự quyết quyền và không tự chấm bài của tài khoản thật. Khóa Unit, điểm, đúng/sai, tiến độ đều lấy từ API.
2. Không tải font, ảnh hay mã từ máy chủ khác: địa chỉ IP của học sinh không được gửi cho bên thứ ba.
3. Không lưu token hay mật khẩu trong `localStorage`; phiên là cookie `HttpOnly`, JavaScript không đọc được.
4. Không ghi cứng ID, tên Unit hay số Unit. Không hiện mã nội bộ (`U01`, `AUTO`, `DONE`) cho học sinh.
5. Loại nội dung hoặc `activity_type` mới vẫn hiện được: vẽ phần chữ, và vẽ ô trả lời theo `input.type`.
6. Nút cao tối thiểu 44 px, chữ từ 14 px, dùng được ở màn hình 360 px và bằng bàn phím; chữ tiếng Anh gắn `lang="en"`.
7. Lời trên giao diện dành cho học sinh lớp 6: tiếng Việt, ngắn, không dùng từ kỹ thuật.
