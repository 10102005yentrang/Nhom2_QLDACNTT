# ADR-002 — Phiên bản học liệu bất biến sau khi Publish

- **Trạng thái:** Proposed
- **Ngày:** 2026-12-01

## Bối cảnh
SGK có thể được chỉnh sửa theo năm học. Yêu cầu bắt buộc: không xóa phiên bản cũ, không ghi đè nội dung HS đang dùng, không làm sai kết quả đã lưu, chuyển lớp sang phiên bản mới có kiểm soát (Master Prompt §7). Duolingo đóng gói course data bất biến để nhiều phiên bản cùng tồn tại an toàn ([ARC-000](../ARC-000_COMPETITOR_ARCHITECTURE_STUDY.md) §1).

## Các phương án
| Phương án | Ưu điểm | Nhược điểm |
|---|---|---|
| Sửa trực tiếp nội dung, lưu lịch sử bằng bảng `*_history` | Ít bảng | Bài làm cũ trỏ vào câu hỏi đã bị sửa → sai lịch sử |
| Event sourcing | Mạnh | Quá phức tạp cho 10 tuần |
| **Copy-on-version + bất biến sau Publish** | Dễ hiểu, dễ kiểm thử, lịch sử đúng tuyệt đối | Dữ liệu trùng lặp (chấp nhận: vài nghìn dòng/phiên bản) |

## Quyết định
- `curriculum_versions.status ∈ {DRAFT, PUBLISHED, ARCHIVED}`.
- Unit / Lesson / Exercise / Question **thuộc về một version**. Tạo version mới = clone toàn bộ cây sang version `DRAFT`.
- Mỗi Unit/Lesson/Question có `stable_key` (vd. `G6.U01.L02.Q05`) giống nhau giữa các version → so sánh tiến độ xuyên phiên bản.
- Sau `PUBLISHED`: service từ chối mọi UPDATE/DELETE trên cây nội dung (lỗi `409 VERSION_IMMUTABLE`).
- Lớp được gán version qua `class_curriculum_assignments (effective_from, effective_to)`.
- `quiz_attempts.curriculum_version_id` ghi version tại thời điểm làm.

## Hệ quả
- Sửa lỗi chính tả trong bản đã phát hành = tạo version mới (vd. `A.1`). Chấp nhận để đổi lấy tính đúng.
- Báo cáo GV gộp theo `stable_key` khi lớp chuyển version giữa kỳ.

## Cách kiểm chứng
Test tích hợp `TC-VER-01..04` trong [E_TESTING_QUALITY_ASSURANCE](../../../../E_TESTING_QUALITY_ASSURANCE/test-cases/TC-001_CORE_TEST_CASES.md).
