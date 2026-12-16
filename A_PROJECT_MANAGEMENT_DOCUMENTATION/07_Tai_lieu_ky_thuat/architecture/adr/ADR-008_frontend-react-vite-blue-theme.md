# ADR-008 — Frontend React + Vite + Tailwind, giao diện xanh nước biển – trắng

- **Trạng thái:** Proposed
- **Ngày:** 2026-12-16
- **Người đề xuất:** TV3 Nguyễn Hoàng Huy (UI/UX & QA)
- **Người duyệt:** chờ nhóm (TV1, TV2) qua PR

## Bối cảnh
- Công nghệ frontend mới ở mức **đề xuất**: DEC-011 ("React/TS … Đề xuất") và ARC-002 (React + TypeScript + Tailwind, Vite). Sổ rủi ro BT01 v2 ghi "Công nghệ chưa chốt". WBS v2 1.2.3.3 "Chọn công nghệ" (ScheduleID N) do TV3 phụ trách.
- `C_APPLICATION_SOURCE/frontend` trước đây chỉ có README; ứng dụng chạy được là `C_APPLICATION_SOURCE/app` (Node 22, JS thuần, không thư viện).
- Yêu cầu mới của nhiệm vụ 1.3.3.2 (Huy): giao diện **chủ đạo xanh nước biển và trắng**, đơn giản cho học sinh lớp 6. UX-001 v0.1 đang dùng teal `#0F766E` trên nền giấy `#FFFBF4`.

## Các phương án
| Phương án | Ưu điểm | Nhược điểm |
|---|---|---|
| A. React + TypeScript + Vite + Tailwind + React Router | Khớp ARC-002/SRS §4; phổ biến, tài liệu nhiều; Vite khởi động nhanh; Tailwind dùng token trong CSS | Thêm bước build; cả nhóm phải học TS |
| B. Tiếp tục JS thuần như `app/public` | Không phụ thuộc thư viện, đã chạy | Khó chia trang/route khi nhiều màn hình; không có kiểm tra kiểu |
| C. Flutter Web (SystemDiagrams có nhắc) | Một mã cho web + di động | Trái ARC-002; nặng cho web; nhóm chưa dùng |

## Quyết định
Chọn **A**, bản ổn định mới nhất ngày 2026-12-16 (không beta/rc):

| Gói | Phiên bản | Vai trò |
|---|---|---|
| react, react-dom | 19.3.1 | Giao diện |
| react-router | 8.5.4 (declarative mode: `BrowserRouter`, `Routes`, `NavLink`) | Điều hướng |
| vite + @vitejs/plugin-react | 8.4.4 / 6.3.1 | Dev server, build |
| tailwindcss + @tailwindcss/vite | 4.3.5 | CSS, token trong `@theme` |
| typescript | 7.0.2 | Kiểm tra kiểu (`tsc --noEmit`) |
| vitest + jsdom + @testing-library/react | 5.1.2 / 31.3.0 / 16.3.3 | Kiểm thử |

Yêu cầu Node ≥ 22.22 (do react-router 8 và jsdom 31). Không thêm ESLint, thư viện state hay UI kit ở bước này.

**Màu:** dùng xanh nước biển – trắng cho frontend React, token ở `frontend/src/styles/tokens.css`:

| Token | Giá trị | Tương phản: nền trắng / nền `brand-soft` |
|---|---|---|
| `brand` | `#1d4ed8` | 6,7:1 / 6,2:1 (chữ trắng trên nền brand: 6,7:1) |
| `brand-dark` | `#1e3a8a` | 10,4:1 / 9,5:1 |
| `brand-soft` | `#eff6ff` | Nền trang |
| `ink` | `#0f172a` | 17,9:1 / 16,4:1 |
| `muted` | `#475569` | 7,6:1 / 7,0:1 |
| `sun` | `#f59e0b` | Chỉ trang trí (logo), không dùng cho chữ |

Giữ nguyên các nguyên tắc khác của UX-001: nút ≥ 44 px, WCAG AA, font Be Vietnam Pro (dự phòng `system-ui`).

## Hệ quả
- Tích cực: có khung chạy được (`npm run dev`), 12 trang chính và điều hướng có test; token màu ở một chỗ.
- Tiêu cực / chấp nhận đánh đổi: UX-001 §2 (teal) và `app/public` (teal `#08736a`) khác màu frontend mới cho tới khi nhóm duyệt ADR này. Ứng dụng `app` vẫn là bản chạy chính; frontend mới chưa gọi API.
- Việc cần làm theo:
  1. Nhóm duyệt → đổi trạng thái `Accepted`, cập nhật UX-001 §2 và DEC-011.
  2. Nối API: proxy `/api` của Vite tới `http://127.0.0.1:4100`. Máy chủ `app` chỉ nhận Host `127.0.0.1:<port>` và Origin `http://127.0.0.1:<port>`, nên proxy phải đổi cả Host lẫn Origin.
  3. Đồng bộ màu với Figma Make (nhiệm vụ 1.4.1.1).

## Cách kiểm chứng
- `npm run typecheck`, `npm test`, `npm run build` trong `C_APPLICATION_SOURCE/frontend` đều đạt.
- `package.json` không có bản `-beta`, `-rc`, `-canary`.
- Màu chữ chỉ lấy từ token trong `tokens.css`; tỉ lệ tương phản như bảng trên.
