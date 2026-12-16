# CR-002 — Đối chiếu mã nhiệm vụ frontend với WBS và đổi màu giao diện

| Trường | Nội dung |
|---|---|
| Mã CR | CR-002 |
| Ngày đề xuất | 2026-12-16 |
| Người đề xuất | TV3 Nguyễn Hoàng Huy (UI/UX & QA) |
| Trạng thái | **Đề xuất** — chờ PM (TV1) xác nhận mã WBS và nhóm duyệt ADR-008 |
| Mô tả thay đổi | (1) Ghi nhận mã của hai nhiệm vụ giao cho TV3 không khớp WBS trong repo và ánh xạ sang mã WBS v2 đúng nội dung. (2) Đổi màu chủ đạo của frontend mới từ teal/kem (UX-001 §2) sang **xanh nước biển – trắng**. (3) Đường dẫn trang dùng tiếng Việt theo Figma Make thay bảng route tiếng Anh trong `frontend/README.md` cũ. |
| Lý do / giá trị | Truy vết đúng nhiệm vụ ↔ WBS ↔ commit. Màu xanh – trắng là yêu cầu trong nhiệm vụ được giao. Route tiếng Việt khớp prototype Figma Make (`/dang-ky`). |
| Loại | Sửa lỗi Baseline (mã WBS) · Đổi thiết kế (màu, route) |
| WBS bị ảnh hưởng | v2: 1.2.3.3 (N), 1.2.3.6 (Q), 1.2.3.7 (R) |

## 1. Đối chiếu mã nhiệm vụ

| Nhiệm vụ được giao | Mã trong `07_Tai_lieu_ky_thuat/project/WBS.csv` | Mã trong WBS v2 (`G_Luu_Tru/MAN104_BT01_BT02_v2/...WBS_English6_v2.csv`) | Đề xuất ánh xạ (WBS v2) |
|---|---|---|---|
| 1.3.3.2 "Chuẩn bị Frontend website" | 1.3.3.2 = "BE – Quiz attempt: bắt đầu, lưu tạm, nộp bài" (Backend Developer, T) | Không có mã 1.3.3.2 | **1.2.3.7 Khởi tạo dự án (R)**, kèm **1.2.3.3 Chọn công nghệ (N)** |
| 1.4.1.1 "Hoàn thiện giao diện website trên Figma Make" | 1.4.1.1 = "Test plan và test case lõi" (QA Engineer, AF) | Không có mã 1.4.1.1 | **1.2.3.6 Thiết kế UI/UX (Q)** |

Cả ba mã v2 đều do vai trò UI/UX-QA (TV3) phụ trách, nên không đổi người làm.

## 2. Đánh giá tác động (5 ràng buộc — BT01 §3.2)

| Yếu tố | Tác động | Ghi chú |
|---|---|---|
| Phạm vi | Không thêm hạng mục | Việc nằm trong 1.2.3.3, 1.2.3.6, 1.2.3.7 |
| Thời gian | Không đổi | Theo lịch các mã N, Q, R hiện có |
| Công sức | Không đổi | Chưa đo riêng; PM điều chỉnh nếu cần |
| Chất lượng | Tốt hơn | Khung frontend có 25 test điều hướng/a11y; màu đạt WCAG AA (ADR-008) |
| Nguồn lực | Không đổi | TV3 |

**Phương án bù:** không cần. Nếu nhóm không duyệt màu mới thì chỉ đổi token trong `frontend/src/styles/tokens.css`, không sửa trang.

## 3. Đã làm (nhánh `feature/R-frontend-setup`)
- Khung frontend React + Vite + Tailwind + React Router: 12 trang chính, layout theo vai trò, điều hướng, 404 — xem `C_APPLICATION_SOURCE/frontend/README.md`.
- ADR-008 (stack và màu). `.gitignore` bỏ qua `node_modules/`, `dist/`, `coverage/`, `.env*` (trừ `.env.example`).
- Chưa làm: nhiệm vụ Figma Make (1.2.3.6) — cần quyền truy cập file Figma Make.

## Quyết định
| Trường | Nội dung |
|---|---|
| Quyết định | Chờ |
| Người duyệt | PM (TV1) / GVHD |
| Ngày | |
| Tài liệu cần nâng phiên bản | Danh sách giao việc (sửa mã), UX-001 §2 (màu), DEC-011 (stack), ADR-008 → Accepted |
