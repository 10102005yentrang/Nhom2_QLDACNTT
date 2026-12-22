> **Nhánh tích hợp:** chạy Docker Compose từ thư mục gốc (xem [README.md](../README.md)). Mô tả bên dưới là lịch sử nguồn frontend; app cổng 4100 được đề cập không nằm trong repo này. Proxy đã trỏ về backend Express qua Docker. Chế độ demo được giữ nguyên; chưa tích hợp API đăng nhập/làm bài thật.

# frontend — Web App (React + TypeScript + Tailwind)

Khung giao diện LinguaFlow cho WBS v2 **1.2.3.7 Khởi tạo dự án** (nhiệm vụ 1.3.3.2 "Chuẩn bị Frontend website" của TV3, xem [CR-002](../../A_PROJECT_MANAGEMENT_DOCUMENTATION/07_Tai_lieu_ky_thuat/project/CR-002_FRONTEND_TASK_MAPPING.md)).
Giao diện được dựng lại từ prototype Figma Make "English 6 – Learn & Grow" (link trong [UIUX_Figma.md](../../G_Luu_Tru/docs/BT03_PhanTich_ThietKe/BT03_PhanTich_ThietKe/UIUX_Figma.md)): mã nguồn gốc lấy từ sourcemap của bản xem trước, lưu ở `G_Luu_Tru/figma-make-export/`; ảnh và âm thanh mẫu ở `public/`.
**Đã nối API (giai đoạn 1):** đăng nhập, đăng xuất, đổi mật khẩu và 3 trang Giáo viên, Phụ huynh, Quản trị gọi API của `../app` (cổng 4100) qua proxy `/api`.
**Giai đoạn 2 (hướng A: học liệu của app), bước 2.1:** học sinh đăng nhập bằng tài khoản trường thấy Trang chủ (`/hoc`) và Chương trình (`/chuong-trinh`) lấy từ `/api/state`: 16 Unit chia theo học kỳ, trạng thái Hoàn thành/Đã mở/Đã khóa theo quy tắc của server (làm đúng 3/3 ở các Unit trước trong học kỳ), Unit giáo viên đã giao. **Bước 2.2:** trang Unit (`/chuong-trinh/:id`) có Từ vựng, Ngữ pháp, Bài đọc và 3 câu kiểm tra; đáp án gửi `POST /api/submit`, server chấm và trả lời giải thích từng câu (ADR-003); đúng 3/3 thì Unit kế trong học kỳ mở.
**Bước 2.3:** Tiến độ (`/tien-do`: theo học kỳ và từng Unit, số lượt làm, điểm cao nhất) và Lịch sử (`/lich-su`: 50 lượt nộp gần nhất) đọc `history` của `/api/state`.
**Bước 2.4:** trang Unit có thêm "Luyện tập thêm" (`POST /api/practice`, không tính điểm) và "Bài tập" Unit 1 (`POST /api/exercise`, nhập đáp án dạng chữ hoặc số ngăn bởi `|`); server chấm và giải thích. Lịch sử có thêm bảng lượt luyện tập (`practiceHistory`).
**Chưa nối:** tài khoản mẫu vẫn dùng học liệu Figma trong `localStorage` và bộ chấm mẫu (Quy tắc 2). Với tài khoản trường, Từ vựng và trang chi tiết kết quả `/lich-su/:id` vẫn là trang Figma rỗng; sổ học tập (`/api/journal`), gia sư AI và video chưa có trên giao diện mới.

## Technology Stack

Quyết định và lý do: [ADR-008](../../A_PROJECT_MANAGEMENT_DOCUMENTATION/07_Tai_lieu_ky_thuat/architecture/adr/ADR-008_frontend-react-vite-blue-theme.md) (trạng thái Proposed, chờ nhóm duyệt).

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

Không dùng ESLint, thư viện state hay UI kit. Mã Figma viết bằng JSX/JS (`allowJs`, không kiểm tra kiểu); tệp mới viết TypeScript.

## Cài đặt và chạy

~~~powershell
Set-Location 'D:\English-Grade6-Learning-App\C_APPLICATION_SOURCE\frontend'
npm.cmd install
npm.cmd run dev
~~~

Chạy app 4100 trước (`npm.cmd start` ở thư mục gốc), rồi mở [http://127.0.0.1:5173/](http://127.0.0.1:5173/). Từ thư mục gốc repo có thể chạy `npm.cmd run frontend:dev`.
Đăng nhập bằng tài khoản của app (tạo lần đầu trong `app/data/demo-accounts.txt`). Không cần app thì bấm "Dùng tài khoản mẫu" để xem góc học tập với dữ liệu mẫu.
Biến `API_TARGET` đổi đích proxy, ví dụ trỏ tới một app tạm có database riêng để thử: `$env:API_TARGET='http://127.0.0.1:4101'`.

| Lệnh | Việc |
|---|---|
| `npm run dev` | Dev server cổng 5173 (127.0.0.1) |
| `npm test` | Test route, h1, đăng nhập qua API (giả lập `fetch`), 3 trang vai trò, bộ chấm mẫu |
| `npm run typecheck` | Kiểm tra kiểu |
| `npm run build` | Typecheck rồi build ra `dist/` (không commit) |

## Cấu trúc hiện có

```
frontend/
├── index.html
├── vite.config.ts           # React, Tailwind, cổng 5173, proxy /api → 4100, Vitest jsdom
├── public/                  # Ảnh và âm thanh mẫu từ Figma Make (Unit 1–6)
└── src/
    ├── main.tsx, App.jsx    # Router, khung học sinh (sidebar, header, breadcrumb)
    ├── index.css            # CSS Figma + lớp sàn UX-001 (chữ ≥ 14 px, nút ≥ 44 px) ở cuối tệp
    ├── welcome.jsx, auth-pages.jsx          # Trang giới thiệu, Đăng nhập, Đăng ký
    ├── dashboard.jsx, curriculum.jsx, learn.jsx, review.jsx   # Trang chủ, Chương trình, Unit/bài học, Review
    ├── progress-page.jsx, library.jsx       # Tiến độ, Lịch sử, Từ vựng, Tài khoản
    ├── exercise-*.jsx, exercise-engine.js   # Làm bài, kết quả, bộ chấm mẫu
    ├── *-content.js, catalog.js, mock-curriculum.js   # Học liệu mẫu tự biên soạn
    ├── api.js               # Gọi API app 4100 qua /api, bản đồ vai trò → trang
    ├── session.jsx, store.jsx, demo-auth.js # Phiên học sinh (máy chủ hoặc tài khoản mẫu), dữ liệu học (localStorage)
    ├── role-pages.jsx       # Giáo viên, Phụ huynh, Quản trị đọc /api/state (thêm ngoài Figma)
    ├── school.jsx           # Trang chủ, Chương trình, Unit của học sinh tài khoản trường, đọc /api/state
    └── App.test.tsx         # Test route, vai trò, h1, bộ chấm mẫu
```

## Bảng route

Đường dẫn tiếng Việt theo Figma Make.

| Path | Vai trò | Trang |
|---|---|---|
| `/` | public | Giới thiệu |
| `/dang-nhap`, `/dang-ky` | public | Đăng nhập qua `/api/login` (và "Dùng tài khoản mẫu"), Đăng ký chỉ báo tài khoản do trường cấp |
| `/hoc` | STUDENT | Trang chủ học sinh |
| `/chuong-trinh`, `/chuong-trinh/:unitId`, `/chuong-trinh/:unitId/:lessonId` | STUDENT | Chương trình 12 Unit, Unit, bài học (`?hoat-dong=`) |
| `/chuong-trinh/on-tap/:reviewId` | STUDENT | Review |
| `/tien-do`, `/lich-su`, `/lich-su/:attemptId` | STUDENT | Tiến độ, Lịch sử, Kết quả |
| `/tu-vung`, `/tai-khoan` | STUDENT | Từ vựng, Tài khoản |
| `/giao-vien`, `/phu-huynh`, `/quan-tri` | TEACHER, PARENT, ADMIN | Trang chủ theo vai trò: dữ liệu `/api/state`, giao Unit, khóa tài khoản, liên kết phụ huynh |
| khác | — | Không tìm thấy trang |

Trang học sinh cần phiên (máy chủ hoặc tài khoản mẫu); chưa có thì chuyển về `/dang-nhap`. Trang 3 vai trò hỏi `/api/state`: 401 thì về `/dang-nhap`, sai vai trò thì sang trang của vai trò đó. Quyền thật do server kiểm tra.

## Quy tắc
1. **Không** tự quyết quyền: ẩn nút chỉ để tiện; Backend vẫn kiểm tra (SEC-001 §2).
2. **Không** gửi `isCorrect`/`score`; chỉ gửi `response` (ADR-003). `gradeExercise` trong `exercise-engine.js` là bộ chấm mẫu chỉ để hiển thị khi chưa có API; khi nối API, điểm lấy từ module `scoring` của server và bỏ hàm này.
3. Không lưu token hay mật khẩu trong `localStorage`; phiên máy chủ là cookie `HttpOnly`.
4. Câu trả lời đang làm lưu tạm `localStorage` theo `attemptId` để chống mất mạng — xóa sau khi nộp.
5. Giao diện theo [UX-001](../../A_PROJECT_MANAGEMENT_DOCUMENTATION/07_Tai_lieu_ky_thuat/design/UX-001_DESIGN_SYSTEM.md) (riêng màu theo Figma Make: `#2563eb`); nút ≥ 44 px, chữ học sinh ≥ 16 px, WCAG AA, chữ tiếng Anh gắn `lang="en"`.
6. Proxy `/api` của Vite đổi cả **Host** lẫn **Origin** sang đích (mặc định `http://127.0.0.1:4100`), vì `app/server.mjs` từ chối Host/Origin khác. Phiên là cookie `HttpOnly`; JavaScript không đọc token.

## Phiên bản (VER-001)
v0.4 trang `/health` · v0.5 auth, admin nội dung, bản đồ Unit · v0.7 làm bài, dashboard · v0.9 ai-tutor.
