# UIUX_Figma — EngKid6 (LinguaFlow)

| Thuộc tính | Giá trị |
|---|---|
| Người phụ trách | TV3 Nguyễn Hoàng Huy (UI/UX-QA) — WBS 1.3.4 Hệ thống thiết kế, 1.3.5 Prototype Figma |
| Ngày | 09/12/2026 · cập nhật 16/12/2026 (Figma Make, mục 5; link mới và bấm thử lại lúc 22:20; frontend React nối API, mục 5.3; mục 3–4 theo frontend React) |
| Nguồn | UX-001 Design System, UX-002 Wireframes, prototype HTML, ứng dụng thật tại `C_APPLICATION_SOURCE/app`, Figma Make "Ứng dụng học tiếng Anh" |
| Trạng thái | Dự thảo. Đã có link Figma Make và kết quả bấm thử (mục 5); còn lỗi cần sửa trên Figma Make. |

## 1. Figma Project Link

| Hạng mục | Giá trị |
|---|---|
| Link Figma Make (prototype bấm được, chính) | [Ứng dụng học tiếng Anh – Figma Make](https://www.figma.com/make/VPipcBwecpAWj7KtINZnMQ/%E1%BB%A8ng-d%E1%BB%A5ng-h%E1%BB%8Dc-ti%E1%BA%BFng-Anh?t=xxlacMPDrHvDkPm0-20&fullscreen=1&preview-route=%2Fdang-ky) — mở thẳng màn Đăng ký `/dang-ky`; xem được không cần đăng nhập; sửa cần đăng nhập tài khoản chủ file |
| Link Figma Design (phụ) | [EngKid6 – UI/UX (Nhóm 02 QLDA CNTT)](https://www.figma.com/design/Y0XLDgye2U6tkhhIbFC51d/EngKid6-%E2%80%93-UI-UX--Nh%C3%B3m-02-QLDA-CNTT-?node-id=2-2&p=f&t=DDy5idUpY6TrZ7W9-0) |
| WBS v2 | 1.2.3.6 Thiết kế UI/UX (ScheduleID Q) — nhiệm vụ giao ghi mã 1.4.1.1, xem CR-002 |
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

Từ 16/12/2026 có hai giao diện: **frontend React** ở `C_APPLICATION_SOURCE/frontend` (dựng lại từ Figma Make, cổng 5173) và **giao diện HTML cũ** của app ở `C_APPLICATION_SOURCE/app/public` (cổng 4100). Mục 3.1–3.2 và 4.2 mô tả frontend React; giao diện cũ giữ ở 3.3 và 4.4 để đối chiếu.

### 3.1 Sitemap — frontend React (kiểm tra 16/12/2026)

```mermaid
flowchart LR
    G[Giới thiệu /] --> L[Đăng nhập /dang-nhap]
    G --> R[Đăng ký /dang-ky<br/>chỉ báo tài khoản do trường cấp]
    L -->|tài khoản máy chủ, theo vai trò| HS[Học sinh: Trang chủ /hoc]
    L -->|Dùng tài khoản mẫu| HS
    L --> GV[Giáo viên /giao-vien]
    L --> PH[Phụ huynh /phu-huynh]
    L --> AD[Quản trị /quan-tri]
    HS --> CT[Chương trình /chuong-trinh<br/>Tập 1 · Tập 2 · Review]
    CT --> U[Unit /chuong-trinh/:unitId] --> B[Bài học /chuong-trinh/:unitId/:lessonId<br/>hoạt động: học, nghe đọc, làm bài]
    CT --> RV[Review /chuong-trinh/on-tap/:reviewId]
    HS --> TD[Tiến độ /tien-do]
    HS --> LS[Lịch sử /lich-su] --> KQ[Kết quả /lich-su/:attemptId]
    HS --> TV[Từ vựng /tu-vung]
    HS --> TK[Tài khoản /tai-khoan: hồ sơ, đổi mật khẩu]
    GV --> GB[Tiến độ học sinh · Giao Unit]
    AD --> ND[Khóa/mở tài khoản · Liên kết phụ huynh–học sinh · Nhật ký]
```

Trang học sinh hiện vẫn dùng học liệu mẫu của Figma (12 Unit, 6 Unit có nội dung). Giai đoạn 2 (hướng A) sẽ thay bằng 16 Unit và bài kiểm tra do server chấm.

### 3.2 User Flow chính — frontend React

| Mã | Luồng | Các bước | Kiểm chứng |
|---|---|---|---|
| UF-01 | Học sinh học một bài (tài khoản mẫu) | Đăng nhập → Dùng tài khoản mẫu → Trang chủ → Tiếp tục học hoặc Chương trình → Unit đang mở → Bài học → làm từng hoạt động → Nộp bài → Kết quả → Unit kế mở khi xong hoạt động bắt buộc | `App.test.tsx`, bấm thử 16/12 |
| UF-02 | Đăng nhập tài khoản trường | Đăng nhập → máy chủ kiểm tra → chuyển tới trang theo vai trò; sai mật khẩu thì báo lỗi của máy chủ; máy chủ tắt thì báo "cổng 4100" | `App.test.tsx`, bấm thử với app tạm |
| UF-03 | Giáo viên giao Unit | Đăng nhập → Lớp học của tôi → Chọn Unit → Giao Unit → danh sách "Đã giao" cập nhật | `App.test.tsx`, bấm thử với app tạm |
| UF-04 | Phụ huynh xem tiến độ | Đăng nhập → Tiến độ của con theo học kỳ; khi liên kết bị thu hồi chỉ thấy thông báo | `App.test.tsx`, bấm thử với app tạm |
| UF-05 | Quản trị tài khoản | Đăng nhập → Khóa/Mở tài khoản, Thu hồi/Xác minh liên kết → Nhật ký ghi lại thao tác | `App.test.tsx`, bấm thử với app tạm |
| UF-06 | Đổi mật khẩu | Tài khoản → Đổi mật khẩu (tài khoản trường 12–128 ký tự) → đăng nhập lại | Chưa bấm thử |

### 3.3 Giao diện HTML cũ của app 4100 (kiểm tra 09/12/2026)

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

Trong UX-002 có thiết kế nhưng app **chưa** làm: Ôn tập hôm nay (Leitner), Heatmap giáo viên, Phiên bản học liệu dạng bảng A/B (clone).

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

### 4.2 Giao diện frontend React theo Figma Make (ảnh chụp 16/12/2026, màn 390 px)

| Màn hình | Ảnh |
|---|---|
| Đăng nhập | ![](screens/fe-01_dang_nhap.png) |
| Đăng ký | ![](screens/fe-02_dang_ky.png) |
| Trang chủ học sinh | ![](screens/fe-03_hoc_sinh_trang_chu.png) |
| Chương trình | ![](screens/fe-04_chuong_trinh.png) |
| Unit 4 | ![](screens/fe-05_unit.png) |
| Bài học: Luyện tập trắc nghiệm | ![](screens/fe-06_bai_hoc.png) |
| Tiến độ | ![](screens/fe-07_tien_do.png) |
| Lịch sử làm bài | ![](screens/fe-08_lich_su.png) |
| Giáo viên | ![](screens/fe-09_giao_vien.png) |
| Phụ huynh | ![](screens/fe-10_phu_huynh.png) |
| Quản trị viên | ![](screens/fe-11_quan_tri.png) |

Ảnh chụp tự động bằng Playwright và Chrome (cả trang, 390 × 844). Trang học sinh dùng "Dùng tài khoản mẫu". Ba trang vai trò dùng một app tạm có database trong bộ nhớ (tài khoản sinh ngẫu nhiên, không dùng `app/data`): giáo viên đã giao Unit 1, học sinh nộp Unit 1 một lần.

### 4.3 Nhận xét khi review frontend React

| # | Quan sát | Đề xuất |
|---|---|---|
| 1 | Trang Phụ huynh có khoảng trống lớn giữa tiêu đề, tên con và các thanh tiến độ | Bỏ giãn dọc của lưới `role-main`/`role-table` (căn nội dung lên trên) |
| 2 | Ở 390 px, tên người dùng ("Phụ huynh Minh", "Quản trị viên") xuống 2 dòng, sát logo | Ẩn tên ở màn hẹp hoặc chuyển vào menu |
| 3 | Bảng Tài khoản và Nhật ký của Quản trị ngắt nhiều dòng ("Đang hoạt động" thành 3 dòng) | Dạng thẻ cho màn hẹp, hoặc cho bảng cuộn ngang |
| 4 | Trang Lịch sử rất dài (6.234 px) và Tiến độ 3.677 px ở 390 px | Phân trang hoặc thu gọn theo Unit |
| 5 | Nút, ô nhập ≥ 44 px, chữ ≥ 14 px, tiêu đề trang có `h1` (F-16 một phần, F-17, F-18 đạt trên frontend) | Giữ; còn chữ thân 14 px chưa đạt 16 px theo UX-001 |

### 4.4 Giao diện HTML cũ của app 4100 (ảnh chụp 09/12/2026, màn 390 px, dữ liệu demo)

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

Ảnh được chụp tự động bằng Chrome headless từ app thật, với tài khoản demo và video minh họa. Khung video có nền đen vì trình duyệt kiểm thử không tải nội dung YouTube.

Nhận xét khi review giao diện cũ:

| # | Quan sát | Đề xuất |
|---|---|---|
| 1 | Trang Bài học rất dài (ảnh cả trang cao khoảng 12.300 px ở màn 390 px) vì mọi phần hiển thị cùng lúc | Gom Luyện tập theo dạng bài hoặc đưa vào tab, đúng nguyên tắc "mỗi màn hình một việc" (UX-001 §1.3) |
| 2 | Thông báo "Đã thêm video." vẫn còn sau khi đăng xuất và đăng nhập tài khoản khác, và che nút bên dưới | Xóa thông báo khi đổi phiên; đặt vị trí không che nút chính |
| 3 | Tab kỹ năng xuống 2 hàng ở màn 390 px (Viết nằm riêng một hàng) | Cho 4 tab vừa một hàng hoặc dùng thanh cuộn ngang |
| 4 | Trang chủ học sinh chưa có dạng bản đồ Unit như wireframe UX-002 §3 | Quyết định giữ dạng danh sách hay làm bản đồ khi dựng Figma |

## 5. Figma Make — kiểm tra bấm thử (16/12/2026)

Prototype "English 6 – Learn & Grow" trên Figma Make, chủ đạo xanh nước biển – trắng (`--primary #2563eb`, `--primary-dark #1d4ed8`, nền `#f5f9ff`), font Be Vietnam Pro. Chỉ có vai trò **học sinh**; tài khoản dùng thử bằng nút "Dùng tài khoản mẫu" (dữ liệu lưu trên trình duyệt).

Cách kiểm tra: mở bản xem trước, bấm thử từng nút và luồng ở màn rộng và 375 px; một script mở 81 đường dẫn nội bộ (mọi trang chính, Unit 1–4 đủ hoạt động, Unit/Review bị khóa, Tập 2, đường dẫn sai) để tìm trang lỗi; đo cỡ chữ, chiều cao nút, tương phản. Console trình duyệt không có lỗi.

Bấm thử lại 16/12/2026 (22:20) với link mới, sau khi prototype được cập nhật (thêm link "Đến nội dung chính", ghi chú bản thử nghiệm ở Đăng ký/Đăng nhập): mở lại 11 trang chính, Unit 4, bài luyện, Unit khóa, Tập 2, đường dẫn sai; không trang nào lỗi, 375 px không cuộn ngang. F-16, F-17, F-18, F-20 vẫn chưa đạt (số đo cập nhật trong bảng).

### 5.1 Checklist màn hình và luồng

| # | Màn hình / luồng | Thao tác | Kết quả |
|---|---|---|---|
| F-01 | Trang giới thiệu `/` | Menu, Bắt đầu học, Xem chương trình, Dùng thử; "Xem cả 12 chủ đề" ↔ "Thu gọn chủ đề" | Đạt |
| F-02 | Đăng ký `/dang-ky` | Bấm Đăng ký khi để trống → báo lỗi từng ô bằng tiếng Việt; nút hiện/ẩn mật khẩu; link Đăng nhập | Đạt |
| F-03 | Đăng nhập `/dang-nhap` | "Dùng tài khoản mẫu" → vào `/hoc`; link Đăng ký | Đạt (chưa bấm "Đặt lại dữ liệu mẫu", chưa thử đăng nhập bằng mật khẩu) |
| F-04 | Trang chủ học sinh `/hoc` | Tiếp tục học, Vào học, Xem tiến độ, lộ trình Unit (hoàn thành / đang học / khóa), lịch sử gần đây | Đạt |
| F-05 | Chương trình `/chuong-trinh`, Unit `/chuong-trinh/:n` | Mở Unit 1–4, 8 bài mỗi Unit (Getting Started → Project), các hoạt động theo `?hoat-dong=` | Đạt |
| F-06 | Khóa nội dung | Mở thẳng URL Unit 5, 6 và Review 2 khi chưa đủ điều kiện → "Nội dung này chưa được mở khóa" | Đạt |
| F-07 | Tập 2 | Unit 7–12, Review 4 → "Nội dung sắp có" | Đạt (chưa có nội dung Tập 2) |
| F-08 | Review `/chuong-trinh/on-tap/1` | Mở được sau Unit 1–3; không chặn Unit kế tiếp | Đạt |
| F-09 | Bài trắc nghiệm | Chọn đáp án (có `aria-pressed`), chuyển câu 1/2/3, lưu nháp, Nộp bài → trang kết quả có điểm, đáp án đúng, giải thích; Làm lại, Bài tiếp theo | Đạt |
| F-10 | Lịch sử `/lich-su`, Từ vựng `/tu-vung`, Tiến độ `/tien-do` | Mở trang, các link kết quả và Unit dẫn tới trang đúng | Đạt (chưa bấm từng bộ lọc) |
| F-11 | Tài khoản `/tai-khoan` | Hiện hồ sơ, mục tiêu học mỗi ngày, đổi mật khẩu thử nghiệm; Đăng xuất → `/dang-nhap` | Đăng xuất đạt (chưa thử lưu cài đặt, đổi mật khẩu) |
| F-12 | Bảo vệ trang | Sau khi đăng xuất, mở `/hoc` → chuyển về `/dang-nhap` | Đạt |
| F-13 | Đường dẫn sai | `/khong-co`, `/chuong-trinh/99` → trang "Không tìm thấy" có nút quay lại | Đạt |
| F-14 | Màn 375 px | Không cuộn ngang ở 11 trang chính | Đạt |
| F-15 | Nội dung SGK | Trang bài ghi rõ "Các bài và đáp án mẫu được tự biên soạn…, không phải nội dung hoặc đáp án chính thức của sách giáo khoa" | Đạt |
| F-16 | Cỡ chữ học sinh ≥ 16 px (UX-001) | Lần 2: vẫn còn chữ 9–15 px trên mọi trang (chữ thân 14 px, nhãn 13 px, nhãn phụ 9–11 px) | **Chưa đạt** |
| F-17 | Nút ≥ 44 px (UX-001) | Nhiều nút 34–43 px (Ôn lại, Bắt đầu, Vào Unit, Mở menu…); link bài ở trang Tiến độ ~20 px. Lần 2: trang chủ còn 13 điều khiển dưới 44 px (Xem kết quả 34 px; Vào học, Tiếp tục học 40 px), trang Tiến độ 119 | **Chưa đạt** |
| F-18 | Tiêu đề trang | Trang khóa / sắp có / không tìm thấy không có thẻ `h1` (lần 2 vẫn vậy) | **Chưa đạt** |
| F-19 | Tương phản (WCAG AA) | Nút chính trắng trên `#2563eb` 5,2:1 đạt; link phụ `#64748b` trên nền `#f5f9ff` 4,50:1 (vừa đủ, chữ 11 px) | Đạt, sát ngưỡng |
| F-20 | Bốn vai trò | Chưa có màn giáo viên, phụ huynh, quản trị (app thật và frontend có 4 vai trò); lần 2 trang Đăng nhập vẫn chưa có chọn vai trò | **Chưa đạt** |

### 5.2 Prompt sửa trên Figma Make

Dán lần lượt vào ô chat của Figma Make (cần đăng nhập tài khoản chủ file), mỗi lần bấm thử lại mục tương ứng:

1. **F-16, F-17** — "Tăng cỡ chữ cho học sinh: chữ thân và nhãn ô nhập tối thiểu 16px, chữ phụ tối thiểu 14px. Mọi nút, link dạng nút, tab và ô chọn phải cao tối thiểu 44px trên cả điện thoại và máy tính. Giữ nguyên màu và bố cục."
2. **F-18** — "Các trang 'Nội dung này chưa được mở khóa', 'Nội dung sắp có' và 'Không tìm thấy' phải dùng thẻ h1 cho tiêu đề và đặt tiêu đề tab trình duyệt tương ứng."
3. **F-19** — "Đổi màu chữ phụ (#64748b) thành #475569 để tương phản trên nền #f5f9ff đạt trên 4.5:1 rõ ràng."
4. **F-20** — "Thêm ở trang Đăng nhập lựa chọn vai trò dùng thử: Học sinh, Giáo viên, Phụ huynh, Quản trị viên. Tạo trang chủ đơn giản cho từng vai trò cùng màu xanh – trắng: Giáo viên – lớp 6A, tiến độ cả lớp theo Unit, chi tiết từng học sinh; Phụ huynh – tiến độ tổng hợp của con (số Unit hoàn thành, điểm gần nhất), không xem bài làm chi tiết; Quản trị viên – tổng số tài khoản theo vai trò, khóa/mở tài khoản, liên kết phụ huynh với học sinh. Dữ liệu mẫu, không dùng tên học sinh thật."


