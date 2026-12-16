# ADR-006 — Leitner 5 hộp trong MVP, Half-Life Regression khi có dữ liệu

- **Trạng thái:** Proposed
- **Ngày:** 2026-12-01

## Bối cảnh
Duolingo công bố HLR giảm sai số dự đoán nhớ so với Leitner (DOC-003 §3.1). Nhưng HLR cần dữ liệu lịch sử lớn để học trọng số; MVP chưa có người dùng.

## Phương án
| Phương án | Cần dữ liệu? | Độ phức tạp | Giải thích khi bảo vệ |
|---|---|---|---|
| **Leitner 5 hộp** | Không | ~40 dòng code | Rất dễ (bảng hộp 1–5) |
| SM-2 | Không | ~80 dòng | Dễ |
| HLR | Có (hàng nghìn lượt) | Cần huấn luyện | Khó |

## Quyết định
Leitner 5 hộp (khoảng ôn 1/2/4/7/14 ngày) trong `modules/progress/leitner.ts`. Ghi đủ đặc trưng vào `question_attempts` và `vocabulary_reviews` (thời điểm, đúng/sai, hộp) để sau này huấn luyện HLR.

## Hệ quả
Interface `ReviewScheduler.next(state, result)` cho phép thay thuật toán mà không đổi DB.

## Cách kiểm chứng
Unit test bảng chuyển hộp đầy đủ 10 trường hợp (5 hộp × đúng/sai).
