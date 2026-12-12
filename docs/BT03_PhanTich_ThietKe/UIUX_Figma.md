# UIUX_Figma — EngKid6 (LinguaFlow)

| Thuộc tính | Giá trị |
|---|---|
| Người phụ trách | TV3 Nguyễn Hoàng Huy (UI/UX-QA) — WBS 1.3.4 Hệ thống thiết kế, 1.3.5 Prototype Figma |
| Ngày | 09/12/2026 |
| Nguồn | UX-001 Design System, UX-002 Wireframes, prototype HTML, ứng dụng thật tại `C_APPLICATION_SOURCE/app` |
| Trạng thái | Dự thảo. Mục 1 chưa có dữ liệu. |

## 1. Figma Project Link

| Hạng mục | Giá trị |
|---|---|
| Link Figma | [TV3 cần tạo rồi dán link vào đây.](https://www.figma.com/design/Y0XLDgye2U6tkhhIbFC51d/EngKid6-%E2%80%93-UI-UX--Nh%C3%B3m-02-QLDA-CNTT-?node-id=2-2&p=f&t=DDy5idUpY6TrZ7W9-0) |
| Thay thế hiện có | Prototype HTML: `A_PROJECT_MANAGEMENT_DOCUMENTATION/07_Tai_lieu_ky_thuat/design/prototype/index.html` (mở bằng trình duyệt). Ứng dụng chạy thật: `npm start` tại gốc repo, mở http://127.0.0.1:4100/ |
| Việc cần làm | WBS 1.3.5 yêu cầu "Prototype Figma chạy được luồng chính; giáo viên thử và phản hồi". Cần dựng trên Figma theo mục 3–4 dưới đây. |

## 2. Design System (tóm tắt UX-001)

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--lf-ink` | `#1F2A44` | Chữ chính |
| `--lf-paper` | `#FFFBF4` | Nền ứng dụng học sinh |
| `--lf-teal` | `#0F766E` | Màu thương hiệu, nút chính |
| `--lf-sun` | `#F4B740` | Điểm nhấn, XP, streak |
| `--lf-coral` | `#E2674F` | Cần chú ý |
| `--lf-leaf` | `#2F9E62` | Đúng / hoàn thành |
| `--lf-sky` | `#E7F3F1` | Nền thẻ gợi ý AI |
| `--lf-line` | `#E6DED1` | Viền |

- Font Be Vietnam Pro, dự phòng `system-ui`. Chữ cho học sinh ≥ 16 px; nút cao ≥ 44 px; tương phản đạt WCAG AA (NFR-06).
- Nguyên tắc: rõ trước, vui sau; khích lệ, không phán xét; mỗi màn hình một việc cho học sinh; không có bảng xếp hạng cá nhân.

## 3. Sitemap & User Flow

### 3.1 Sitemap — theo ứng dụng thật (đã kiểm tra 09/12/2026)

```mermaid
flowchart LR
    L[Đăng nhập] --> HS[Học sinh: Trang chủ<br/>Học kỳ I / II · 16 chương · Tra từ]
    L --> GV[Giáo viên: Lớp 6A]
    L --> PH[Phụ huynh: Tiến độ của con]
    L --> AD[Quản trị viên]
    L --> TK[Tài khoản: đổi tên, mật khẩu]
    HS --> BH[Bài học: Từ vựng · Ngữ pháp<br/>Bốn kỹ năng Nghe/Nói/Đọc/Viết<br/>Sổ học tập · Luyện tập · Gia sư AI]
    BH --> KT[Kiểm tra 3 câu] --> KQ[Kết quả · mở chương kế]
    GV --> GB[Giao bài theo chương]
    GV --> SV[Tiến độ, lượt làm, sổ học tập của học sinh]
    GV --> VL[Video cho lớp: thêm / ẩn / hiện]
    AD --> HL[Học liệu: nhập form/JSON · bản nháp · phát hành]
    AD --> VH[Video hệ thống: thêm / ẩn / hiện]
    AD --> ND[Tài khoản: khóa/mở · Liên kết phụ huynh–học sinh · Nhật ký hoạt động]
```

Trong UX-002 có thiết kế nhưng app **chưa** làm: Ôn tập hôm nay (Leitner), Heatmap giáo viên, Phiên bản học liệu dạng bảng A/B (clone).

### 3.2 User Flow chính

| Mã | Luồng | Các bước (theo app thật) | Kiểm chứng |
|---|---|---|---|
| UF-01 | Học sinh học một chương | Đăng nhập → Trang chủ → chọn Học kỳ → bấm chương đang mở → Từ vựng, Ngữ pháp → tab Nghe/Nói/Đọc/Viết → Sổ học tập → Luyện tập → Kiểm tra → Kết quả → chương kế được mở | `browser.e2e.mjs` |
| UF-02 | Học sinh luyện nói | Bài học → tab Nói → xem video mẫu → đọc to đoạn văn → Ghi âm → Dừng ghi → nghe lại. Nếu từ chối micro thì có thông báo và vẫn xem được video | TC-CR1-06 (thủ công) |
| UF-03 | Giáo viên thêm video | Đăng nhập → Video cho lớp của tôi → chọn chương, kỹ năng, nhập tiêu đề và link https → Thêm video → nút Ẩn/Hiện | `browser.e2e.mjs`, `videos.test.mjs` |
| UF-04 | Giáo viên giao bài, xem lớp | Đăng nhập → Chọn chương → Giao bài → xem tiến độ, lượt làm và sổ học tập của từng học sinh | `browser.e2e.mjs` |
| UF-05 | Phụ huynh xem tiến độ | Đăng nhập → tiến độ tổng hợp của con có liên kết đã xác minh; không thấy bài làm chi tiết | `server.test.mjs` |
| UF-06 | Admin phát hành học liệu | Đăng nhập → nhập học liệu (form hoặc JSON) → bản nháp → xem trước → Phát hành; bản đã phát hành không sửa được | `browser.e2e.mjs`, `content.test.mjs` |

## 4. Wireframe & UI Design

### 4.1 Wireframe (thiết kế, UX-002)

Xem `A_PROJECT_MANAGEMENT_DOCUMENTATION/07_Tai_lieu_ky_thuat/design/UX-002_WIREFRAMES.md`: Trang chủ học sinh dạng bản đồ Unit, Heatmap giáo viên, Admin phiên bản học liệu, Quiz, Kết quả, AI Tutor panel, Dashboard phụ huynh.

### 4.2 Giao diện thật (ảnh chụp ứng dụng, màn 390 px, dữ liệu demo)

| Màn hình | Ảnh |
|---|---|
| Đăng nhập | ![](screens/01_dang_nhap.png) |
| Trang chủ học sinh | ![](screens/02_hoc_sinh_trang_chu.png) |
| Bài học: Bốn kỹ năng | ![](screens/03_bai_hoc_4_ky_nang.png) |
| Kiểm tra | ![](screens/04_kiem_tra.png) |
| Giáo viên: Video cho lớp | ![](screens/05_giao_vien.png) |
| Phụ huynh | ![](screens/06_phu_huynh.png) |
| Quản trị viên | ![](screens/07_quan_tri.png) |

Ảnh được chụp tự động bằng Chrome headless từ app thật, với tài khoản demo và video minh họa. Khung video có nền đen vì trình duyệt kiểm thử không tải nội dung YouTube.

### 4.3 Nhận xét khi review giao diện thật

| # | Quan sát | Đề xuất |
|---|---|---|
| 1 | Trang Bài học rất dài (ảnh cả trang cao khoảng 12.300 px ở màn 390 px) vì mọi phần hiển thị cùng lúc | Gom Luyện tập theo dạng bài hoặc đưa vào tab, đúng nguyên tắc "mỗi màn hình một việc" (UX-001 §1.3) |
| 2 | Thông báo "Đã thêm video." vẫn còn sau khi đăng xuất và đăng nhập tài khoản khác, và che nút bên dưới | Xóa thông báo khi đổi phiên; đặt vị trí không che nút chính |
| 3 | Tab kỹ năng xuống 2 hàng ở màn 390 px (Viết nằm riêng một hàng) | Cho 4 tab vừa một hàng hoặc dùng thanh cuộn ngang |
| 4 | Trang chủ học sinh chưa có dạng bản đồ Unit như wireframe UX-002 §3 | Quyết định giữ dạng danh sách hay làm bản đồ khi dựng Figma |
