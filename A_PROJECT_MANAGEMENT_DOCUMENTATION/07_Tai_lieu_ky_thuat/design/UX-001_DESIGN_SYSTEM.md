# UX-001 — Design System

| Thuộc tính | Giá trị |
|---|---|
| Phiên bản | v0.1 — 2026-12-01 |
| Người dùng chính | Học sinh 11–12 tuổi; giáo viên; quản trị viên |
| Minh họa | [prototype/index.html](prototype/index.html) |

## 1. Nguyên tắc
1. **Rõ trước, vui sau.** Màu sắc và hoạt ảnh phục vụ phản hồi (đúng/sai/tiến bộ), không trang trí thừa.
2. **Khích lệ, không phán xét.** Sai → "Gần đúng rồi! Thử gợi ý nhé", không dùng chữ "SAI" đỏ to.
3. **Một việc mỗi màn hình** cho học sinh. Giáo viên/Admin: mật độ thông tin cao hơn.
4. **Không so sánh cá nhân công khai** (không bảng xếp hạng), dùng streak tập thể của lớp.
5. Bản sắc riêng — không dùng màu, linh vật, logo của đối thủ (DOC-003 §8).

## 2. Design tokens

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--lf-ink` | `#1F2A44` | Chữ chính |
| `--lf-paper` | `#FFFBF4` | Nền ứng dụng HS (giấy ấm, dịu mắt) |
| `--lf-teal` | `#0F766E` | Màu thương hiệu, nút chính |
| `--lf-sun` | `#F4B740` | Điểm nhấn, XP, streak |
| `--lf-coral` | `#E2674F` | Cần chú ý (dùng tiết chế) |
| `--lf-leaf` | `#2F9E62` | Đúng / hoàn thành |
| `--lf-sky` | `#E7F3F1` | Nền thẻ gợi ý AI |
| `--lf-line` | `#E6DED1` | Viền |
| Bán kính | 14 px thẻ, 999 px chip | |
| Khoảng cách | thang 4 px: 4, 8, 12, 16, 24, 32 | |

Tương phản chữ/nền đạt WCAG AA (chữ chính trên nền giấy > 12:1; chữ trắng trên teal > 5:1).

## 3. Chữ
- Font: **"Be Vietnam Pro"** (hỗ trợ dấu tiếng Việt tốt, Google Fonts — tự host khi triển khai) — dự phòng `system-ui`.
- Cỡ: thân 16–18 px (HS), 15–16 px (GV/Admin); tiêu đề 24/28/32 px; tối thiểu 16 px cho HS.

## 4. Thành phần chính
| Thành phần | Trạng thái | Ghi chú |
|---|---|---|
| Button | primary / secondary / ghost; disabled; loading | Cao ≥ 44 px |
| Unit Station (trạm trên bản đồ) | locked / current / done | Có số Unit + tên + % |
| Question Card | chưa trả lời / đã chọn / đúng / chưa đúng | Phản hồi chỉ hiện sau khi nộp |
| Hint Panel (AI) | idle / thinking / hint1 / hint2 / fallback | Luôn có nhãn knowledge point và nguồn ("AI gợi ý" hoặc "Giải thích chuẩn") |
| Heatmap Cell | 5 mức theo % đúng + ô "chưa đủ dữ liệu" | Có số % trong ô, không chỉ dựa vào màu |
| Version Badge | DRAFT / PUBLISHED / ARCHIVED | Admin |

## 5. Hành vi
- Phản hồi đúng: viền xanh lá + biểu tượng ✓ + âm thanh ngắn (có nút tắt âm).
- AI đang nghĩ: hiệu ứng 3 chấm + dòng "Thường mất vài giây" (giảm lo lắng với mô hình chạy local).
- Tôn trọng `prefers-reduced-motion`.
